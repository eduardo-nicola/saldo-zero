# Autenticação

Regra decidida em [`docs/adr/003-autenticacao.md`](../adr/003-autenticacao.md): a identidade vem do
Google (OIDC), o app não guarda senha, e a credencial é um cookie de sessão httpOnly. Esta página é o
contrato que os dois apps cumprem.

## As quatro rotas

| Rota | O que faz | Autenticada |
| --- | --- | --- |
| `GET /auth/oidc/:provider/login` | 302 para o provedor. Aceita `?redirectTo=/caminho` (só caminho relativo) | `@Public()` |
| `GET /auth/oidc/:provider/callback` | 302 para o `redirectTo` do login com a sessão criada | `@Public()` |
| `POST /auth/sign-out` | mata a sessão e limpa o cookie: 204 | sim — sem sessão, 401 |
| `GET /me` | `{ id, name, email }` de quem está na sessão | sim |

`:provider` é `google` hoje. Os nomes estão em inglês porque `nomenclatura.md` (issue #6) manda o
segmento de rota ser código, não palavra de tela.

## O que o front faz

1. **Nunca guarda token.** Não existe token. A sessão é o cookie `__Host-sid` (`sid` em dev sem
   HTTPS), httpOnly: ele não aparece em `document.cookie`, não vai em header e não entra em
   `localStorage`. Quem escreve "salvar a sessão" na SPA está escrevendo código para uma credencial que
   não existe.
2. **Descobrir o estado de login é uma chamada.** No boot, `GET /me`. 200 → logado, com o usuário na
   mão; 401 → não logado. Não há "estado de auth" derivado de armazenamento local.
3. **Entrar é sair do app.** Um `401` em qualquer rota de dado, ou o clique em "Entrar com Google",
   leva a `location.href` para `backPublic + '/auth/oidc/google/login?redirectTo=' + caminhoAtual`
   (`backPublic` é a chave da origem do back em `docs/arquitetura/back/urls.md`).
   A URL é a do back porque a rota não existe na origem da SPA; sendo navegação de topo, não precisa de
   CORS.
4. **`fetch` com credenciais.** Toda chamada ao back é `credentials: 'include'`; sem isso o browser não
   envia o cookie e o app inteiro responde 401 para quem já entrou.
5. **Sair é `POST /auth/sign-out`** e depois `location.href = '/'`, com o estado da SPA jogado fora
   de qualquer forma: 204 é "sessão morta", 401 é "não havia sessão" — as duas acabam no mesmo lugar.

## O que o back garante

- **Toda rota nasce atrás do guard global.** `@Public()` é exceção escrita à mão, só nas duas rotas de
  acesso (`login` e `callback`). Uma rota de dado esquecida não vaza: responde 401.
- **O `userId` da sessão é o único dono possível.** Toda query do domínio leva `userId` no `WHERE`
  (#21), lido de `@CurrentUser('id')` ou `AuthenticationContext.requireUser()` — nunca de parâmetro da
  requisição.
- **Origem confiável em duas listas**, ambas com a origem do front saída de `UrlService`
  (`URL_KEYS.front`, tabela em `src/config/url/url.ts`):
  `session.trustedOrigins` nas opções do módulo e `app.enableCsrfProtection({ trustedOrigins })` no
  `main.ts`. Só uma das duas deixa a SPA fora do mesmo *site* levando 403 em `POST`.
- **Front e back no mesmo registrable domain** (`app.` / `api.` do mesmo domínio): o cookie é
  `SameSite=Lax`, e é isso que traz a sessão de volta no redirect do Google.
- **Rate limit** no fluxo de acesso: 10/min por IP no `login`, 20/min no `callback`, 100/min no resto
  (`@nestjs/throttler` global).

## Como erro aparece

Forma do envelope da ADR 002 (`code`, `message`, `fields`), que #13 instala; hoje o guard devolve o
corpo nativo do pacote. Os três códigos que esta decisão produz:

| Situação | Status | `code` | O que o front faz |
| --- | --- | --- | --- |
| Sem sessão, sessão expirada, usuário apagado | 401 | `unauthenticated` | volta para a tela de entrar, com o caminho atual no `redirectTo` |
| `POST` de origem não confiável | 403 | `cross_origin_request` | bug de config de origem, não do usuário |
| Estourou o rate limit | 429 | `too_many_requests` | espera; nunca retenta em loop |

Sessão expirada e ausência de sessão são o mesmo 401, e é decisão (ADR 003, regra 14): o provider trata
de propósito cookie ausente, vencido ou desconhecido como "sem credenciais", e as duas telas têm o mesmo
botão. #20 pedia as duas distinguíveis; a resposta é não.

## O que não existe aqui

Senha, política de senha, "esqueci minha senha", verificação de e-mail, JWT, `localStorage`,
refresh token e bloqueio de conta. Apareceu uma dessas em código, alguém mudou a decisão: abre ADR.
