import "reflect-metadata";
import { DataSource } from "typeorm";
import { parseEnv, type Env } from "@env/env.js";
import { Account } from "@db/entities/account.entity.js";
import { Card } from "@db/entities/card.entity.js";
import { Category } from "@db/entities/category.entity.js";
import { Goal } from "@db/entities/goal.entity.js";
import { Limit } from "@db/entities/limit.entity.js";
import { Transaction } from "@db/entities/transaction.entity.js";
import { User } from "@db/entities/user.entity.js";
import { Esqueleto1797549010228 } from "@db/migrations/1797549010228-Esqueleto.js";
import { SnakeNamingStrategy } from "@db/naming.js";

/** As sete tabelas do esqueleto (`docs/arquitetura/back/banco.md`). */
export const ENTITIES = [
  User,
  Account,
  Card,
  Category,
  Transaction,
  Limit,
  Goal,
];

export const MIGRATIONS = [Esqueleto1797549010228];

/** Conexão campo a campo do ADR 001 — o shape que `Env` entrega dos `DB_*`. */
export interface DatabaseSettings {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

export function createDatabaseOptions(db: DatabaseSettings) {
  return {
    type: "postgres" as const,
    host: db.host,
    port: db.port,
    username: db.username,
    password: db.password,
    database: db.database,
    synchronize: false as const,
    retryAttempts: 1,
    namingStrategy: new SnakeNamingStrategy(),
    entities: ENTITIES,
    migrations: MIGRATIONS,
  };
}

/**
 * `DataSource` fora do grafo do Nest, para a CLI e para `scripts/migrate.ts`
 * (regra 9 do `docs/adr/001-escolha-de-banco-e-orm.md`: no app, o `DataSource`
 * vem do `TypeOrmModule`).
 */
export function createDataSource(env: Env = parseEnv()): DataSource {
  return new DataSource(
    createDatabaseOptions({
      host: env.DB_HOST,
      port: env.DB_PORT,
      username: env.DB_USERNAME,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
    }),
  );
}
