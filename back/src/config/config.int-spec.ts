import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from './env.js';

/**
 * Subir o `AppModule` é o que prova o wiring do `ConfigModule`: a validação
 * roda, o `ObserveModule.forRootAsync` recebe o `ConfigService` e os valores
 * saem do schema já interpretados. O `app.module.ts` é importado depois dos
 * `stubEnv` porque é no import que `ConfigModule.forRoot` lê o ambiente.
 */
describe('ConfigModule no AppModule', () => {
  let app: TestingModule | undefined;

  beforeEach(() => {
    vi.stubEnv('APP_PORT', '4321');
    vi.stubEnv('OBSERVE_APP_KEY', '');
    vi.stubEnv('OBSERVE_APP_SECRET', '');
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    vi.unstubAllEnvs();
  });

  it('entrega a configuração validada pelo ConfigService', async () => {
    const { AppModule } = await import('../app.module.js');
    app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await app.init();

    const config = app.get(ConfigService<Env, true>);
    expect(config.get('APP_PORT', { infer: true })).toBe(4321);
    expect(config.get('OBSERVE_APP_KEY', { infer: true })).toBeUndefined();
  });
});
