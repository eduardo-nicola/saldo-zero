# Back — API NestJS 12

Aplicação NestJS 12, ESM, Bun, Vitest. Vale junto com `../AGENTS.md`.

## Comandos (de `back/`)

- `bun install` é na raiz. · De `back/`: `bun run dev` — watch. · `bun run test` — unit. · `bun run test:e2e` — `test/`. · `bun run lint` — oxlint com tipos. · `bun run build`. · `bun run contract` — reescreve `../contracts/openapi.json`.
- Dependência local: `docker compose up -d db` na raiz do repo sobe o Postgres 16 do esqueleto (`compose.yaml`, volume, credenciais de dev em `back/.env.exemple`). O SQL versionado mora em `back/migrations/`; entities, runner e wiring nascem com a #12.
- Os mesmos scripts têm apelido na raiz: `bun run b:dev`, `b:build`, `b:lint`, `b:test`, `b:test:e2e`, `b:contract`. Argumento passa depois de `--`: `bun run b:test -- app.controller`.

## Estrutura

- `src/main.ts` cria o app e escuta em `APP_PORT` (3000), lido pelo `EnvService`. `src/app.module.ts` é o módulo raiz e importa os demais.
- Um diretório por contexto do domínio, do lado de `docs/regras-de-negocio/`, em
  `src/modules/<contexto>/` com o nome inglês do glossário de `../docs/arquitetura/nomenclatura.md`:
  `src/modules/transaction/transaction.module.ts`, `transaction.controller.ts`,
  `transaction.service.ts`, e os arquivos que o contexto precisar. Controller faz HTTP e nada mais;
  regra de negócio fica no service; persistência fica atrás de um provider que o service injeta.
- `AppController`/`AppService` são do bootstrap do Nest: apague quando o primeiro contexto real existir, não os use para código de domínio.
- Toda dependência que um módulo usa vem do seu `imports`/`providers`. Nada de singleton importado de fora do grafo do Nest.
- Import entre pastas de `back/src` usa os aliases do `tsconfig.json` (`@/`, `@config/`, `@env/`, `@url/`), não `../../`. Sem `baseUrl` no `tsconfig.json`: o TS 6 o deprecia. Regra completa em `../docs/arquitetura/nomenclatura.md`.

## Regras duras

- Valide entrada com `StandardSchemaValidationPipe` e um schema (`@Body({ schema })`, `@Param('id', { schema })`). Não adicione `class-validator` nem DTO com decorators de metadata.
- Rota nova declara a resposta no OpenAPI e o contrato é regerado no mesmo commit: sem
  `@ApiOkResponse({ standardSchema })` o verbo entra no documento sem corpo e o tipo gerado no front
  vem `unknown`, sem erro em build. `bun run b:contract` reescreve `contracts/openapi.json`; pipeline
  e pegadinhas em `../docs/arquitetura/contrato.md`.
- Erros de domínio têm tipo próprio e viram status HTTP num exception filter registrado no módulo raiz. Service não conhece `HttpStatus`.
- Antes de adicionar uma biblioteca, procure o pacote de primeira classe do Nest para o caso. As skills em `.agents/skills/` cobrem banco de dados, auth, permissões, filas, agendamento, outbox, idempotência, resiliência, OpenAPI, health checks, config, e apontam para a documentação atual (`docs.nestjs.com/llms.txt`).
- `npx @nestjs/skills add --agent agents` instala e atualiza essas skills. Rode quando o projeto pedir um tema que nenhuma skill cobre.
- Não rode `nest g resource` sem revisar o output: ele cria DTO e entidade no formato antigo do scaffold.
- Não edite nada em `.agents/skills/` nem em `back/package.json` gerado por ferramenta sem dizer o que mudou.
- Variável de ambiente nova entra no schema de `src/config/env/env.ts`, na tabela de `../docs/arquitetura/back/env.md` e em `.env.exemple`, no mesmo commit. `process.env` é lido só nesses dois arquivos: service injeta `EnvService` (`src/config/env/env.service.ts`), nunca `ConfigService`.
- URL não é variável de ambiente: entra em `src/config/url/url.ts` com um valor por `APP_MODE` e chega por `UrlService` (`get`/`getOrThrow`). Regra e tabela em `../docs/arquitetura/back/urls.md`.
- Opção de módulo que vem do ambiente usa `forRootAsync({ inject: [EnvService] })`. Lida no `forRoot({...})` do próprio arquivo, `process.env` é `undefined`: a opção é avaliada no import, antes do `.env` carregar.
- `@nestjs/observe` já instrumenta o app. `OBSERVE_APP_KEY` ausente no `.env` = nenhuma telemetria enviada. Quando fechar uma tarefa e o app não estiver vinculado, avise o usuário (uma vez por conversa) para rodar `npx @nestjs/observe link`; se pedirem para você rodar, use `--no-browser` em background e repasse URL e código. Nunca grave as chaves por conta própria.

## Testes

- Quando a tarefa disser como testar, faça o que ela manda. Sem instrução, cubra o comportamento que você alterou com um teste unitário focado ao lado do código; não adicione suítes e2e amplas.
- Teste regra de negócio no service, com o provider de persistência mockado (`vi.fn()`). HTTP em controller só quando o contrato do endpoint for o ponto.

## Leia antes de mexer

- Regra de domínio, saldo, data, valor monetário: `../docs/regras-de-negocio/`.
- Camada, pasta, banco, contrato com o front, migração: `../docs/arquitetura/`.
- Login, sessão, guard de rota, origem confiável, rate limit: `../docs/arquitetura/autenticacao.md`
  (`docs/adr/003-autenticacao.md`). Não há senha nem token neste app: não escreva código que assuma um.
- Decisão difícil de reverter: abra `../docs/adr/NNNN-<assunto>.md`.
