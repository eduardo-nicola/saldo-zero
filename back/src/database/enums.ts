/**
 * Enums do schema, declarados uma vez: a migration cria o tipo PG com estes
 * valores (`docs/arquitetura/back/banco.md`). Valores em inglês por
 * `docs/arquitetura/nomenclatura.md`.
 */

/** Os quatro tipos de lançamento de `docs/regras-de-negocio/tipos-de-lancamento.md`. */
export const TRANSACTION_KINDS = {
  oneOff: "one_off",
  installment: "installment",
  recurrence: "recurrence",
  transfer: "transfer",
} as const;

export type TransactionKind =
  (typeof TRANSACTION_KINDS)[keyof typeof TRANSACTION_KINDS];

/** Os dois estados de `docs/regras-de-negocio/estados-do-lancamento.md`; não há estorno. */
export const TRANSACTION_STATES = {
  paid: "paid",
  unpaid: "unpaid",
} as const;

export type TransactionState =
  (typeof TRANSACTION_STATES)[keyof typeof TRANSACTION_STATES];

/** Sentido do dinheiro para quem lança. Transferência não tem sentido (`banco.md`). */
export const TRANSACTION_DIRECTIONS = {
  expense: "expense",
  income: "income",
} as const;

export type TransactionDirection =
  (typeof TRANSACTION_DIRECTIONS)[keyof typeof TRANSACTION_DIRECTIONS];

/** Período que a régua corta (`docs/regras-de-negocio/metas-e-limites.md`). */
export const RULE_PERIODS = {
  week: "week",
  month: "month",
  year: "year",
} as const;

export type RulePeriod = (typeof RULE_PERIODS)[keyof typeof RULE_PERIODS];
