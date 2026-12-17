import { describe, expect, it } from "vitest";
import { APP_MODES, DB_DEFAULTS, EnvSchema, parseEnv } from "./env.js";

/**
 * Usuário, senha e banco são obrigatórios (`ADR 001`): sem eles o app não sobe,
 * e o driver `pg` cairia no `PGUSER`/`PGPASSWORD` do processo. Todo parse que
 * deve passar precisa dos três.
 */
const COM_BANCO = {
  DB_USERNAME: "postgres",
  DB_PASSWORD: "postgres",
  DB_NAME: "saldozero",
};

describe("EnvSchema", () => {
  it("usa os padrões quando nenhuma variável existe", () => {
    const env = EnvSchema.parse(COM_BANCO);

    expect(env.APP_PORT).toBe(3000);
    expect(env.APP_MODE).toBe("dev");
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it("converte APP_PORT de string para número", () => {
    expect(EnvSchema.parse({ ...COM_BANCO, APP_PORT: "5555" }).APP_PORT).toBe(
      5555,
    );
  });

  it.each(["", "0", "65536", "abc", "1.5"])("rejeita APP_PORT %j", (port) => {
    expect(EnvSchema.safeParse({ ...COM_BANCO, APP_PORT: port }).success).toBe(
      false,
    );
  });

  it.each(Object.values(APP_MODES))("aceita APP_MODE %j", (mode) => {
    expect(EnvSchema.parse({ ...COM_BANCO, APP_MODE: mode }).APP_MODE).toBe(
      mode,
    );
  });

  it.each(["DEV", "homolog", "producao"])(
    "rejeita APP_MODE %j fora dos modos",
    (mode) => {
      expect(
        EnvSchema.safeParse({ ...COM_BANCO, APP_MODE: mode }).success,
      ).toBe(false);
    },
  );

  it("trata variável vazia como ausente", () => {
    const env = EnvSchema.parse({
      ...COM_BANCO,
      APP_MODE: "",
      DB_HOST: "",
      DB_PORT: "",
      OBSERVE_APP_KEY: "",
    });

    expect(env.APP_MODE).toBe("dev");
    expect(env.DB_HOST).toBe(DB_DEFAULTS.host);
    expect(env.DB_PORT).toBe(DB_DEFAULTS.port);
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it("não entrega variável fora do schema", () => {
    const env = EnvSchema.parse({
      ...COM_BANCO,
      APP_PORT: 3000,
      QUALQUER_COISA: "x",
    });

    expect(env).not.toHaveProperty("QUALQUER_COISA");
  });

  it("usa os padrões de host e porta do banco", () => {
    const env = EnvSchema.parse(COM_BANCO);

    expect(env.DB_HOST).toBe(DB_DEFAULTS.host);
    expect(env.DB_PORT).toBe(DB_DEFAULTS.port);
  });

  it("converte DB_PORT de string para número", () => {
    expect(EnvSchema.parse({ ...COM_BANCO, DB_PORT: "6432" }).DB_PORT).toBe(
      6432,
    );
  });

  it.each(["0", "65536", "abc", "1.5"])("rejeita DB_PORT %j", (port) => {
    expect(EnvSchema.safeParse({ ...COM_BANCO, DB_PORT: port }).success).toBe(
      false,
    );
  });

  it.each(["DB_USERNAME", "DB_PASSWORD", "DB_NAME"])(
    "exige %s: sem banco o app não sobe",
    (name) => {
      const env: Record<string, string> = { ...COM_BANCO };
      delete env[name];

      expect(EnvSchema.safeParse(env).success).toBe(false);
    },
  );

  it.each(["DB_USERNAME", "DB_PASSWORD", "DB_NAME"])(
    "rejeita %s vazia",
    (name) => {
      expect(EnvSchema.safeParse({ ...COM_BANCO, [name]: "" }).success).toBe(
        false,
      );
    },
  );

  it("parseEnv entrega o mesmo parse do boot para a CLI de migração", () => {
    const env = parseEnv({ ...COM_BANCO, APP_PORT: "5555" });

    expect(env.APP_PORT).toBe(5555);
    expect(env.DB_HOST).toBe(DB_DEFAULTS.host);
    expect(env.DB_NAME).toBe("saldozero");
  });

  it("parseEnv derruba sem banco, como o boot", () => {
    expect(() => parseEnv({ APP_PORT: "3000" })).toThrow();
  });
});
