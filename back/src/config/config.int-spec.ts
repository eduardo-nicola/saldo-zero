import { ConfigService } from '@nestjs/config';
import { getDataSourceToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from './env.js';

/**
 * Subir o `AppModule` é o que prova o wiring do `ConfigModule`: a validação
 * roda, o `ObserveModule.forRootAsync` recebe o `ConfigService` e os valores
 * saem do schema já interpretados. O `app.module.ts` é importado depois dos
 * `stubEnv` porque é no import que `ConfigModule.forRoot` lê o ambiente.
 *
 * O `DataSource` é trocado por um objeto vazio: abrir conexão de verdade aqui
 * seria depender de um Postgres no ar, e o ponto deste teste é o wiring da
 * configuração. Quem bate no banco de verdade é a suíte de integração com o
 * banco, da issue #9.
 */
describe('ConfigModule no AppModule', () => {
  let app: TestingModule | undefined;

  beforeEach(() => {
    vi.stubEnv('APP_PORT', '4321');
    vi.stubEnv(
      'DATABASE_URL',
      'postgres://postgres:postgres@localhost:5432/db',
    );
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
    app = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getDataSourceToken())
      .useValue({})
      .compile();
    await app.init();

    const config = app.get(ConfigService<Env, true>);
    expect(config.get('APP_PORT', { infer: true })).toBe(4321);
    expect(config.get('DATABASE_URL', { infer: true })).toBe(
      'postgres://postgres:postgres@localhost:5432/db',
    );
    expect(config.get('OBSERVE_APP_KEY', { infer: true })).toBeUndefined();
  });
});
