import { DocumentBuilder } from "@nestjs/swagger";

/**
 * Configuração do contrato OpenAPI. A forma das mensagens não mora aqui: ela vem
 * dos Zod schemas dos controllers. Regra e envelope em `docs/adr/002-contrato-back-front.md`.
 */
export function contractConfig() {
  return new DocumentBuilder()
    .setTitle("Saldo Zero")
    .setDescription(
      "API do app de finanças pessoais. Pipeline do contrato: docs/arquitetura/contrato.md",
    )
    .setVersion("0.0.1")
    .build();
}
