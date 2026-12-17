import { describe, expect, it } from "vitest";
import { CENTS } from "./cents.js";

describe("transformer de centavos", () => {
  it("converte o bigint-string que o pg devolve em número", () => {
    expect(CENTS.from?.("1000001")).toBe(1000001);
  });

  it("passa número, null e undefined sem mudar", () => {
    expect(CENTS.from?.(42)).toBe(42);
    expect(CENTS.from?.(null)).toBeNull();
    expect(CENTS.from?.(undefined)).toBeUndefined();
  });

  it("escreve o número como veio (pg aceita number em bigint)", () => {
    expect(CENTS.to?.(42)).toBe(42);
  });
});
