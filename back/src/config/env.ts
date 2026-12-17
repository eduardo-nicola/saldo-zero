import { z } from 'zod';

/**
 * Modos de execução do app, em um só lugar: o schema valida contra este objeto
 * e quem compara usa `APP_MODES.<modo>`, nunca string solta.
 *
 * `dev` é o que só faz sentido local: log da URL no boot. `test` é o modo de
 * suíte. `prod` é o que sobe fora da sua máquina.
 */
export const APP_MODES = {
  dev: 'dev',
  prod: 'prod',
  test: 'test',
} as const;

export type AppMode = (typeof APP_MODES)[keyof typeof APP_MODES];

function blankAsUndefined(value: unknown): unknown {
  return value === '' ? undefined : value;
}

/**
 * Toda variável de ambiente que o app lê é declarada aqui. O `ConfigModule`
 * valida isto no boot: variável malformada derruba a subida, não a primeira
 * requisição que precisa dela.
 *
 * Tabela em `docs/arquitetura/back/env.md`.
 */
/** URL de conexão do Postgres (`ADR 001`). Obrigatória: sem banco o app não sobe. */
const DatabaseUrlSchema = z
  .url('DATABASE_URL deve ser uma URL de conexão')
  .refine(
    (url) => url.startsWith('postgres://') || url.startsWith('postgresql://'),
    'DATABASE_URL deve usar o protocolo postgres://',
  );

export const EnvSchema = z.object({
  APP_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  APP_MODE: z.preprocess(
    blankAsUndefined,
    z.enum(APP_MODES).default(APP_MODES.dev),
  ),
  DATABASE_URL: DatabaseUrlSchema,
  OBSERVE_APP_KEY: z.preprocess(blankAsUndefined, z.string().optional()),
  OBSERVE_APP_SECRET: z.preprocess(blankAsUndefined, z.string().optional()),
});

export type Env = z.infer<typeof EnvSchema>;
