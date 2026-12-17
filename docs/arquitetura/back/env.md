# Variáveis de ambiente (`back/`)

O schema em `back/src/config/env/env.ts` é a única porta de entrada do ambiente no
backend. O `ConfigModule.forRoot` do módulo raiz valida o `process.env` contra
ele no boot, e o `EnvService` (`back/src/config/env/env.service.ts`) entrega o valor
já interpretado (número, enum, default aplicado).

| Variável             | Default       | Tipo no `EnvService`  | Lida por                                           |
| -------------------- | ------------- | --------------------- | -------------------------------------------------- |
| `APP_PORT`           | `3000`        | `number`              | `src/main.ts` — porta de escuta                    |
| `APP_MODE`           | `'dev'`       | `AppMode`             | `src/main.ts` — log da URL no boot, só em `dev`    |
| `DB_HOST`            | `'localhost'` | `string`              | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `DB_PORT`            | `5432`        | `number`              | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `DB_USERNAME`        | obrigatória   | `string`              | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `DB_PASSWORD`        | obrigatória   | `string`              | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `DB_NAME`            | obrigatória   | `string`              | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `OBSERVE_APP_KEY`    | ausente       | `string \| undefined` | `src/app.module.ts` → `ObserveModule.forRootAsync` |
| `OBSERVE_APP_SECRET` | ausente       | `string \| undefined` | `src/app.module.ts` → `ObserveModule.forRootAsync` |

## Regras

- O `.env` lido é o do diretório de trabalho (`back/.env`). Copie `back/.env.exemple` para `back/.env`.
- `.env` não se commita. `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` ausentes ou vazios = nenhuma telemetria enviada.
- Variável obrigatória malformada derruba a subida do app, não a primeira requisição que precisa dela.
- O banco entra campo a campo (`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`), não por
  URL de conexão: uma URL só diz que a conexão está errada, os cinco campos dizem qual.
- `DB_USERNAME`, `DB_PASSWORD` e `DB_NAME` não têm default: sem banco o app não sobe, e `retryAttempts: 1`
  faz a falha ser imediata (`docs/adr/001-escolha-de-banco-e-orm.md`). Ausentes, elas cairiam no
  `PGUSER`/`PGPASSWORD` do processo — o driver `pg` lê essas variáveis do libpq, e o default de usuário
  nele é o `USER` do sistema.
- Variável nova entra no schema de `back/src/config/env/env.ts`, nesta tabela e em `back/.env.exemple`, no mesmo commit.
- String vazia conta como ausente (`blankAsUndefined` em `env.ts`): `APP_MODE=` no `.env` cai no default em vez de virar `''`. Exceção: `DB_USERNAME=`, `DB_PASSWORD=` e `DB_NAME=` vazias derrubam a subida, porque não há default para cair.
- Os modos são as três chaves de `APP_MODES` (`src/config/env/env.ts`), e o tipo é `AppMode`, derivado do próprio objeto. Comparar com `APP_MODES.dev`, nunca com `'dev'` solto. Valor fora dos três derruba a subida; ninguém duplica a lista em outro arquivo.
- Valor do ambiente em opção de outro módulo usa `forRootAsync({ inject: [EnvService] })`. `process.env` lido no `forRoot({...})` do próprio arquivo é `undefined`, porque a opção é avaliada no import, antes do `.env` carregar.
- O caminho de leitura é `EnvService` → `ConfigService`. O `EnvService` é global (`AppConfigModule`): contexto nenhum declara provider de config próprio.
- `{ infer: true }` do `ConfigService` é um flag só de tipo — em runtime `get` devolve o mesmo valor. Ele existe para a chave casar com o tipo declarado no schema, e por isso fica preso uma vez no `src/config/env/env.service.ts`: fora dele, ninguém escreve a opção.
- `process.env` fora de `src/config/env/env.ts` e de `src/main.ts`: só em caso justificado nesta tabela.

## Em aberto

- `APP_MODE` só é lido hoje pelo log de boot. O que cada modo muda no app (telemetria, CORS, log level) ainda não está definido.
