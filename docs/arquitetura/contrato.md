# Contrato back ↔ front

Decisão e envelope de erro: [`docs/adr/002-contrato-back-front.md`](../adr/002-contrato-back-front.md).
Aqui só o pipeline: onde o contrato nasce, como se regera e o que cada app faz com ele.

## Onde nasce

Nos controllers do `back/`. Não existe arquivo de contrato escrito à mão, schema de Swagger em YAML,
nem DTO decorado: a forma de cada mensagem é o Zod schema que já valida a entrada, e o
`@nestjs/swagger` converte (Zod 4.2+ converte sozinho — verificado no ADR).

| Peça | Onde |
| --- | --- |
| Configuração do documento (`title`, `version`) | `back/src/openapi.ts` |
| UI do contrato em dev (`/docs`, `/docs-json`) | `back/src/main.ts`, só com `APP_MODE` diferente de `prod` |
| Exportação para arquivo | `back/scripts/export-contract.ts` |
| O contrato, serializado | `contracts/openapi.json` (raiz, commitado) |

## Como regerar

```bash
bun run b:contract        # raiz · back/: bun run contract
```

Escreve `contracts/openapi.json` e imprime quantas rotas saíram. Rode depois de mexer em qualquer
controller, no mesmo commit — contrato desatualizado é contrato mentindo.

Duas coisas que a exportação **não** precisa: Postgres no ar (o `DataSource` é trocado por um objeto
vazio, como no teste de wiring `back/src/config/config.int-spec.ts`) e build. Ela **precisa** do
`.env` de `back/`: subir o grafo do Nest valida o `EnvSchema`, e `DB_USERNAME`, `DB_PASSWORD` e
`DB_NAME` não têm default.

## Como o front consome

O tipo do payload vem do contrato, nunca da mão de quem escreve a tela:

```bash
bun run f:types          # raiz · front/: bun run types
```

Que é `openapi-typescript` 7.13.0 contra `contracts/openapi.json`, gravando
`front/src/api/contract.ts`. O script nasceu com a stack do front (issue #5,
[`docs/adr/004-stack-do-front.md`](../adr/004-stack-do-front.md)); a camada que chama a API com ele
ainda não existe e é a #35. O arquivo gerado é commitado — é código do front, gerado a partir de dado
compartilhado, não import de `back/` — e está fora do lint e do formato, porque regerar tem de dar o
mesmo bytes.

Regra dura, que já está em `front/AGENTS.md`: declarar `interface Transaction { ... }` à mão é a
infração. Se o tipo gerado não tem o campo, falta schema no `back/`, não falta tipo no `front/`.

## O que o CI tem de garantir (issue #10)

Regerar o contrato na pipeline e falhar se ele divergir do commit:

```bash
bun run b:contract && git diff --exit-code contracts/openapi.json
```

Isso pega os dois modos de o contrato apodrecer: rota nova sem `@ApiOkResponse({ standardSchema })`
(o verbo entra sem corpo e o front recebe `unknown` mudo) e schema de entrada que mudou sem o
documento ter sido regerado.

## Envelope de erro

Uma forma para todo 4xx/5xx: `code` (`snake_case`, estável), `message` (frase pt-br) e `fields`
(só em 400). A tabela de status por tipo de erro é o aceite da issue #13, que implementa o filter.
