import { describe, expect, it } from 'vitest';
import { APP_MODES, EnvSchema } from './env.js';

/** `DATABASE_URL` é obrigatória (`ADR 001`), então todo parse que deve passar precisa dela. */
const COM_BANCO = {
  DATABASE_URL: 'postgres://postgres@localhost:5432/saldozero',
};

describe('EnvSchema', () => {
  it('usa os padrões quando nenhuma variável existe', () => {
    const env = EnvSchema.parse(COM_BANCO);

    expect(env.APP_PORT).toBe(3000);
    expect(env.APP_MODE).toBe('dev');
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it('converte APP_PORT de string para número', () => {
    expect(EnvSchema.parse({ ...COM_BANCO, APP_PORT: '5555' }).APP_PORT).toBe(
      5555,
    );
  });

  it.each(['', '0', '65536', 'abc', '1.5'])('rejeita APP_PORT %j', (port) => {
    expect(EnvSchema.safeParse({ ...COM_BANCO, APP_PORT: port }).success).toBe(
      false,
    );
  });

  it.each(Object.values(APP_MODES))('aceita APP_MODE %j', (mode) => {
    expect(EnvSchema.parse({ ...COM_BANCO, APP_MODE: mode }).APP_MODE).toBe(
      mode,
    );
  });

  it.each(['DEV', 'homolog', 'producao'])(
    'rejeita APP_MODE %j fora dos modos',
    (mode) => {
      expect(
        EnvSchema.safeParse({ ...COM_BANCO, APP_MODE: mode }).success,
      ).toBe(false);
    },
  );

  it('trata variável vazia como ausente', () => {
    const env = EnvSchema.parse({
      ...COM_BANCO,
      APP_MODE: '',
      OBSERVE_APP_KEY: '',
    });

    expect(env.APP_MODE).toBe('dev');
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it('não entrega variável fora do schema', () => {
    const env = EnvSchema.parse({
      ...COM_BANCO,
      APP_PORT: 3000,
      QUALQUER_COISA: 'x',
    });

    expect(env).not.toHaveProperty('QUALQUER_COISA');
  });

  it('exige DATABASE_URL: sem banco o app não sobe', () => {
    expect(EnvSchema.safeParse({}).success).toBe(false);
  });

  it.each([
    'postgres://postgres@localhost:5432/saldozero',
    'postgresql://user:senha@db.internal:5432/saldozero',
  ])('aceita DATABASE_URL %j', (url) => {
    expect(EnvSchema.parse({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([
    '',
    'abc',
    'localhost:5432/saldozero',
    'mysql://u@h/db',
    'https://x.dev',
  ])('rejeita DATABASE_URL %j que não é URL do Postgres', (url) => {
    expect(EnvSchema.safeParse({ DATABASE_URL: url }).success).toBe(false);
  });
});
