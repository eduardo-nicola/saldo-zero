# ADR 002: contrato back ↔ front

- **Status**: aceito
- **Data**: 2026-12-17
- **Issue**: #3 (épico #1, Fundações)
- **Decisão**: o contrato é o OpenAPI que o `@nestjs/swagger` (12.1.3) gera a partir dos controllers
  do `back/`, com o **mesmo schema Zod que já valida a entrada**. O `front/` não escreve tipo de
  resposta: ele gera com `openapi-typescript` (7.13.0) a partir do documento serializado em
  `contracts/openapi.json`, na raiz do repo.

## Contexto

`front/AGENTS.md` já tinha a regra — "tipos do backend não se duplicam à mão se houver contrato
gerado" — mas não havia contrato: o `back/` expõe hoje uma rota sem schema (`AppController`), e o
front consumiria a API inventando tipos. A pergunta travava #7 (modelar: as entidades viram shape
público), #13 e #14 (envelope de erro e validação em todo endpoint) e #35 (cliente de API tipado).
Estava em "Indeciso ainda" no `AGENTS.md` da raiz.

A escolha não é entre duas bibliotecas, é entre **uma fonte de verdade e duas**. O `back/` já
valida com `StandardSchemaValidationPipe` e um Zod schema (`back/AGENTS.md` proíbe `class-validator`
e DTO com decorator). Se o contrato for escrito em outro lugar, os dois descrevem a mesma mensagem
de formas que podem divergir.

## Critérios

Vêm da issue #3 e dos AGENTS.md:

| Critério | Gerado do Zod | Contrato escrito à mão | Tipos no front | tRPC |
| --- | --- | --- | --- | --- |
| Uma fonte só para validar e descrever | sim: o mesmo schema | não: dois arquivos | não: um por app | sim |
| Compatível com a regra de "sem class-validator" | sim (verificado abaixo) | — | — | — |
| Sobrevive a refactor de rota | sim: nasce do controller | não: mente no primeiro rename | não | sim |
| HTTP legível fora do ecossistema (curl, CI, doc) | sim | sim | não | não |
| Fronteira entre apps respeitada | sim: passa por um artefato de dados | sim | não: código compartilhado é o que a raiz proíbe | não: exige importar router do back |

## Decisão

**Zod é a forma; o OpenAPI é o documento; o tipo do front é gerado.**

Cada endpoint declara o que aceita com um Zod schema no `@Body({ schema })` / `@Param(..., { schema })`
e o que devolve com um schema próprio em `@ApiCreatedResponse({ standardSchema })` /
`@ApiOkResponse({ standardSchema })`. O `SwaggerModule.createDocument()` converte os dois — no Nest
12.1 com Zod 4.2+, sem decorator de propriedade e sem o plugin de CLI do swagger. O documento
serializa em `contracts/openapi.json` (commitado) e o `front/` roda `openapi-typescript` contra ele.

O artefato no meio é o que mantém a fronteira do repo de pé: `AGENTS.md` diz que um app não importa
código do outro e que o workspace compartilha instalador e lockfile, não a fronteira. Um JSON de
contrato na raiz é dado sobre a API, não código de `back/`; o tipo gerado mora em `front/` e é
arquivo do front. O caminho é `contracts/` e não `contratos/` porque ele é lido por script dos dois
apps — identificador, portanto inglês (issue #6).

Rejeitados: **contrato escrito à mão** (`openapi.yaml` ou tipos no front) — é a segunda fonte de
verdade, e sem CI (#10) nada prova quando ela diverge do código; **compartilhar tipos por um pacote
de workspace** — atravessa exatamente a linha que a raiz risca; **tRPC** — prenderia o front ao
framework do back e deixaria o app sem contrato HTTP; **`@openapi-generator`** — toolchain Java para
regerar o que o `openapi-typescript` faz com o que o Nest já sabe, e o SDK gerado é mais um arquivo
para defender do que uma linha para escrever.

## Consequências

O que passa a valer em código, a partir daqui:

1. **Nada de metadata de swagger no model.** `@ApiProperty`, DTO decorado, class-validator e o plugin
   de CLI do swagger ficam fora: quem precisa descrever um shape escreve um Zod schema.
2. **Response entra no documento, sempre.** Sem `@ApiCreatedResponse({ standardSchema })` o caminho
   sai do contrato com o verbo e sem corpo, e o tipo gerado no front vem `unknown` — o build não
   reclama, a tela é que quebra.
3. **Schema de entrada não é schema de saída.** `createTransactionSchema` (o que se aceita) e
   `transactionSchema` (o que se devolve, com `id` e estado) são objetos diferentes; reaproveitar o de
   entrada mente sobre o que é obrigatório.
4. **`operationId` é nomeado.** O default do Nest é `LancamentosController_criar` (medido abaixo) e
   ele vira a chave do client gerado; cada rota declara `@ApiOperation({ operationId: 'createTransaction' })`
   com o nome da operação, não o nome da classe.
5. **Identificador do contrato é inglês, do glossário.** A issue #6 fechou em 2026-12-17: tudo que é
   código é inglês, e chave de JSON é código. `transaction`, `account`, `card`, `date`,
   `amountCents`, `paid`/`unpaid` — tabela em
   [`docs/arquitetura/nomenclatura.md`](../arquitetura/nomenclatura.md#glossário-do-domínio). O
   português fica no que a tela apresenta (`message`, rótulo, texto de doc). Nome de contrato é
   superfície pública: renomear é mudança quebrante e versionada.
6. **Dinheiro no contrato é `integer` de centavos.** O `bigint` do Postgres chega como `string` no
   driver (ADR 001, regra 4) e o `back/` converte antes de responder: o JSON nunca expõe centavo em
   string nem valor fracionário. O `front/` só formata para exibir.
7. **Data no contrato é string ISO-8601** (`format: date`, medido), nunca número nem fuso do servidor.
   Recorte de mês é decisão do `back/` (`docs/regras-de-negocio/recorte-de-mes.md`): a tela pede o
   recorte, não filtra o que recebeu.
8. **Envelope de erro é um só** (abaixo) e vale para o 400 do pipe de validação também. Sem ele, a
   mesma rota devolve hoje o formato do Nest num corpo inválido e o do domínio no outro (medido).
   O `front/` nunca ramifica por `message`.
9. **Um shape, com ou sem `fields`.** Resposta de erro sem `fields` é falha que não tem campo para
   apontar; 400 com `fields` é entrada inválida. Não existe erro de domínio com `fields` e nem
   validação sem eles.
10. **O documento é público em dev e fechado em produção.** `SwaggerModule.setup('docs', ...)` só é
    chamado com `APP_MODE` igual a `dev`: em produção o contrato é o arquivo do repo, não uma
    rota aberta.

## Envelope de erro

Forma fixa de toda resposta 4xx/5xx. A tabela de status por tipo de erro, que é o aceite da issue
#13, se escreve sobre esta forma:

```json
{
  "code": "duplicate_category_name",
  "message": "Já existe uma categoria com esse nome neste nível.",
  "fields": [{ "field": "name", "reason": "repetido no mesmo pai" }]
}
```

- `code`: string estável, `snake_case` e em inglês (regra 5); é o que o `front/` lê para decidir o que
  fazer. O texto que a pessoa lê nunca é condição de código.
- `message`: frase pt-br para a tela. Presente sempre.
- `fields`: ausente fora de 400; um item por campo inválido, com o caminho do campo como aparece no
  contrato (regra 5).

## Evidência medida

Executado em 2026-12-17, em `back/`, com Bun 1.4.5, Nest 12, `@nestjs/platform-node`, Zod 4.6.7 e
`openapi-typescript` 7.13.0. App descartável fora de `src/`, com `@Body({ schema })`,
`@Param('id', { schema })`, `@ApiCreatedResponse`/`@ApiOkResponse` e `@ApiParam`:

- O `requestBody` saiu do Zod **sem nenhum decorator de schema**: `descricao` →
  `{"type":"string","minLength":1,"maxLength":120}`; `valorCentavos` →
  `{"type":"integer","minimum":0,"exclusiveMinimum":true,"maximum":9007199254740991}`; `vencimento`
  (`z.iso.date()`) → `{"type":"string","format":"date"}`; `categoriaId` opcional ficou fora de
  `required`.
- As chaves desse spike estavam em português porque o spike foi escrito antes da resposta da issue #6,
  dada no mesmo dia: o que ele mede é a conversão Zod → JSON Schema, não o nome. No contrato, os
  mesmos campos são `description`, `amountCents`, `date` e `categoryId` (glossário de
  `docs/arquitetura/nomenclatura.md`).
- As respostas documentadas saíram do mesmo Zod, com `required` e `additionalProperties: false`
  próprios; o `@Param` virou `parameter` com `format: uuid`.
- Documento emitido como OpenAPI `3.0.0`.
- `operationId` sem `@ApiOperation`: `LancamentosController_criar` — a regra 4 é reação a isto.
- Body inválido respondeu **400 no formato do Nest**:
  `{"statusCode":400,"error":"Bad Request","message":["descricao: Too small: ...","valorCentavos:
  Invalid input: expected int, received number","vencimento: Invalid ISO date"]}`. O envelope acima
  ainda não existe em código: quem o implementa é #13, e cada string prefixada pelo campo vira um
  item de `fields`.
- `openapi-typescript` gerou `paths`/`operations` do documento em ~45 ms, com `post` apontando para
  `operations["LancamentosController_criar"]`: a cadeia Zod → documento → tipo ponta a ponta funciona,
  e o nome da operação é o que a tela vai chamar.
- Corpo aceito com chave desconhecida: `z.object()` descarta o que não está no schema, então o
  contrato **não** promete recusar campo que ele não declara. Se um endpoint tiver de recusar, é
  `z.strictObject()` declarado de propósito.
- `@nestjs/swagger` 12.1.3 está em `back/package.json` (`@microsoft/tsdoc`, `@nestjs/mapped-types`,
  `swagger-ui-dist`, `es-toolkit` e `js-yaml` vêm com ele). `class-validator` e `class-transformer`
  são peers opcionais e **não** foram instalados.
- Bootstrap commitado nesta mesma issue: `back/src/openapi.ts` é a config do documento, `main.ts` monta
  `/docs` fora de produção, e `bun run b:contract` serializa `contracts/openapi.json`. Medido na
  exportação: o grafo real sobe com o `DataSource` trocado por objeto vazio — nenhuma conexão de banco
  — e o documento saiu com a única rota do app, `GET /`, `operationId` `healthCheck` e o 200
  `text/plain` declarados. `openapi-typescript` gerou o tipo desse arquivo em ~37 ms, com
  `paths["/"].get` apontando para `operations["healthCheck"]`. O `.env` de `back/` continua
  necessário: o `ConfigModule` valida o schema no boot, e é o `EnvService` quem decide se `/docs`
  existe. Montado no mesmo grafo, `SwaggerModule.setup` respondeu `/docs` 200 `text/html` e
  `/docs-json` 200 com `paths: ["/"]`.

## O que este ADR não decide

- **Como o `front/` chama o client** (estado, camada de API, roteamento, script `f:types`): #5 e #35.
  O arquivo gerado é `front/src/api/contract.ts` e o comando está em
  [`docs/arquitetura/contrato.md`](../arquitetura/contrato.md).
- **O check de contrato na pipeline** (regerar e falhar se `contracts/openapi.json` divergir): #10.
- **Qual status cada erro de domínio leva e a classe que o representa**: #13, que este ADR destrava
  ao fixar a forma. A regra de exceção é de `back/AGENTS.md`: service não conhece `HttpStatus`.
- **Formato do `id`, nomes de coluna e o que cada entidade expõe**: #7, sobre o glossário de
  `docs/arquitetura/nomenclatura.md`. A issue #6 foi respondida em 2026-12-17, antes deste ADR entrar
  em código, e a regra 5 é o efeito dela aqui.
