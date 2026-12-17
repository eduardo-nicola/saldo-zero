import { describe, expect, it, vi } from "vitest";
import { APP_MODES, type AppMode } from "@env/env.js";
import { EnvService } from "@env/env.service.js";
import { URLS, URL_KEYS, UrlsSchema, type UrlKey } from "./url.js";
import { UrlService } from "./url.service.js";

function serviceNoModo(mode: AppMode): UrlService {
  const env = { getOrThrow: vi.fn(() => mode) };
  return new UrlService(env as unknown as EnvService);
}

const CHAVES = Object.values(URL_KEYS);

describe("UrlService", () => {
  it.each([APP_MODES.dev, APP_MODES.test])(
    "entrega a URL do modo %j",
    (mode) => {
      const urls = serviceNoModo(mode);

      expect(urls.get(URL_KEYS.front)).toBe("http://localhost:5173");
      expect(urls.get(URL_KEYS.backPublic)).toBe("http://localhost:3000");
    },
  );

  it("não inventa URL de prod: get devolve undefined", () => {
    expect(serviceNoModo(APP_MODES.prod).get(URL_KEYS.front)).toBeUndefined();
  });

  it("getOrThrow derruba o boot nomeando a chave e o modo", () => {
    expect(() =>
      serviceNoModo(APP_MODES.prod).getOrThrow(URL_KEYS.front),
    ).toThrow(/URL "front".*APP_MODE="prod"/);
  });

  it.each(CHAVES)("define a URL %j em dev e em test", (key) => {
    for (const mode of [APP_MODES.dev, APP_MODES.test]) {
      expect(serviceNoModo(mode).getOrThrow(key)).toMatch(/^https?:\/\//);
    }
  });
});

describe("URLS", () => {
  it.each(CHAVES)("recusa tabela sem a chave %j", (key) => {
    const semUma = Object.fromEntries(
      CHAVES.filter((outra) => outra !== key).map((outra) => [
        outra,
        URLS[outra],
      ]),
    );

    expect(UrlsSchema.safeParse(semUma).success).toBe(false);
  });

  it("valida a tabela inteira, sem barra final em nenhuma URL", () => {
    expect(UrlsSchema.safeParse(URLS).success).toBe(true);
  });

  it.each([
    ["http://localhost:5173/", "barra final"],
    ["localhost:5173", "sem esquema"],
    ["", "vazia"],
  ])("rejeita URL %j (%s)", (url) => {
    const quebrada: Record<UrlKey, Partial<Record<AppMode, string>>> = {
      ...URLS,
      [URL_KEYS.front]: { [APP_MODES.dev]: url },
    };

    expect(UrlsSchema.safeParse(quebrada).success).toBe(false);
  });
});
