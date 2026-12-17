import { z } from "zod";
import { APP_MODES, type AppMode } from "@env/env.js";

/**
 * Toda URL que o app conhece, declarada aqui e não no ambiente. Regra completa
 * em `docs/arquitetura/back/urls.md`.
 *
 * Chave nova entra nestes dois lugares no mesmo commit: `URL_KEYS` (que dá o
 * shape de `UrlsSchema`) e a tabela `URLS`.
 */
export const URL_KEYS = {
  /** Origem da SPA, para CORS e `session.trustedOrigins` (ADR 003). */
  front: "front",
  /** Origem pública do back, de que se monta `/auth/oidc/google/callback` (ADR 003). */
  backPublic: "backPublic",
} as const;

export type UrlKey = (typeof URL_KEYS)[keyof typeof URL_KEYS];

/**
 * URL absoluta em `http`/`https` e sem barra final: quem junta caminho já
 * escreve `/auth/...`. O `z.url()` sozinho aceitaria `localhost:5173` como
 * esquema `localhost:`, daí o teste do prefixo.
 */
export const UrlSchema = z
  .url()
  .refine((url) => /^https?:\/\//.test(url), {
    message: "URL usa http ou https",
  })
  .refine((url) => !url.endsWith("/"), { message: "URL não termina em barra" });

const UrlByModeSchema = z.partialRecord(z.enum(APP_MODES), UrlSchema);

/** Shape derivado de `URL_KEYS`: chave nova já entra validada, sem segunda lista. */
export const UrlsSchema = z.object(
  Object.fromEntries(
    Object.values(URL_KEYS).map((key) => [key, UrlByModeSchema]),
  ) as Record<UrlKey, typeof UrlByModeSchema>,
);

/** Um valor por `APP_MODE`. Modo ausente = a URL não existe naquele modo. */
type UrlsTable = Record<UrlKey, Partial<Record<AppMode, string>>>;

/**
 * `prod` fica ausente de propósito nas duas chaves: o domínio do deploy fecha
 * nas issues #10 e #16, e até lá subir em `prod` cai com o nome da chave na
 * mensagem do `getOrThrow` — não com uma URL inventada no ar.
 */
export const URLS = {
  [URL_KEYS.front]: {
    [APP_MODES.dev]: "http://localhost:5173",
    [APP_MODES.test]: "http://localhost:5173",
  },
  [URL_KEYS.backPublic]: {
    [APP_MODES.dev]: "http://localhost:3000",
    [APP_MODES.test]: "http://localhost:3000",
  },
} satisfies UrlsTable;
