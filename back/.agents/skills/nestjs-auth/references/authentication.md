# Receitas de @nestjs/authentication

Tutorial e referência completos: https://docs.nestjs.com/security/authentication.md (uns 200 KB: busque e leia a seção de que você precisa). Os imports são de `@nestjs/authentication` salvo indicação em contrário; projetos ESM terminam imports relativos com `.js`.

Tudo marcado como "verificado" rodou em um único app com Nest 12.5.1, `@nestjs/authentication` 0.1.6, `@nestjs/authorization` 0.1.4 e `@nestjs/jwt` 12.0.5: sessões, bearer tokens com refresh, API keys, o service de contexto e as restrições abaixo.

Conteúdo: como as peças se encaixam, o tipo de usuário, sign-in por senha, sessões, bearer tokens, um segredo que a tarefa corrige, API keys, ler o usuário nos services, opções de rota, produção, testes, erros.

## Como as peças se encaixam

- `AuthenticationModule.forRoot({...})` (ou `forRootAsync()`) aceita somente valores simples: tempos de vida, segredos, URLs. Ele registra um **guard global**: toda rota responde 401 sem credenciais. `@Public()` (rota ou controller) pula a autenticação; `@Authenticate({ optional: true })` deixa chamadas anônimas entrarem com `user === null`.
- **Provedores de credenciais** são classes suas com `@Injectable()` que estendem `SessionCookieProvider`, `JwtBearerProvider`, `ApiKeyProvider`, ou `AuthenticationProvider` para qualquer outra coisa. Cada um se registra no próprio construtor: `registry.registerProvider(this, { order })`. O guard os consulta em `order` crescente; o primeiro que devolver um usuário vence. Dois providers com o mesmo order falham na inicialização.
- `validate()` (ou `findKey()`) roda em toda requisição e carrega o usuário atual, então um usuário excluído ou uma role alterada passa a valer na hora. Deixe roles fora das claims do token.
- Tempos de vida aceitam milissegundos ou strings (`'15m'`, `'14d'`). `3600` é 3,6 segundos; um tempo de vida numérico abaixo de um minuto registra um aviso.

```typescript
// Tell the package your user type once; @CurrentUser(), AuthenticationContext and the providers follow it.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    // refreshTokens: false;  // with `refreshToken: false`, so issue() is typed without one
  }
}
```

## Sign-in por senha

```typescript
@Injectable()
export class CredentialsService {
  constructor(private readonly users: UsersRepository, private readonly passwordHasher: PasswordHasher) {}

  async register(email: string, password: string) {
    // Insert and map the unique violation to 409 (see nestjs-data); a lookup first races.
    return this.users.create(email, await this.passwordHasher.hash(password));
  }

  /** The user, or null when the email or the password is wrong. */
  async verify(email: string, password: string) {
    const found = await this.users.findCredentials(email); // { user, passwordHash } | null
    // No account: verify() checks a dummy hash, so the timing doesn't reveal which emails exist.
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) return null;
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }
}
```

- Mantenha o hash dentro do repository: todo o resto recebe um usuário sem ele, então ele não vaza em resposta nem em log.
- Responda senha errada e e-mail desconhecido de forma idêntica (mesmo status, mesmo corpo). O cadastro ainda pode revelar que um endereço existe (409); se isso importar, responda o cadastro do mesmo jeito e envie um e-mail ao dono da conta.
- `hash()` recusa senha vazia e acima de 4 KiB; as regras de comprimento e força são suas (valide no cadastro, não no sign-in, para que senhas criadas sob regras antigas continuem funcionando).
- Aplique throttling nas rotas de sign-in e de token, por IP e por conta (`nestjs-production`, e "Rate-limit sign-in" na documentação).

## Sessões (apps de navegador)

```typescript
@Injectable()
export class SessionAuth extends SessionCookieProvider<User> {
  constructor(private readonly users: UsersRepository, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this); // order 0
  }
  validate(session: SessionRecord) {
    return this.users.findById(session.userId); // null ends the session
  }
}

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly credentials: CredentialsService, private readonly signInService: SignInService) {}

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: credentialsSchema }) body: Credentials) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    const { session } = await this.signInService.signIn(user.id, { method: 'password' }); // sets the cookie itself
    return { mfaRequired: session.mfa === 'pending' };
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut() {
    if (!(await this.signInService.signOut())) throw new UnauthorizedException(); // no session cookie
  }
}
```

- `signIn()` cria a sessão, define o cookie (`__Host-sid`: `HttpOnly`, `Secure`, `SameSite=Lax`), descarta a sessão anterior do navegador (session fixation) e recusa um sign-in enviado de outro site (403).
- Localmente, sobre HTTP puro num host diferente de `localhost`, defina `session: { cookie: { secure: false } }`; o cookie passa a se chamar `sid` (verificado).
- `SessionService.list(userId)` e `revoke(sessionId, { userId })` para uma página de "onde você está conectado"; `signInService.signOutEverywhere(userId)` encerra todas as sessões e refresh tokens. Rode a rotação com `signInService.rotateSession()` depois de uma mudança de privilégio.
- Escrita de outra origem não conta como autenticada. Um app web em outra origem entra em `session.trustedOrigins`; no Nest 12.1+ chame também `app.enableCsrfProtection()`.

## Bearer tokens emitidos por você (segredo de 32+ bytes)

Verificado em 0.1.6: com uma chave de 12 bytes o app para na inicialização (`the key is not a valid HS256 key; HS256 needs a secret of at least 32 bytes`); com uma chave de 32 bytes o código abaixo faz sign-in e autentica.

```typescript
// app.module.ts
AuthenticationModule.forRoot({
  accessToken: { key: process.env.JWT_SECRET!, ttl: '15m' }, // issuer and audience are optional, checked when set
  // refreshToken: false,  // bearer-only APIs that make clients sign in again: no refresh-token store needed
}),

@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(private readonly users: UsersRepository, registry: AuthenticationRegistry) {
    super(); // verifies with the module's accessToken options
    registry.registerProvider(this, { order: 1 });
  }
  validate({ sub }: JwtClaims) {
    return sub ? this.users.findById(sub) : null; // sub is a string: convert it for numeric ids
  }
}

@Public()
@Controller('auth/token')
export class TokensController {
  constructor(private readonly credentials: CredentialsService, private readonly tokens: TokenService) {}

  @Post()
  @HttpCode(200)
  async issue(@Body({ schema: credentialsSchema }) body: Credentials) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    return this.tokens.issue(String(user.id), { method: 'password' }); // { accessToken, expiresIn, refreshToken }
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.tokens.refresh(refreshToken); // a new pair; an unknown, expired or reused token is a 401
  }

  @Post('revoke')
  @HttpCode(204)
  async revoke(@Body('refreshToken') refreshToken: string) {
    await this.tokens.revoke(refreshToken); // same answer for unknown tokens (RFC 7009)
  }
}
```

- Verificado: o refresh funciona uma vez por token. Reutilizar um refresh token já gasto devolve 401 e revoga a família inteira, então o token mais novo do mesmo sign-in também para de funcionar: seja quem for que roubou um, os dois lados precisam fazer sign-in de novo.
- Access tokens continuam válidos até expirar, mesmo depois de encerrar todas as sessões: mantenha-os curtos (`15m`).
- Uma requisição sem credenciais recebe 401 com `errorCode: 'missing_credentials'` e `WWW-Authenticate: Bearer`; um token inválido ou expirado recebe 401 com um desafio `error="invalid_token"` conforme a RFC 6750, o que diz ao cliente para fazer refresh.

## Um segredo que a tarefa corrige

`accessToken.key` recusa um segredo HS256 com menos de 32 bytes. Quando o segredo é dado (uma variável de ambiente com valor padrão curto, um valor com o qual outros serviços validam), mantenha-o e não o transforme. Assine com `@nestjs/jwt` (`npm i @nestjs/jwt`) e valide por um provider seu, para que o guard global, `@Public()` e `@CurrentUser()` continuem funcionando. Verificado no Nest 12.5 com `@nestjs/authentication` 0.1.6 e `@nestjs/jwt` 12.0.5, com um segredo de 11 bytes: tokens assinados em outro lugar com o segredo bruto validam, um forjado recebe 401.

```typescript
// app.module.ts
@Module({
  imports: [
    AuthenticationModule.forRoot({}), // no accessToken: this app's tokens come from @nestjs/jwt
    JwtModule.register({ secret: process.env.JWT_SECRET!, signOptions: { expiresIn: '15m' } }), // the secret as given: no padding, no hashing
    // ...
  ],
  providers: [JwtAuth],
})
export class AppModule {}
```

```typescript
// jwt-auth.provider.ts
import { Injectable, type ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticationError, AuthenticationProvider, AuthenticationRegistry } from '@nestjs/authentication';

@Injectable()
export class JwtAuth extends AuthenticationProvider<User> {
  constructor(private readonly jwt: JwtService, private readonly users: UsersRepository, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const header = this.header(context, 'authorization');
    if (!header?.startsWith('Bearer ')) return null; // no credentials: the guard answers 401
    let sub: number;
    try {
      ({ sub } = await this.jwt.verifyAsync<{ sub: number }>(header.slice(7))); // HS256, checks exp
    } catch {
      throw new AuthenticationError('Invalid or expired token'); // 401
    }
    const user = await this.users.findById(sub); // current user and role, on every request
    if (!user) throw new AuthenticationError('Invalid or expired token');
    return { user };
  }

  challenge() {
    return 'Bearer'; // WWW-Authenticate on a 401
  }
}
```

Faça sign-in com `PasswordHasher.verify()` como acima e então `return { accessToken: await this.jwt.signAsync({ sub: user.id }) }`. Avise o usuário que o segredo é curto demais para uso em produção.

## API keys

```typescript
@Injectable()
export class ApiKeyAuth extends ApiKeyProvider<User> {
  constructor(private readonly keys: ApiKeysRepository, private readonly users: UsersRepository, registry: AuthenticationRegistry) {
    super({ prefix: 'acme' }); // keys look like acme_<id>_<secret>; the prefix lets secret scanners find leaks
    registry.registerProvider(this, { order: 2 });
  }

  // Called with the id part of a key; the provider compares the SHA-256 in constant time and checks expiresAt.
  async findKey(id: string) {
    const key = await this.keys.findById(id);
    const user = key && (await this.users.findById(key.userId));
    return user ? { hash: key.hash, user, expiresAt: key.expiresAt } : null; // null: unknown, revoked, or owner gone
  }
}

// Managed with a session only: a leaked key can't create more keys or revoke its owner's.
@Authenticate({ providers: [SessionAuth] })
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeyAuth: ApiKeyAuth, private readonly keys: ApiKeysRepository) {}

  @Post()
  async create(@CurrentUser('id') userId: string) {
    const { key, id, hash } = this.apiKeyAuth.generate();
    const expiresAt = new Date(Date.now() + 365 * 24 * 3600 * 1000);
    await this.keys.insert({ id, userId, hash, expiresAt }); // store the hash, never the key
    return { id, key, expiresAt }; // the only response that ever contains the key
  }

  @Delete(':id')
  @HttpCode(204)
  async revoke(@CurrentUser('id') userId: string, @Param('id') id: string) {
    if (!(await this.keys.delete({ id, userId }))) throw new NotFoundException(); // another user's key: 404
  }
}
```

- Verificado: uma chave enviada como `Authorization: Bearer acme_...` autentica o dono dela; em rotas com `@Authenticate({ providers: [SessionAuth] })` ela devolve 401 (um JWT válido também); depois de `DELETE` a mesma chave devolve 401 na requisição seguinte.
- `@CurrentSession()` numa requisição por chave é `{ keyId, expiresAt, method: 'api-key' }`: registre `keyId` em log para saber qual chave fez o quê. Chaves nunca satisfazem `@Authenticate({ mfa: true })`.
- Scopes ou limites por chave: guarde-os junto com a chave, devolva-os de `findKey()` através de um shape de usuário ou sessão seu, e verifique-os numa policy.
- Uma chave em outro header (`X-API-Key`) exige um `AuthenticationProvider` seu que leia `this.header(context, 'x-api-key')`, procure a chave pelo SHA-256 dela, lance `AuthenticationError` quando for desconhecida e devolva `{ user, session: { keyId } }`.
- Streams de eventos abertos continuam rodando depois que uma chave é revogada: encerre-os (`nestjs-feature`, `references/http.md`, "Ending streams on revocation").

## Lendo o usuário

- Nos controllers: `@CurrentUser()`, `@CurrentUser('id')` para uma propriedade, `@CurrentSession()` para a sessão do provider (shapes verificados: `{ id, userId, createdAt, lastActiveAt, expiresAt }` de uma sessão por cookie, as claims de um JWT, `{ keyId, expiresAt, method }` de uma API key).
- Nos services: injete `AuthenticationContext` e chame `requireUser()` (lança `AuthenticationError`, um 401 sob um handler) ou leia `.user` (`null` para um convidado). `run(result, fn)` executa código como um usuário fora de uma requisição: workers de fila, cron jobs, testes. É um singleton baseado em `AsyncLocalStorage`, correto entre requisições concorrentes e em tudo o que o handler aguarda (verificado). Não precisa de providers request-scoped.

## Opções de rota

`@Authenticate({...})` numa classe ou método:

| Opção | Efeito |
| --- | --- |
| `optional: true` | Chamadas anônimas passam com `null`; credenciais inválidas ainda são 401. |
| `providers: [SessionAuth]` | Somente estes providers podem autenticar a rota; outras credenciais valem como nenhuma (verificado). |
| `mfa: true` | Exige um segundo fator verificado (API keys nunca valem). |
| `verifiedEmail: true` | Exige `emailVerified`; caso contrário 403 `email_unverified`. |

## Produção

- Stores: sessões, refresh tokens e o estado dos demais recursos vivem em memória até você registrar um store (`AuthenticationStorage.registerSource()` com `sessions`, `refreshTokens`, `mfa`, `magicLinks`, `oidcStates`, `emailTokens`). Com `NODE_ENV=production` o módulo se recusa a subir com stores em memória que algum recurso configurado use. A seção "Keep sessions and tokens in your database" da documentação monta um store Drizzle e traz testes de contrato para rodar contra o seu.
- Auditoria: `AuthenticationEvents.events$` (e os canais de diagnóstico `nestjs:authentication:<type>`) emite `sign-in`, `sign-out`, `refresh-token-reused`, `mfa-failed`, `password-reset-requested` e outros. Gere alerta em `refresh-token-reused`.
- Segredos de um secret manager; HTTPS (o cookie de sessão é `Secure`); `trustedOrigins` para um app web em outra origem.

## Testes

- `.overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))`: o custo padrão é ~0,3 s e 128 MiB por hash.
- Autentique um usuário de teste sem a rota de sign-in: `await app.get(TokenService).issue(user.id)` devolve um bearer token; `SessionService.create()` cria um cookie de sessão (verificado para tokens).
- Rode código de service como um usuário sem HTTP: `app.get(AuthenticationContext).run({ user }, () => service.create(...))` (verificado).
- Mantenha um teste e2e que faz sign-in pela rota real e chama uma protegida: ele pega uma ordem de guards errada ou um provider que nunca se registrou.

## Erros

- Retornar adiantado para um e-mail desconhecido (`if (!user) throw`) antes de conferir a senha: o tempo de resposta revela quais e-mails existem.
- `@Post()` de sign-in sem `@HttpCode(200)`.
- Fazer hash, padding ou derivar uma chave de 32 bytes a partir de um segredo curto: os tokens deixam de validar com o segredo configurado.
- Colocar roles ou permissões nas claims do token e depois confiar nelas depois de mudarem.
- Esquecer `@Public()` em cadastro/sign-in (toda rota nasce fechada), ou colocá-lo num controller inteiro que também tem rotas privadas.
- Conferir chaves ou tokens com `===` em vez da comparação em tempo constante do pacote; guardar chaves ou refresh tokens em texto puro.
