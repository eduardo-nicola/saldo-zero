import { DefaultNamingStrategy } from "typeorm";

/** `createdAt` → `created_at`; nomes já em minúsculo passam direto. */
function snakeCase(name: string): string {
  return name.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

/**
 * Coluna vira `snake_case` do nome da propriedade (`docs/arquitetura/
 * nomenclatura.md`): o default do TypeORM deixa `camelCase`. O app declara o
 * nome da tabela na entity, a estratégia cuida do resto.
 */
export class SnakeNamingStrategy extends DefaultNamingStrategy {
  override columnName(
    propertyName: string,
    customName: string,
    embeddedPrefixes: string[],
  ): string {
    return customName || snakeCase(propertyName);
  }
}
