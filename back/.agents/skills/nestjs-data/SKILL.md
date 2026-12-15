---
name: nestjs-data
description: Bancos de dados em uma aplicação NestJS com as integrações de primeira classe @nestjs/drizzle e @nestjs/typeorm - registro do banco de dados, injeção dele nos services, schemas ou entities, migrations, transactions e escritas que continuam corretas sob requisições concorrentes. Use ao adicionar ou alterar persistência em uma aplicação NestJS.
license: MIT
---

# Persistência em uma aplicação NestJS

O Nest integra os ORMs mais comuns; escolha um por aplicação e mantenha as queries nos services ou repositories, não nos controllers.

| | Pacote | Documentação |
| --- | --- | --- |
| Drizzle (semelhante a SQL, schema em TypeScript, sem classes) | `@nestjs/drizzle` + `drizzle-orm@rc` (v1) | https://docs.nestjs.com/data/drizzle.md |
| TypeORM (classes de entity, repositories) | `@nestjs/typeorm` + `typeorm` | https://docs.nestjs.com/data/typeorm.md |
| Prisma, MongoDB (Mongoose), Sequelize, MikroORM | | `/data/prisma`, `/data/mongodb`, ... |

Se o projeto já usa um deles, mantenha.

## Drizzle

```typescript
DrizzleModule.forRoot({ drizzle, connection }) // drizzle(): your driver's, e.g. from 'drizzle-orm/libsql'
```

depois `@InjectDrizzle() private readonly db: LibSQLDatabase` (tipo vindo do entry point do driver) em qualquer provider; sem `forFeature()`. O cliente é fechado em `app.close()`/shutdown hooks. As tabelas são objetos simples: `sqliteTable('notes', {...})`, tipos vindos de `$inferSelect`/`$inferInsert`. Migrations: `drizzle-kit generate` e depois `drizzle-kit migrate`, ou `migrate()` do `/migrator` do driver na inicialização.

## TypeORM

`TypeOrmModule.forRoot({ type, database, autoLoadEntities: true, synchronize: false })` na raiz, `TypeOrmModule.forFeature([Note])` no feature module, `@InjectRepository(Note) private readonly notes: Repository<Note>`. Use `synchronize: true` apenas em bancos de desenvolvimento descartáveis: ele pode apagar colunas e dados. Nos demais casos, use migrations.

## Regras

- **Não leia uma entity e chame `save()` nela inteira para atualizá-la.** O `save()` do TypeORM insere a linha se ela sumiu, então um PATCH que carregou uma note pouco antes de um DELETE concorrente a recria. Atualize com `repo.update({ id, userId }, changes)` (ou um query builder) e verifique `result.affected`; delete com `repo.delete({ id, userId })`. No Drizzle, `db.update(notes).set(changes).where(and(eq(notes.id, id), eq(notes.userId, userId))).returning()` e trate a ausência de linha como 404.
- **Escopa por dono na query**, não depois de carregar: `where: { id, userId: user.id }`. Uma linha que não é de quem chamou simplesmente não é encontrada.
- **Mapeie violações de constraint, não pré-verifique.** Insira e capture a violação de unique (o Drizzle envolve o erro do driver: caminhe `error.cause`; SQLite `SQLITE_CONSTRAINT_UNIQUE`, PostgreSQL `23505`) e responda 409; uma busca antes permite que duas requisições concorrentes passem pelas duas.
- **Paginate com cursor** (`WHERE id > :after ORDER BY id LIMIT :limit + 1`), não com `OFFSET`: sem `COUNT(*)` e estável sob inserções.
- **Verificação e escrita em uma única statement ou em uma transaction.** "O e-mail já está em uso? então insira" precisa de um índice unique (capture a violação e responda 409); "conte os admins, depois rebaixe" precisa de uma transaction (Drizzle `db.transaction(async (tx) => ...)`, TypeORM `dataSource.transaction(async (manager) => ...)`).
- **Cascades no schema**: `onDelete: 'cascade'` na foreign key (Drizzle `references(() => users.id, { onDelete: 'cascade' })`, TypeORM `@ManyToOne(() => User, { onDelete: 'CASCADE' })`), e no SQLite ative as foreign keys (`PRAGMA foreign_keys = ON`).
- **Dados que precisam sobreviver a um restart** ficam em um arquivo ou em um banco de dados de servidor, a partir do caminho ou URL configurado, nunca em `:memory:`. Crie o diretório pai se precisar.
- **Números que voltam como strings.** O `bigint` (`int8`) e o `numeric`/`decimal` do PostgreSQL chegam como strings pelo `pg`, porque os números do JavaScript não os armazenam com exatidão. Converta onde precisar de aritmética, escolha o modo da coluna de propósito (Drizzle `bigint({ mode: 'number' })` só quando os valores ficarem abaixo de 2^53), e mantenha dinheiro em centavos inteiros ou em `numeric` tratado como string.
- **Horários em UTC.** Armazene timestamps em UTC (`timestamptz` no PostgreSQL; epoch em milissegundos ou strings ISO no SQLite, que não tem tipo de data) e converta nas bordas.
- **Transactions curtas.** Nunca aguarde uma chamada HTTP, uma fila ou um usuário dentro de uma transaction: isso segura uma conexão do pool (e locks) o tempo todo, e um terceiro lento esgota o pool. Faça a chamada antes ou depois, ou use um outbox (`@nestjs/outbox`).
- **Um único cliente Prisma.** No Prisma, crie um provider `PrismaService extends PrismaClient`, exportado por um único module, e não um `new PrismaClient()` por service: cada cliente tem seu próprio connection pool.
- **Drivers assíncronos cedem entre statements**: duas requisições podem se intercalar entre uma leitura e uma escrita. Com drivers síncronos (`better-sqlite3`) isso não acontece, o que esconde em testes corridas que apareceriam no PostgreSQL.

Receitas, todas executadas nos pacotes publicados: schemas e relations, migrations na inicialização ou como etapa de release, um repository com queries escopadas por dono, paginação por cursor e violações de unique mapeadas para 409, transactions, testes: [references/data.md](references/data.md).
