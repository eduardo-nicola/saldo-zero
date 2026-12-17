# ADR 003: autenticação — identidade, credencial, estado de sessão e rate limit

- **Status**: aceito
- **Data**: 2026-12-17
- **Issue**: #4 (épico #1, Fundações)
- **Decisão**: a identidade vem do **Google (OIDC)** — o app não tem senha. A credencial do navegador
  é o **cookie de sessão httpOnly** (`__Host-sid`, `Secure`, `SameSite=Lax`, 30 dias absolutos / 7 dias
  ocioso) que `@nestjs/authentication` 1.0.0 emite, com o estado das sessões e dos logins em andamento
  no **Postgres**, atrás de um `SessionStore` e um `OidcStateStore` implementados pelo app. Rate limit
  com `@nestjs/throttler` 6.8.0. Um pacote de primeira classe do Nest nos dois casos, zero
  dependência de terceiro.

## Contexto

A issue #4 estava na frente de cinco: #18 (sign-up), #19 (login), #20 (sessão), #21 (isolamento por
usuário) e #36 (telas de acesso). Quem emite credencial, quanto ela dura, onde o front a guarda, com
que algoritmo se hash a senha e o que a resposta de erro revela eram perguntas abertas, e as issues
assumiam respostas diferentes entre si (#18 e #19 falavam em e-mail + senha; #21 só precisava de um
`userId` confiável).

Duas descobertas mudaram o tamanho da decisão. A primeira: o pacote de primeira classe do Nest para
autenticação — que o `back/AGENTS.md` manda procurar antes de adicionar biblioteca — já traz OIDC
dentro. `@nestjs/oidc` **não existe** (404 no registry), mas `@nestjs/authentication` exporta
`google()` e `OidcService`, medido abaixo. A segunda: com OIDC, as três perguntas que a issue pôs sobre
senha (hash, política mínima, enumeração no cadastro) perdem objeto. Não há senha para hash, nem campo
de senha para validar, nem cadastro para revelar e-mail: a conta nasce no primeiro callback.

Isso não é só menos código: é uma superfície de segredo a menos. Sem senha não há hash para rotacionar,
não há "esqueci minha senha" pedindo SMTP, não há lista de senhas vazadas para checar e não há brute
force de credencial no servidor — para entrar, o atacante tem que passar pelo login do Google, que já
rate limita a própria porta.

## Critérios

Vêm da issue #4, de `docs/arquitetura/tests.md` e do `back/AGENTS.md` (pacote de primeira classe
primeiro):

| Critério | Google/OIDC só | E-mail + senha próprios | Os dois | Passkey |
| --- | --- | --- | --- | --- |
| Superfície de segredo no servidor | nenhuma (nenhum hash, nenhum reset) | hash + política + reset + SMTP | a maior das duas | nenhuma |
| Custo de enumerar contas | zero: qualquer identidade autorizada ganha conta | exige resposta idêntica + hash fantasma + cadastro neutro com SMTP | puxa o problema do meio | zero |
| Pacote de primeira classe do Nest | sim, dentro de `@nestjs/authentication` | sim (mesmo pacote) | sim | sim (`PasskeyService`) |
| Fricção no cadastro | um clique | formulário + política + verificar e-mail | duas portas | exige hardware no dispositivo |
| Funciona em dev sem serviço externo | não: precisa de um OAuth client real no Google Cloud | sim | sim | não: WebAuthn pede HTTPS ou `localhost` |
| Custo de operar | duas variáveis, sem expiração de segredo de app | idem, mais deliverability de e-mail | os dois | idem ao Google |

Na credencial, a escolha foi entre cookie de sessão e bearer:

| Critério | Cookie de sessão httpOnly | Bearer JWT + refresh |
| --- | --- | --- |
| Leitura por XSS no front | não alcança o cookie | alcança o token em memória, se sobreviver ao reload vai para `localStorage` |
| Revogação | imediata: a linha sai do store | o access token vive até expirar; só o refresh morre na hora |
| Estado | precisa de store (já há Postgres) | também precisa: o refresh com rotação guarda família no banco |
| Superfície no contrato | nenhuma: o cookie não é payload de endpoint | `/auth/token`, `/auth/refresh`, `/auth/revoke` no contrato do front |
| App nativo futuro | troca a porta de entrada, não a credencial | nativo é onde bearer ganha |
| CSRF | exige `enableCsrfProtection` + origem confiável | imune, por não haver cookie |

## Decisão

**Entrar é um redirect ao Google e um callback; a sessão é uma linha no Postgres, e o cookie só carrega
o token que aponta para ela.**

O navegador chama `GET /auth/oidc/google/login`, o pacote monta a URL de autorização com PKCE (`S256`) e
`nonce`, guarda a transação no `OidcStateStore` e entrega o `__Host-oidc_tx` ao browser para amarrar o
callback a quem começou o login (medido: a descoberta do provider rodou e o URL saiu com
`code_challenge_method=S256`). O callback valida o ID token com as chaves do próprio Google (JWKS e
descoberta são do pacote), entrega o perfil ao `OidcAccountResolver` do app — que busca por
`(provider, subject)` e, não achando, cria a conta — e emite a sessão. A partir daí o front chama
`GET /me` e lê o usuário; toda rota de dado nasce atrás do guard global.

Rejeitados: **e-mail + senha próprios** — é a única escolha desta tabela que obriga o app a guardar um
segredo, escrever uma política de senha, resolver enumeração e manter um canal de e-mail para
recuperação, tudo antes da primeira tela de domínio; **os dois fluxos abertos** — dobra a superfície de
teste para ganhar o que o Google já dá; **bearer JWT** — o front é uma SPA no mesmo *site* do back, o
cookie não alcança o JavaScript e a revogação é imediata; o bearer só paga o custo de um refresh
rotativo para chegar no mesmo lugar, e aparecer um app nativo depois não exige voltar aqui: a sessão é
o estado, a credencial de entrada é outra.

Escolhido entre os stores que o pacote oferece: **Postgres**, não Redis. O `DataSource` já sobe com o
app (ADR 001), o `sessions` tem o `userId` que as queries do domínio escopam, e "suas sessões" é
consulta, não chave de cache. Redis seria um serviço novo para guardar o que já é linha de tabela.

## Consequências

O que passa a valer em código, a partir daqui:

1. **Nenhuma senha em lugar nenhum.** Sem coluna de hash, sem rota de cadastro com senha, sem "esqueci
   minha senha", sem SMTP, sem `JWT_SECRET`: a sessão é opaca, não assinada. #18 perde os casos de
   senha que `docs/arquitetura/tests.md` exemplifica e vira "provisionar conta no primeiro callback".
2. **`@nestjs/authentication` 1.0.0 e `@nestjs/throttler` 6.8.0** entram no `package.json` do `back/`
   com o código de #19, não antes: sem tabela de usuário não há o que registrar, e um ADR não instala
   dependência.
3. **Toda rota nasce 401.** O módulo registra um guard global; `@Public()` vai só nas rotas de acesso
   (`login`, `callback`, `sign-out`). #21 não escreve guard: lê `@CurrentUser('id')` no controller e
   `AuthenticationContext.requireUser()` no service, e escopa o `WHERE` pelo `userId` (regra 3 do
   ADR 001).
4. **Rotas em inglês, com o provedor no caminho** — `GET /auth/oidc/:provider/login`,
   `GET /auth/oidc/:provider/callback`, `POST /auth/sign-out`, `GET /me`. Fecha o descompasso com as
   issues: `nomenclatura.md` (issue #6) já mandava o segmento ser inglês; `/cadastro`, `/acesso` e
   `/mim` de #18/#19/#20 estavam em português.
5. **A credencial não é dado do front.** O cookie é httpOnly e não aparece em payload de endpoint: o
   JavaScript dele não existe, não se lê, não se guarda, não se envia em header. O front sabe que está
   logado porque `GET /me` respondeu 200.
6. **Sessão: 30 dias absolutos, 7 dias ociosa, `touchInterval` de 1 minuto.** Atividade nenhuma
   estende o absoluto; o ocioso desliza. O `touch` limitado é o que mantém o custo em Postgres de uma
   escrita por sessão por minuto, não por requisição.
7. **O banco guarda o SHA-256 do token, nunca o token.** `SessionRecord.id` é o hash; o valor cru só
   existe no `Set-Cookie` (medido). A mesma regra do `ApiKeyProvider` para chaves vale para sessões.
8. **Um store do app para duas contracts**: `SessionStore` (seis métodos) e `OidcStateStore` (dois),
   registrados no construtor de um provider único com `storage.registerSource({ sessions: this,
   oidcStates: this })`. Em produção sem store o app **não sobe** (medido, com a mensagem nomando as
   duas). Expirado conta como ausente, e a leitura que o encontra apaga o registro.
9. **`validate()` carrega o usuário em toda requisição**: devolver `null` derruba a sessão na hora.
   Usuário apagado perde o acesso no pedido seguinte, sem esperar o TTL. É por isso que roles não vão
   para lugar nenhum que sobreviva à requisição.
10. **Duas listas de origem confiável, ambas com a origem do front**: `session.trustedOrigins` (o
    pacote, no sign-in) e `app.enableCsrfProtection({ trustedOrigins })` no `main.ts` (o Nest, em todo
    método que muda estado). Medido: configurando só uma, a SPA leva 403 no `POST /auth/sign-out`.
    GET e HEAD nunca são barrados.
11. **Front e back no mesmo site** (mesmo registrable domain: `app.exemplo.com` e
    `api.exemplo.com`). `SameSite=Lax` é o que traz o cookie de volta no redirect do Google, e Lax não
    atravessa registrable domain diferente. Em produção também é o que mantém o prefixo `__Host-` do
    cookie válido (exige `Secure`, `Path=/`, sem `Domain`). As duas origens não são ambiente: moram na
    tabela de `src/config/url/url.ts` — `front` e `backPublic`, em
    [`docs/arquitetura/back/urls.md`](../arquitetura/back/urls.md) — e chegam por `UrlService`.
12. **Rate limit com o throttler global** (`provide: APP_GUARD`, que em Nest 12 sai de
    `@nestjs/core`, não de `@nestjs/common` — medido). Padrão 100 req/min por IP; `@Throttle` aperta
    para 10/min em `/auth/oidc/:provider/login` e 20/min no `callback`. Sem bloqueio por conta: não há
    credencial para atacar, e bloquear por e-mail é revelar que alguém tem conta.
13. **O 401 e o 429 do pacote ainda não são o envelope da ADR 002** (medido:
    `{"message":"Unauthorized","statusCode":401,"errorCode":"missing_credentials"}`). #13 mapeia
    `AuthenticationError` e `ThrottlerException` para `code`/`message`/`fields`, com `code` estável em
    inglês (`unauthenticated`, `cross_origin_request`, `too_many_requests`). O front ramifica por status
    e `code`, nunca por texto.
14. **Sessão expirada e ausência de sessão são o mesmo 401.** Não é descuido: o provider do pacote trata
    de propósito cookie ausente, vencido ou desconhecido como "sem credenciais", e as duas telas que a
    SPA poderia mostrar têm o mesmo botão ("Entrar com Google"). #20 pedia as duas distinguíveis: este
    ADR fecha a pergunta em não. Se um dia o app precisar dizer "sua sessão expirou", o caminho é um
    ADR novo, não um código no guard.
15. **Se um dia entrar credencial local**, ela não é escolha nova: `PasswordHasher` do pacote (scrypt
    `$scrypt$ln=17,r=8,p=1$`, medido: 512 ms por hash, 402 ms por verify, `verify(senha, null)` →
    `false` para o tempo não denunciar e-mail), política 8+ caracteres exigindo letra e número, e o
    cadastro respondendo genérico — o que puxa verificação de e-mail por SMTP, e então uma issue com
    ADR próprio. Nada disso pega hoje: não existe campo de senha.

## Evidência medida

Executado em 2026-12-17, em app descartável fora do repo (`/tmp/opencode/auth-spike`), com Bun 1.4.5,
Nest 12.7.2, `@nestjs/platform-node` (`NodeAdapter`, o mesmo do `back/src/main.ts`),
`@nestjs/authentication` 1.0.0 e `@nestjs/throttler` 6.8.0:

- O pacote instala no workspace do Bun sem dependência de terceiro (23 pacotes, 1 s) e exporta as 53
  peças do fluxo: `AuthenticationModule`, `SessionCookieProvider`, `SessionService`, `SignInService`,
  `OidcService`, `OidcAccountResolver`, `PasswordHasher`, `AuthenticationStorage`, `Public`,
  `CurrentUser`, `TokenService`, presets `google`/`microsoft`/`github`.
- `GET /private` sem credencial → **401** `{"message":"Unauthorized","statusCode":401,"errorCode":`
  `"missing_credentials"}`. Com cookie forjado → o mesmo 401. Com `@Public()` → 200.
- `GET /auth/oidc/google/login` com client id falso → **302** para
  `https://accounts.google.com/o/oauth2/v2/auth` com `code_challenge_method=S256`, `state`, `nonce` e
  `scope=openid email profile`, e `Set-Cookie: __Host-oidc_tx=…; Max-Age=600; Path=/; HttpOnly; Secure;
  SameSite=Lax`. A descoberta do provider aconteceu de verdade (o URL saiu montado), e o `redirectTo`
  pedido foi aceito.
- `SessionService.create('u1')` → `__Host-sid=<43 chars>; Max-Age=2592000; Path=/; HttpOnly; Secure;
  SameSite=Lax`, com `session.id` sendo base64 de SHA-256 (43 chars), diferente do token do cookie.
  Levando o cookie de volta, `GET /private` respondeu **200** com o usuário.
- `cookie: { secure: false }` → o cookie passa a se chamar `sid`, sem `Secure` (o `__Host-oidc_tx`
  continuou `Secure`: a opção do `session` não alcança a do `oidc`). É a config de dev fora de
  `localhost`.
- `app.enableCsrfProtection({ trustedOrigins: ['http://localhost:5173'] })`: `POST` sem `Origin` →
  302; `POST` com `Origin` que não casa com o host → 403; com a origem confiável → 302, de `Sec-Fetch-Site:
  same-site` e sem ele; `Origin` estranho com `Sec-Fetch-Site: cross-site` → 403; `GET /private` com
  sessão válida e `Origin` estranho → 200. **Sem a lista no `enableCsrfProtection`, a origem confiável
  também leva 403** — as duas listas são independentes.
- Throttler global: quinto `GET` em 1 min → **429**
  `{"statusCode":429,"message":"ThrottlerException: Too Many Requests"}`.
- `NODE_ENV=production` sem store → o boot falha com
  `AuthenticationStorage: no store is registered for 'sessions' (SessionStore) and 'oidcStates'
  (OidcStateStore), and NODE_ENV is "production"` e o caminho de conserto na mesma mensagem. O gatilho
  é `NODE_ENV`, não o `APP_MODE` do repo.
- `PasswordHasher`: hash `$scrypt$ln=17,r=8,p=1$…` em 512 ms, verify em 402 ms, `needsRehash` `false`,
  senha vazia recusada (`password is empty`), `verify(senha, null)` → `false`.
- `@nestjs/oidc`: **404** no registry npm — o OIDC só existe dentro de `@nestjs/authentication`.
- Lido no fonte do pacote (`dist/session/session-cookie.provider.js`, comentário acima do provider, e a
  tabela de respostas em `dist/guards/authentication.guard.js`): "a missing, stale or unknown cookie
  counts as 'no credentials'". Regra 14 é o pacote se comportando como documenta, não dedução nossa.

## O que este ADR não decide

- **Nome de tabela e coluna do usuário, da sessão e da transação OIDC**, e se `(provider, subject)` é
  coluna em `users` ou tabela `user_identities`: #7, sobre o glossário de
  `docs/arquitetura/nomenclatura.md`. O que este ADR fixa é o contrato que a modelagem tem de servir:
  `findByProviderAndSubject(provider, subject)`, seis métodos de `SessionStore`, dois de
  `OidcStateStore`.
- **O shape do perfil quando o Google não manda o nome** (`profile.name` pode vir ausente): detalhe de
  #18, pergunta para o dono do produto, não decisão técnica.
- **O filtro que traduz 401, 403 e 429 para o envelope** (regra 13): #13.
- **Como a SPA guarda o estado de login, o roteamento e para onde ela manda o usuário no 401**: #5 e
  #35; o que o front precisa saber do contrato está em
  [`docs/arquitetura/autenticacao.md`](../arquitetura/autenticacao.md).
- **Verificação de e-mail, magic link, passkey, MFA e second factor**: o pacote traz todos
  (`EmailVerificationService`, `MagicLinkService`, `PasskeyService`, `MfaService`). Nada foi escolhido,
  e nenhum deles entra antes de haver uma issue pedindo.
- **Segundo provedor (Microsoft, GitHub) e a tela "conecte suas contas"**: o `OidcService` já aceita
  `link: true` e o caminho tem `:provider`; abrir outra porta é adicionar config e uma issue.
- **`NODE_ENV` do deploy e onde ele é definido**: #10 e #16. Aqui fica a regra: produção sem
  `NODE_ENV=production` é produção com sessão em memória.
- **Telemetria de logins e "suas sessões"**: `AuthenticationEvents.events$` emite `sign-in`/`sign-out`;
  ninguém escolheu ainda ler isso.
