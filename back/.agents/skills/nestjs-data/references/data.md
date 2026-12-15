# Receitas de dados

Todos os snippets aqui foram executados no Nest 12.5.1, com `@nestjs/drizzle` 0.0.2, `drizzle-orm` e `drizzle-kit` 1.0.0-rc e `@libsql/client` 0.18, e com `@nestjs/typeorm` 12.0.3, `typeorm` 1.1.3 e `better-sqlite3` 12 (o TypeORM 1.1 exige `better-sqlite3@^12`). Documentação: https://docs.nestjs.com/data/drizzle.md, https://docs.nestjs.com/data/typeorm.md

Conteúdo: Drizzle (schema, relations, registro com migrations, um repository com paginação e 409s, transactions, migrations), TypeORM (entities, o mesmo repository, transactions, migrations) e regras para ambos.

## Drizzle

```bash
npm i @nestjs/drizzle drizzle-orm@rc @libsql/client
npm i -D drizzle-kit@rc
```

O Drizzle v1 é publicado na tag `rc`; sua documentação e estas receitas são para a v1. Outros drivers funcionam da mesma forma: instale o driver e importe `drizzle` do entry point dele (`drizzle-orm/node-postgres` com `connection: process.env.DATABASE_URL`, `drizzle-orm/better-sqlite3`, `drizzle-orm/pglite`, ...).

### Schema e relations

```typescript
// src/db/schema.ts
import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer().primaryKey({ autoIncrement: true }),
  email: text().notNull().unique(), // the database enforces it: see 409s below
});

export const notes = sqliteTable(
  'notes',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
  },
  (t) => [index('notes_user_id_idx').on(t.userId, t.id)], // serves "this user's notes, by id"
);

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;
```

```typescript
// src/db/relations.ts: only for relational queries (db.query...); foreign keys come from references()
import { defineRelations } from 'drizzle-orm';
import * as schema from './schema.js';

export const relations = defineRelations(schema, (r) => ({
  users: { notes: r.many.notes() },
  notes: { user: r.one.users({ from: r.notes.userId, to: r.users.id }) },
}));

// src/db/database.ts: the injected type depends on the relations, so name it once
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { relations } from './relations.js';
export type Database = LibSQLDatabase<typeof relations>;
```

`import type` é o correto para `Database`: é um tipo, injetado pelo token `@InjectDrizzle()` e não por classe.

### Registro, com migrations na inicialização

```typescript
// app.module.ts
import { DrizzleModule } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { relations } from './db/relations.js';

DrizzleModule.forRootAsync({
  useFactory: async () => {
    const db = drizzle({ connection: { url: `file:${process.env.DATABASE_FILE ?? 'data/app.db'}` }, relations });
    await db.run(sql`PRAGMA foreign_keys = ON`); // SQLite enforces foreign keys and cascades only with this
    await migrate(db, { migrationsFolder: './drizzle' });
    return { db };
  },
}),
```

O Nest não cria nada que injete o banco de dados até a factory resolver, então o schema está atualizado antes da primeira requisição. Com várias instâncias subindo ao mesmo tempo, rode `npx drizzle-kit migrate` como etapa de release. A pasta pai de um banco em arquivo precisa existir (`data/` aqui).

```typescript
// drizzle.config.ts (project root)
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'turso', // libSQL; 'sqlite' for better-sqlite3, 'postgresql' for Postgres
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: `file:${process.env.DATABASE_FILE ?? 'data/app.db'}` },
});
```

Depois de cada alteração no schema: `npx drizzle-kit generate --name=<what changed>`, e faça commit do `drizzle/<timestamp>_<name>/migration.sql` gerado. Leia o SQL antes de commitar, principalmente em colunas ou tabelas renomeadas.

### Um repository: queries escopadas por dono, paginação por cursor, 409s

```typescript
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { notes, users } from '../db/schema.js';

@Injectable()
export class NotesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async createUser(email: string) {
    try {
      const [user] = await this.db.insert(users).values({ email }).returning();
      return user;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Email already registered');
      throw error;
    }
  }

  /** limit + 1 rows: the extra one says there's a next page; its cursor is the last id returned. */
  async page(userId: number, limit: number, after?: number) {
    const rows = await this.db
      .select()
      .from(notes)
      .where(and(eq(notes.userId, userId), after ? gt(notes.id, after) : undefined))
      .orderBy(asc(notes.id))
      .limit(limit + 1);
    const items = rows.slice(0, limit);
    return { items, nextCursor: rows.length > limit ? items[items.length - 1].id : null };
  }

  async update(userId: number, id: number, changes: { title?: string }) {
    const [note] = await this.db
      .update(notes)
      .set(changes)
      .where(and(eq(notes.id, id), eq(notes.userId, userId))) // someone else's note is simply not found
      .returning();
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  userWithNotes(id: number) {
    return this.db.query.users.findFirst({ where: { id }, with: { notes: true } }); // one query, nested result
  }
}

/** Drizzle wraps the driver's error: walk the causes. */
export function isUniqueViolation(error: unknown): boolean {
  for (let e = error as { code?: string; rawCode?: number; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE' || e.rawCode === 2067 || e.code === '23505') return true;
  }
  return false;
}
```

- Verificado: uma inserção duplicada aparece como `DrizzleQueryError` → `LibsqlError` (`code: 'SQLITE_CONSTRAINT'`, `rawCode: 2067`) → `SqliteError` (`code: 'SQLITE_CONSTRAINT_UNIQUE'`). O `code` de nível superior é genérico, então caminhe a cadeia. O código do PostgreSQL é `23505`.
- Insira e capture a violação. "Busque antes, depois insira" deixa duas requisições concorrentes passarem na busca.

### Transactions

```typescript
await this.db.transaction(async (tx) => {
  await tx.update(notes).set({ userId: toUser }).where(eq(notes.userId, fromUser));
  await tx.delete(users).where(eq(users.id, fromUser));
}); // a throw (or tx.rollback()) rolls back; otherwise it commits and resolves with the callback's value
```

Use `tx` por dentro, não `this.db` nem um repository que guarde `this.db`: com um pool, eles rodam em outra conexão, fora da transaction. Para abranger vários providers, propague a transaction com `AsyncLocalStorage` (`nestjs-cls` tem um plugin transacional para Drizzle; documentação: `/recipes/async-local-storage`).

### Testes

Substitua o banco de dados: `.overrideProvider(getDrizzleToken()).useValue(testDb)`, onde `testDb` aponta para um arquivo novo (ou PGlite para PostgreSQL) com as migrations aplicadas.

## TypeORM

```bash
npm i @nestjs/typeorm typeorm better-sqlite3@12
```

```typescript
// app.module.ts
TypeOrmModule.forRoot({
  type: 'better-sqlite3',
  database: process.env.DATABASE_FILE ?? 'data/app.db',
  autoLoadEntities: true, // entities from every forFeature()
  synchronize: false, // true only for a throwaway dev database: it can drop columns and data
  migrations: ['dist/migrations/*.js'],
  migrationsRun: true, // apply pending migrations at startup (one instance at a time)
}),
```

```typescript
@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @OneToMany(() => Note, (note) => note.user) notes: Note[];
}

@Entity()
@Index(['userId', 'id'])
export class Note {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column() userId: number; // the foreign key as a plain column: filter and write it without loading the user
  @ManyToOne(() => User, (user) => user.notes, { onDelete: 'CASCADE' }) user: User;
  @CreateDateColumn() createdAt: Date;
}

// notes.module.ts: TypeOrmModule.forFeature([Note, User]); then in the service:
constructor(
  @InjectRepository(Note) private readonly notes: Repository<Note>,
  @InjectDataSource() private readonly dataSource: DataSource,
) {}

page(userId: number, limit: number, after = 0) {
  return this.notes.find({ where: { userId, id: MoreThan(after) }, order: { id: 'ASC' }, take: limit + 1 });
}

async update(userId: number, id: number, changes: Partial<Pick<Note, 'title'>>) {
  const result = await this.notes.update({ id, userId }, changes); // one UPDATE ... WHERE
  if (!result.affected) throw new NotFoundException('Note not found');
  return this.notes.findOneByOrFail({ id });
}

async createUser(email: string) {
  try {
    return await this.users.save(this.users.create({ email }));
  } catch (error) {
    // driverError.code: 'SQLITE_CONSTRAINT_UNIQUE' (better-sqlite3), '23505' (PostgreSQL)
    if (error instanceof QueryFailedError && ['SQLITE_CONSTRAINT_UNIQUE', '23505'].includes((error as any).driverError?.code))
      throw new ConflictException('Email already registered');
    throw error;
  }
}

userWithNotes(id: number) {
  return this.users.findOne({ where: { id }, relations: { notes: true } });
}

moveNotes(from: number, to: number) {
  return this.dataSource.transaction(async (manager) => {
    const result = await manager.getRepository(Note).update({ userId: from }, { userId: to }); // manager, not this.notes
    return result.affected;
  });
}
```

- Verificado: carregar uma linha, deletá-la e depois chamar `save()` na entity carregada a insere de novo; `update({ id, userId }, ...)` sobre a linha deletada reporta `affected: 0`.
- As migrations são classes do próprio TypeORM, geradas e executadas pela CLI dele a partir de um arquivo `DataSource` com as mesmas opções; elas não podem usar a injeção de dependência do Nest. Comandos: https://typeorm.io/docs/advanced-topics/migrations/
- Uma chamada de `Repository` é assíncrona mesmo no `better-sqlite3`, então outra requisição pode rodar entre uma leitura e uma escrita.

## Regras para ambos

- Mantenha as queries em um repository ou service, nunca em controllers, e escopa toda query por dono ou tenant no `WHERE`, não depois de carregar.
- Leia a relation na mesma query (`with` / `relations`) ou com uma única query `IN (...)`, e não uma query por linha em um loop (N+1).
- Indexe o que você filtra e ordena em conjunto (`(userId, id)` para "itens de um usuário em ordem de id").
- Use as constraints do banco de dados (unique, foreign keys, `NOT NULL`) como verificação final, e mapeie suas violações para 409/404 em vez de deixá-las virar 500.
- Retorne o que a API promete, não a linha: descarte hashes de senha e colunas internas no repository, ou mapeie para um tipo de resposta.
- Não use `:memory:` para dados que precisam sobreviver a um restart, e não use `synchronize: true` nem `drizzle-kit push` contra um banco de dados com dados que importam.
