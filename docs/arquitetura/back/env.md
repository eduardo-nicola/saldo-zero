# Variáveis de ambiente (`back/`)

O schema em `back/src/config/env.ts` é a única porta de entrada do ambiente no
backend. O `ConfigModule.forRoot` do módulo raiz valida o `process.env` contra
ele no boot, e o `ConfigService` entrega o valor já interpretado (número,
default aplicado).

| Variável             | Default   | Tipo no `ConfigService`   | Lida por                                            |
| -------------------- | --------- | --------------------------- | --------------------------------------------------- |
| `APP_PORT`           | `3000`    | `number`                    | `src/main.ts` — porta de escuta                     |
| `APP_MODE`           | `'dev'`   | `AppMode`                   | `src/main.ts` — log da URL no boot, só em `dev`     |
| `DATABASE_URL`       | obrigatória | `string` (URL `postgres://`) | `src/app.module.ts` → `TypeOrmModule.forRootAsync` |
| `OBSERVE_APP_KEY`    | ausente   | `string \| undefined`       | `src/app.module.ts` → `ObserveModule.forRootAsync` |
| `OBSERVE_APP_SECRET` | ausente   | `string \| undefined`     | `src/app.module.ts` → `ObserveModule.forRootAsync`  |

## Regras

- O `.env` lido é o do diretório de trabalho (`back/.env`). Copie `back/.env.exemple` para `back/.env`.
- `.env` não se commita. `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` ausentes ou vazios = nenhuma telemetria enviada.
- Variável obrigatória malformada derruba a subida do app, não a primeira requisição que precisa dela.
- `DATABASE_URL` não tem default: sem banco o app não sobe, e `retryAttempts: 1` faz a falha ser imediata (`docs/adr/001-escolha-de-banco-e-orm.md`).
- Variável nova entra no schema de `back/src/config/env.ts`, nesta tabela e em `back/.env.exemple`, no mesmo commit.
- String vazia conta como ausente (`blankAsUndefined` em `env.ts`): `APP_MODE=` no `.env` cai no default em vez de virar `''`.
- Os modos são as três chaves de `APP_MODES` (`src/config/env.ts`), e o tipo é `AppMode`, derivado do próprio objeto. Comparar com `APP_MODES.dev`, nunca com `'dev'` solto. Valor fora dos três derruba a subida; ninguém duplica a lista em outro arquivo.
- Valor do ambiente em opção de outro módulo usa `forRootAsync({ inject: [ConfigService] })`. `process.env` lido no `forRoot({...})` do próprio arquivo é `undefined`, porque a opção é avaliada no import, antes do `.env` carregar.
- `process.env` fora de `src/config/env.ts` e de `src/main.ts`: só em caso justificado nesta tabela.

## Em aberto

- `APP_MODE` só é lido hoje pelo log de boot. O que cada modo muda no app (telemetria, CORS, log level) ainda não está definido.
