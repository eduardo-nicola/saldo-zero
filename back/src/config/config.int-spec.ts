import { getDataSourceToken } from "@nestjs/typeorm";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnvService } from "@env/env.service.js";
import { UrlService } from "@url/url.service.js";
import { URL_KEYS } from "@url/url.js";

/**
 * Subir o `AppModule` é o que prova o wiring do `ConfigModule`: a validação
 * roda, o `ObserveModule.forRootAsync` recebe o `EnvService` e os valores
 * saem do schema já interpretados. O `app.module.ts` é importado depois dos
 * `stubEnv` porque é no import que `ConfigModule.forRoot` lê o ambiente.
 *
 * Ler pelo `EnvService` (global, do `AppConfigModule`) é o mesmo caminho que o
 * app usa: provar que ele resolve já cobre o `ConfigService` debaixo dele.
 *
 * O `DataSource` é trocado por um objeto vazio: abrir conexão de verdade aqui
 * seria depender de um Postgres no ar, e o ponto deste teste é o wiring da
 * configuração. Quem bate no banco de verdade é a suíte de integração com o
 * banco, da issue #9.
 */
describe("ConfigModule no AppModule", () => {
  let app: TestingModule | undefined;

  beforeEach(() => {
    vi.stubEnv("APP_PORT", "4321");
    vi.stubEnv("DB_HOST", "db.internal");
    vi.stubEnv("DB_PORT", "6432");
    vi.stubEnv("DB_USERNAME", "app");
    vi.stubEnv("DB_PASSWORD", "senha-do-app");
    vi.stubEnv("DB_NAME", "db");
    vi.stubEnv("OBSERVE_APP_KEY", "");
    vi.stubEnv("OBSERVE_APP_SECRET", "");
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    vi.unstubAllEnvs();
  });

  it("entrega a configuração validada pelo ConfigService", async () => {
    const { AppModule } = await import("@/app.module.js");
    app = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getDataSourceToken())
      .useValue({})
      .compile();
    await app.init();

    const env = app.get(EnvService);
    expect(env.get("APP_PORT")).toBe(4321);
    expect(env.get("DB_HOST")).toBe("db.internal");
    expect(env.get("DB_PORT")).toBe(6432);
    expect(env.get("DB_NAME")).toBe("db");
    expect(env.get("OBSERVE_APP_KEY")).toBeUndefined();

    // `APP_MODE` não está stubado, então é `dev`: prova que o `UrlService` é
    // global e que ele resolve a URL pelo modo que o ambiente definiu.
    expect(app.get(UrlService).getOrThrow(URL_KEYS.front)).toBe(
      "http://localhost:5173",
    );
  });
});
