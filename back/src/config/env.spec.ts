import { describe, expect, it } from 'vitest';
import { APP_MODES, EnvSchema } from './env.js';

describe('EnvSchema', () => {
  it('usa os padrões quando nenhuma variável existe', () => {
    const env = EnvSchema.parse({});

    expect(env.APP_PORT).toBe(3000);
    expect(env.APP_MODE).toBe('dev');
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it('converte APP_PORT de string para número', () => {
    expect(EnvSchema.parse({ APP_PORT: '5555' }).APP_PORT).toBe(5555);
  });

  it.each(['', '0', '65536', 'abc', '1.5'])('rejeita APP_PORT %j', (port) => {
    expect(EnvSchema.safeParse({ APP_PORT: port }).success).toBe(false);
  });

  it.each(Object.values(APP_MODES))('aceita APP_MODE %j', (mode) => {
    expect(EnvSchema.parse({ APP_MODE: mode }).APP_MODE).toBe(mode);
  });

  it.each(['DEV', 'homolog', 'producao'])(
    'rejeita APP_MODE %j fora dos modos',
    (mode) => {
      expect(EnvSchema.safeParse({ APP_MODE: mode }).success).toBe(false);
    },
  );

  it('trata variável vazia como ausente', () => {
    const env = EnvSchema.parse({ APP_MODE: '', OBSERVE_APP_KEY: '' });

    expect(env.APP_MODE).toBe('dev');
    expect(env.OBSERVE_APP_KEY).toBeUndefined();
  });

  it('não entrega variável fora do schema', () => {
    const env = EnvSchema.parse({ APP_PORT: 3000, QUALQUER_COISA: 'x' });

    expect(env).not.toHaveProperty('QUALQUER_COISA');
  });
});
