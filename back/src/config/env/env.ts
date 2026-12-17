import { z } from "zod";

/**
 * Modos de execução do app, em um só lugar: o schema valida contra este objeto
 * e quem compara usa `APP_MODES.<modo>`, nunca string solta.
 *
 * `dev` é o que só faz sentido local: log da URL no boot. `test` é o modo de
 * suíte. `prod` é o que sobe fora da sua máquina.
 */
export const APP_MODES = {
  dev: "dev",
  prod: "prod",
  test: "test",
} as const;

export type AppMode = (typeof APP_MODES)[keyof typeof APP_MODES];

function blankAsUndefined(value: unknown): unknown {
  return value === "" ? undefined : value;
}

/**
 * Toda variável de ambiente que o app lê é declarada aqui. O `ConfigModule`
 * valida isto no boot: variável malformada derruba a subida, não a primeira
 * requisição que precisa dela.
 *
 * Tabela em `docs/arquitetura/back/env.md`.
 */
export const DB_DEFAULTS = {
  host: "localhost",
  port: 5432,
} as const;

export const EnvSchema = z.object({
  APP_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  APP_MODE: z.preprocess(
    blankAsUndefined,
    z.enum(APP_MODES).default(APP_MODES.dev),
  ),
  DB_HOST: z.preprocess(
    blankAsUndefined,
    z.string().min(1).default(DB_DEFAULTS.host),
  ),
  DB_PORT: z.preprocess(
    blankAsUndefined,
    z.coerce.number().int().min(1).max(65_535).default(DB_DEFAULTS.port),
  ),
  DB_USERNAME: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),
  OBSERVE_APP_KEY: z.preprocess(blankAsUndefined, z.string().optional()),
  OBSERVE_APP_SECRET: z.preprocess(blankAsUndefined, z.string().optional()),
});

export type Env = z.infer<typeof EnvSchema>;

/**
 * Lê o ambiente fora do grafo do Nest: o `DataSource` da CLI de migração
 * (`src/database/data-source.ts`) não tem DI. O parse é o mesmo schema que o
 * `ConfigModule` valida no boot — aqui, não no arquivo de fora.
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return EnvSchema.parse(source);
}
