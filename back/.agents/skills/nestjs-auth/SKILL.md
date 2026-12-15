---
name: nestjs-auth
description: Sign-in, sessões, bearer tokens, API keys e permissões em uma aplicação NestJS com os pacotes de primeira classe @nestjs/authentication e @nestjs/authorization - verificação de senha timing-safe, um guard global com @Public(), policies com @Can(), e o que fazer quando uma tarefa corrige o segredo JWT ou o formato do token. Use ao adicionar ou alterar autenticação ou autorização em uma aplicação NestJS.
license: MIT
---

# Autenticação e autorização em NestJS

Use os pacotes de primeira classe em vez de montar auth com `@nestjs/jwt`, Passport e bcrypt:

```bash
npm i @nestjs/authentication @nestjs/authorization
```

- `@nestjs/authentication` (docs: https://docs.nestjs.com/security/authentication.md): um guard global que coloca toda rota atrás de sign-in, `@Public()` para abrir uma delas, `@Authenticate({ optional: true })`, `@CurrentUser()`, `PasswordHasher` (scrypt), sessões, `TokenService` (JWT de acesso + refresh tokens com rotação), `ApiKeyProvider`, TOTP, magic links, OIDC. Sem dependências de terceiros.
- `@nestjs/authorization` (docs: https://docs.nestjs.com/security/authorization.md): policies como providers, `@Can(Policy, 'ability')` nas rotas, `AuthorizationService.authorize()` nos services. Nega qualquer rota que não declare verificação.

## Regras que importam

- **Verifique senhas com `PasswordHasher.verify(password, found?.passwordHash)`** e só então decida. Sem usuário, ele confere um hash dummy, então um e-mail desconhecido demora tanto quanto uma senha errada. Nunca faça `if (!user) throw` antes de conferir o hash: a resposta mais rápida revela a qualquer um quais e-mails estão registrados. Gere o hash com `passwordHasher.hash()`; injete `PasswordHasher` (o módulo fornece).
- **Sign-in é `@Post()` + `@HttpCode(200)`**: não cria nada, então não é 201.
- **`accessToken.key` precisa ter pelo menos 32 bytes** para HS256 (`openssl rand -base64 32`); uma menor derruba o app na inicialização. Nunca faça hash, padding nem derive uma chave mais longa a partir de um segredo curto: os tokens passam a ser assinados com outra chave, e qualquer coisa que os valide com o segredo configurado os rejeita.
- **Quando a tarefa corrige o segredo ou o formato do token** (um `JWT_SECRET` dado, um valor padrão, tokens que outros serviços validam), mantenha exatamente como está. Se tiver menos de 32 bytes, assine e valide com `@nestjs/jwt` usando esse segredo, e plugue a validação no `@nestjs/authentication` como um `AuthenticationProvider` seu, para que o guard global, `@Public()` e `@CurrentUser()` continuem funcionando. Diga no seu resumo que o segredo é curto demais para produção. Código: [references/authentication.md](references/authentication.md#um-segredo-que-a-tarefa-corrige).
- **Refresh tokens rotacionam e detectam roubo.** `TokenService.refresh()` gasta cada refresh token; reutilizar um devolve 401 e revoga a família inteira, então o cliente precisa fazer sign-in de novo. Access tokens continuam válidos até expirar: mantenha `ttl` curto.
- **Services leem o usuário de `AuthenticationContext`** (`requireUser()`), um singleton baseado em `AsyncLocalStorage`: nada de providers request-scoped, e `run({ user }, fn)` para workers e testes.
- **Carregue o usuário em toda requisição** no `validate()`/`authenticate()` do provider, e leia as roles dele, não das claims do token: uma mudança de role ou um usuário excluído passa a valer na hora.
- **Guards globais rodam na ordem de import**: importe `AuthenticationModule` antes de `AuthorizationModule` (o app se recusa a subir ao contrário). Um guard custom que define `request.user` entra como `APP_GUARD` antes de `AuthorizationModule`.
- **`@nestjs/authorization` nega toda rota que não declara nada**: depois que `AuthorizationModule` é importado, um usuário autenticado recebe 403 em qualquer handler sem `@Can()`, `@Can.Anyone()` ou `@Public()` (o log de inicialização lista todas). Ao adicionar a um app existente, coloque `@Can.Anyone()` nas rotas que qualquer usuário autenticado pode chamar (por exemplo `GET /me`, os próprios recursos do usuário) e teste-as de novo.
- **401 vs 403**: credencial ausente ou inválida é 401 (a do guard); autenticado mas sem permissão é 403 (`@Can()` ou `ForbiddenException`).
- **Streams autenticam uma única vez.** Uma conexão SSE ou WebSocket aberta mantém seu usuário depois que o token, a API key ou a sessão é revogada, ou que o usuário é excluído. É fácil deixar passar. Encerre o stream quando a credencial dele for revogada: `takeUntil()` num sinal de revogação, mostrado em `references/http.md` de `nestjs-feature`.
- **Corpos de resposta.** O 401 do guard é um `HttpException` (`{ statusCode, message, errorCode }` mais um header `WWW-Authenticate`): um exception filter global pode remodelá-lo como qualquer outro erro.
- **Custo.** No custo padrão, um hash leva ~0,3 s e 128 MiB, no threadpool do libuv. Testes sobrescrevem: `.overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))`. Aplique throttling no sign-in (`nestjs-production`).
- **Armazenamento em memória.** Sessões e refresh tokens vivem em memória até você registrar um store, e com `NODE_ENV=production` o módulo se recusa a subir nesse modo. Uma API só de bearer pode desligar refresh tokens: `refreshToken: false`.

## Escolha o setup

| O app precisa | Use |
| --- | --- |
| Bearer JWTs emitidos por você, segredo à sua escolha | opções de `accessToken` + `JwtBearerProvider` + `TokenService.issue()` |
| Um segredo ou formato de token corrigido pela tarefa | `@nestjs/jwt` + um `AuthenticationProvider` seu |
| Sessões de navegador | `SessionCookieProvider` + `SignInService.signIn()` |
| Chaves para scripts e parceiros | `ApiKeyProvider` (chaves `prefix_<id>_<secret>`, guardadas como SHA-256) ou um provider seu para outro header; gerencie chaves só a partir de uma sessão (`@Authenticate({ providers: [SessionAuth] })`), para que uma chave vazada não consiga gerar outras |
| Checagens de role ou de posse | policies de `@nestjs/authorization` |

Código para cada linha, verificado contra `@nestjs/authentication` 0.1.6 e `@nestjs/authorization` 0.1.4: [references/authentication.md](references/authentication.md), [references/authorization.md](references/authorization.md).
