# URLs (`back/`)

As URLs do app não são variáveis de ambiente. Elas moram em
`back/src/config/url/url.ts`, com um valor por `APP_MODE`, e o `UrlService`
(`back/src/config/url/url.service.ts`) entrega o valor do modo em que o processo
está rodando.

## Por que fora do ambiente

- URL de terceiros (origem do front, origem pública do back) é fato do deploy,
  não da máquina de quem roda: o `.env` de outra pessoa não muda uma origem
  autorizada no console do Google.
- O valor por modo fica visível no diff e é grepável: `git grep 5173` mostra
  onde a origem entra.
- URL faltando no `.env` é string vazia que pipoca na primeira requisição; chave
  faltando no modo derruba o boot com o nome da chave na mensagem.

## Como se usa

- Service injeta `UrlService`, como injeta `EnvService`. Ninguém lê `url.ts`
  direto nem importa `URLS` fora do `UrlService`.
- `urls.get(URL_KEYS.front)` devolve `string | undefined`: para a URL que pode não
  existir no modo.
- `urls.getOrThrow(URL_KEYS.front)` devolve `string` e derruba o boot quando o modo não
  tem valor.
- A chave é `UrlKey`. O nome vem de `URL_KEYS.front`, não de `"front"` solto — a
  mesma regra de `APP_MODES` em `env.ts`.

## Tabela de URLs hoje

| Chave        | `dev`                    | `test`                   | `prod`  | Lida por                                                                                                     |
| ------------ | ------------------------ | ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------ |
| `front`      | `http://localhost:5173`  | `http://localhost:5173`  | ausente | CORS com credenciais, `session.trustedOrigins` e CSRF (`docs/adr/003-autenticacao.md`, entra com a #19)       |
| `backPublic` | `http://localhost:3000`  | `http://localhost:3000`  | ausente | `oidc.callbackUrl`: origem de que se monta `/auth/oidc/google/callback` (idem)                               |

`prod` fica ausente de propósito: o domínio do deploy é decisão das issues #10 e
#16. Até ele existir, subir com `APP_MODE=prod` cai com
`URL "front" não definida para APP_MODE="prod"` — erro certo, e melhor que uma
URL inventada no ar.

## Regras

- Chave nova entra em `URL_KEYS` e na tabela `URLS`, no mesmo commit.
  `UrlsSchema` deriva o shape de `URL_KEYS`, então não há terceira lista para
  esquecer: `url.spec.ts` quebra se a chave existir em um lado e não no outro.
- Modo sem URL é ausência declarada, não string vazia: `""` não passa no schema.
- Formato: URL absoluta em `http`/`https`, sem barra final (`UrlSchema`). Quem
  precisa de caminho escreve `/auth/...` em cima do valor.
- A tabela inteira é validada no construtor do `UrlService`, inclusive o modo que
  não está rodando: erro de digitação em `prod` aparece em `dev`.
- `backPublic` em `dev` e `test` assume o default `APP_PORT=3000`
  (`docs/arquitetura/back/env.md`). Mudou a porta local, mudou a tabela e o
  redirect autorizado no console do Google.
- URL não entra no schema de `env.ts`. Exceção precisa estar escrita aqui com o
  motivo; hoje não há exceção.
- Conexão do banco não é URL: entra campo a campo (`DB_HOST`, `DB_PORT`,
  `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`), regra em `env.md` e no ADR 001.
