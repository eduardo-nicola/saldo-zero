import { DataSource } from "typeorm";
import { describe, expect, it } from "vitest";
import { APP_MODES, type Env } from "@env/env.js";
import {
  ENTITIES,
  MIGRATIONS,
  createDataSource,
  createDatabaseOptions,
} from "./data-source.js";

const DB = {
  host: "localhost",
  port: 5432,
  username: "postgres",
  password: "postgres",
  database: "saldozero",
};

const ENV: Env = {
  APP_PORT: 3000,
  APP_MODE: APP_MODES.test,
  DB_HOST: DB.host,
  DB_PORT: DB.port,
  DB_USERNAME: DB.username,
  DB_PASSWORD: DB.password,
  DB_NAME: DB.database,
};

describe("DataSource do esqueleto", () => {
  it("traz as sete tabelas e a migração do esqueleto", () => {
    expect(ENTITIES).toHaveLength(7);
    expect(MIGRATIONS).toHaveLength(1);
  });

  it("carrega a conexão campo a campo do ADR 001", () => {
    const options = createDatabaseOptions(DB);
    expect(options.host).toBe("localhost");
    expect(options.port).toBe(5432);
    expect(options.username).toBe("postgres");
    expect(options.database).toBe("saldozero");
  });

  it("não sincroniza e não tenta de novo (regras 1 e 8 do ADR 001)", () => {
    const options = createDatabaseOptions(DB);
    expect(options.synchronize).toBe(false);
    expect(options.retryAttempts).toBe(1);
  });
});

describe("createDataSource", () => {
  it("monta o DataSource do Env sem abrir conexão", () => {
    const dataSource = createDataSource(ENV);
    expect(dataSource).toBeInstanceOf(DataSource);
    expect(dataSource.options.host).toBe("localhost");
    expect(dataSource.options.database).toBe("saldozero");
    expect(dataSource.isInitialized).toBe(false);
  });
});
