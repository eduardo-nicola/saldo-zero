# ADR 001: Banco e camada de acesso

- **Status**: aceito
- **Data**: 2026-12-17
- **Issue**: #2 (épico #1, Fundações)
- **Decisão**: Postgres 16 + TypeORM, pelo pacote de primeira classe do Nest (`@nestjs/typeorm`
  12.0.3, `typeorm` 1.1.4, driver `pg` 8.23.1).

## Contexto

`back/` não tinha banco nem ORM instalados, e a pergunta travava modelagem (#7), Postgres local (#8),
harness de testes (#9) e todo repositório. O domínio que `docs/regras-de-negocio/` descreve põe
pressão real na escolha: seis números independentes (`conceitos-centrais.md`) que são somas sobre o
mesmo conjunto de lançamentos, filtradas por estado (`estados-do-lancamento.md`) e por recorte de mês
(`recorte-de-mes.md`); reversão é lançamento no sentido contrário, não estado
(`reversa-de-lancamento.md`); e o valor comprometido precisa enxergar meses que ainda não chegaram
(`valor-comprometido.md`). Isso significa transação, agregação no banco e dados que não podem
arredondar.

## Critérios

Vêm da issue #2: migração versionada, transação, coluna numérica exata para centavos (sem float),
suporte a ESM/Bun, custo de trocar de autor no futuro. O `back/AGENTS.md` põe um anterior: antes de
adicionar biblioteca, procurar o pacote de primeira classe do Nest para o caso.

| Critério | TypeORM | Drizzle | Prisma | Kysely |
| --- | --- | --- | --- | --- |
| Pacote de primeira classe do Nest | `@nestjs/typeorm` | `@nestjs/drizzle` (v1 ainda em `rc`) | não | não |
| Migração versionada | classes geradas pela CLI, a partir de um `DataSource` fora do DI | SQL gerado, legível antes do commit | `migrate dev`/`deploy`, formato próprio | geradas por pacote à parte |
| Transação | `dataSource.transaction(manager)` | `db.transaction(tx)` | `$transaction` | `transaction()` |
| Centavos exatos | `bigint`/`numeric`, com transformer | `bigint({ mode })`/`numeric` | `Decimal`/`Int` | `bigint`/`numeric` |
| ESM/Bun | verificado (abaixo) | não verificado aqui | exige engine binária | não verificado aqui |
| Custo de trocar de autor | médio: decorators e `Repository` acoplam a entity | baixo: é SQL e TS puro | alto: schema `.prisma` e cliente próprios | baixo: query builder fino |

## Decisão

**Postgres + TypeORM.** O desempate foi o pacote de primeira classe do Nest: `@nestjs/typeorm` já é
integrado ao grafo de dependência (`forRootAsync` com o `EnvService`, `DataSource` injetável,
conexão fechada no shutdown), sem depender de uma versão `rc` do ORM. O custo de trocar de autor do
TypeORM é aceitável porque as entities ficam finas e as queries ficam atrás de um provider de
persistência por contexto, como `back/AGENTS.md` já exige — trocar de ORM depois reescreve esse
provider, não o service onde a regra de negócio mora.

**A conexão entra campo a campo** (`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`), e
não por uma `DATABASE_URL`: uma URL só diz que a conexão está errada, os cinco campos dizem qual.
Os três sem default (`DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`) também evitam o `PGUSER`/`PGPASSWORD`
que o libpq lê do processo — regra e motivos em `docs/arquitetura/back/env.md`.

Rejeitados: **Drizzle** (a mesma integração existe, mas sobre `drizzle-orm@rc`; fica como primeira
alternativa se o `rc` virar gargalo), **Prisma** (o schema e o cliente são os laços mais caros de
desfazer, e o driver continua sendo o `pg`), **Kysely** (sem integração com o grafo do Nest, e o app
não é SQL puro: tem entidades e relations), **SQLite/libSQL** (testes síncronos escondem a corrida
que o Postgres expõe, e não há `numeric` com escala garantida nem `timestamptz`).

## Consequências

O que passa a valer em código, a partir daqui:

1. **`synchronize: false`, sempre.** O schema muda por migração versionada, commitada e lida antes do
   merge. `synchronize: true` só em banco descartável: ele apaga coluna e dado.
2. **`save()` nunca é o caminho de atualização.** Carregar uma entity, mexer e `save()` insere a
   linha de novo se ela sumiu entre as duas operações. Atualiza-se com
   `repo.update({ id, userId }, changes)` e verifica-se `result.affected`; deleta-se com
   `repo.delete({ id, userId })`. Uma coluna que não pode voltar sozinha é campo de entity, não
   parâmetro de update em lote.
3. **Query escopada por dono no `WHERE`**, nunca filtrada depois de carregar: `where: { id, userId }`.
   Os seis números são por usuário, e um esquecimento aí vaza dado de outra pessoa.
4. **Dinheiro é inteiro em centavos em coluna `bigint`.** Nenhum valor do domínio é `float`,
   `double precision` ou `decimal` fracionário: `0.1 + 0.2 === 0.30000000000000004` é o motivo, e
   soma de lançamento é o que os seis números são. Consequência medida do driver `pg`: `bigint` e
   `numeric` **chegam como `string`** (inclusive o resultado de `SUM()`), então a conversão para
   `number` é explícita e acontece no ponto que precisa de aritmética — o TypeORM faz isso com
   `transformer` na coluna, e o limite seguro é 2^53-1 centavos, não 2^31.
5. **Agregação no banco, não na memória.** As somas dos seis números e o recorte de mês são
   `GROUP BY`, não `find()` seguido de `reduce()`: o que se testa é o que produz o número.
6. **Violação de constraint é mapeada, não pré-verificada.** Insira e capture o `23505` do Postgres
   em `QueryFailedError.driverError.code` para responder 409; checar antes deixa duas requisições
   concorrentes passarem pelas duas checagens.
7. **Transação curta.** Nenhuma chamada HTTP, fila ou espera de usuário dentro de
   `dataSource.transaction()`; isso segura conexão do pool. Query que precisa da transação recebe o
   `EntityManager` como parâmetro, em vez de usar o repositório injetado (que roda em outra
   conexão).
8. **`retryAttempts: 1`.** Banco fora do ar derruba a subida na hora, em vez de espernear 30 s de
   retry — mesmo comportamento das demais variáveis obrigatórias em `docs/arquitetura/back/env.md`.
9. **Uma connection por app.** O `DataSource` vem do grafo do Nest e é fechado no shutdown; ninguém
   cria `new DataSource()` dentro de service.

## Evidência medida

Executado em 2026-12-17 com Postgres 16.16 em container descartável (nada commitado para isso) e o
`AppModule` real:

- `TypeOrmModule.forRootAsync` recebeu os cinco campos do `EnvService`, o `DataSource` inicializou,
  `select current_database(), version()` respondeu `saldozero` / `PostgreSQL 16.16`, e `app.close()`
  destruiu a conexão (`isInitialized: false` depois).
- Banco fora do ar derruba a subida na hora: `ECONNREFUSED` com `retryAttempts: 1`, verificado em
  `bun run dev` e em `node dist/main` apontando para uma porta vazia.
- Os aliases do `tsconfig.json` (`@/`, `@config/`, `@env/`) sobrevivem ao build: `nest build`
  reescreve os caminhos no `dist/` e o `node dist/main` resolve sem loader — verificado rodando.
- `bigint` lido de volta: `"1000001"` (`string`). `numeric(18,2)`: `"10000.01"` (`string`).
  `SUM(centavos)`: `"1000001"` (`string`). É a regra 4 acima, não uma suposição.
- `bun run b:lint`, `bun run b:test` (28), `bun run b:test:e2e` e `bun run b:build` passando, com o
  `DataSource` substituído no teste de wiring para a suíte não depender de Postgres no ar.

## O que este ADR não decide

- **Tabelas, colunas e o esqueleto das migrações**: issue #7, que este ADR destrava. A pasta de
  migrations e o arquivo de `DataSource` para a CLI (que não tem DI do Nest) nascem lá.
- **Como o Postgres sobe localmente e com que valores de desenvolvimento**: issue #8.
- **Suíte de integração batendo no banco de verdade** (o `.int-spec.ts` já é apanhado por
  `bun run test:e2e`; falta o banco de teste): issue #9.
- **Idioma dos nomes de coluna e propriedade de entity**: issue #6.
