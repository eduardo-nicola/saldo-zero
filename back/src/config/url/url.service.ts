import { Injectable } from "@nestjs/common";
import { EnvService } from "@env/env.service.js";
import type { AppMode } from "@env/env.js";
import { URLS, UrlsSchema, type UrlKey } from "./url.js";

/**
 * Camada fina sobre a tabela de `url.ts`: entrega a URL do modo em que o app
 * está rodando, resolvida uma vez no construtor a partir de `APP_MODE`.
 *
 * O modo vem do ambiente, o valor não (regra em
 * `docs/arquitetura/back/urls.md`). Service injeta `UrlService`, nunca a tabela.
 */
@Injectable()
export class UrlService {
  private readonly mode: AppMode;
  private readonly urls: Record<UrlKey, Partial<Record<AppMode, string>>>;

  constructor(env: EnvService) {
    this.mode = env.getOrThrow("APP_MODE");
    this.urls = UrlsSchema.parse(URLS);
  }

  /** URL da chave no modo atual, ou `undefined` quando o modo não tem valor. */
  get(key: UrlKey): string | undefined {
    return this.urls[key][this.mode];
  }

  /** Igual ao `get`, mas derruba o boot quando o modo não tem a URL. */
  getOrThrow(key: UrlKey): string {
    const url = this.get(key);
    if (url === undefined) {
      throw new Error(
        `URL "${key}" não definida para APP_MODE="${this.mode}" em src/config/url/url.ts`,
      );
    }
    return url;
  }
}
