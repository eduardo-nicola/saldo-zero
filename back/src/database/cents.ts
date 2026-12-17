import type { ValueTransformer } from "typeorm";

/**
 * Dinheiro é inteiro em centavos em coluna `bigint` (regra 4 do
 * `docs/adr/001-escolha-de-banco-e-orm.md`): o driver `pg` devolve `bigint`
 * como `string`, e a conversão para `number` é explícita aqui. Teto de
 * segurança: 2^53-1 centavos.
 */
export const CENTS: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | number | null) =>
    value === null || value === undefined || typeof value === "number"
      ? value
      : Number(value),
};
