# Nomenclatura

## Idioma dos identificadores

Decidido na issue #6 em 2026-12-17. Vale para `back/` e `front/`.

**Tudo que é código é inglês**: nome de tabela, coluna, variável, função, classe, propriedade de
entity, chave de JSON no contrato, segmento de rota (`/transactions`, não `/lancamentos`),
`operationId` do OpenAPI e valor de enum. **Tudo que é palavra para quem usa o app e para quem lê o
repositório é português**: `docs/`, mensagem de commit, comentário em código, nome de arquivo de
documentação, texto de tela, `mensagem` de erro e o vocabulário de `docs/regras-de-negocio/`.

O que existe em português fora do código não se traduz na tela: o identificador inglês `amountCents`
apresenta "Valor" e o número `paid` apresenta "pago". A tradução de volta é camada de apresentação.

Duas consoantes do inglês que entram no schema por causa disto: a tabela de lançamentos é
`transactions` e o campo de data do lançamento é `date` — não `dueDate`, porque o domínio tem uma
data só e não existe par vencimento/pagamento (`docs/regras-de-negocio/estados-do-lancamento.md`,
regra 7).

### Caixa

| Onde | Caixa | Exemplo |
| --- | --- | --- |
| Tabela, coluna, `code` de erro | `snake_case` | `transactions.amount_cents`, `duplicate_category_name` |
| Chave de JSON, propriedade TS, variável, função | `camelCase` | `amountCents`, `listByMonth()` |
| Classe, type, enum de TS | `PascalCase` | `TransactionState` |
| Arquivo de código | minúsculo, hífen ou ponto conforme a camada | `transaction.entity.ts`, `month-cut.ts` |

### Glossário do domínio

O vocabulário de `docs/regras-de-negocio/` confirmado na rodada 5, com o identificador de cada um.
Nome novo que não esteja aqui entra adicionando a linha no mesmo commit.

| Nome no domínio | Identificador |
| --- | --- |
| usuário | `user` |
| sessão | `session` |
| provedor de identidade | `provider` (`google` no momento, ADR 003) |
| conta | `account` |
| cartão | `card` |
| limite do cartão | `creditLimit` |
| fatura do cartão | `statement` |
| categoria (pai) | `category` (`parentId`) |
| lançamento | `transaction` |
| despesa · receita | `expense` · `income` |
| parcela | `installment` |
| recorrência | `recurrence` |
| transferência | `transfer` |
| rebatida (reversão) | `reversal` |
| estado do lançamento | `state`: `paid` · `unpaid` |
| sentido do valor (despesa/receita de uma régua ou lançamento) | `direction` |
| compra de origem (grupo das parcelas) | `purchase` (`purchaseId`) |
| ocorrência de recorrência | `occurrence` (`recurrenceId`) |
| período da régua | `period`: `week` · `month` · `year` |
| fechamento e vencimento da fatura | `statementClosingDay` · `statementDueDay` |
| ocultar categoria | `hidden` |
| vencimento / a data do lançamento | `date` |
| valor em centavos | `amountCents` |
| recorte de mês | `monthCut` |
| meta | `goal` |
| limite (régua por categoria) | `limit` |

Os seis números (`docs/regras-de-negocio/conceitos-centrais.md`), na ordem da tela:

| Número no domínio | Identificador |
| --- | --- |
| Saldo em contas | `accountBalance` |
| Gasto do mês | `monthExpenses` |
| Receita do mês | `monthIncome` |
| Dívida | `debt` |
| Valor comprometido | `committedValue` |
| Limite e meta | `limitsAndGoals` |

## Arquivos `.md` (documentação)

- **Idioma**: português brasileiro
- **Separador**: hífen (`-`)
- **Extensão**: `.md` (maiúsculo)
- **Índices e guias**: `INDEX.md`, `AGENTS.md` (maiúsculo)

**Exemplos**:
- `docs/regras-de-negocio/nomenclatura.md`
- `docs/arquitetura/tests.md`
- `docs/adr/001-estrutura-de-banco.md`
- `docs/adr/002-fluxo-de-autenticacao.md`

## Arquivos de código

- **Idioma**: inglês
- **Separador**: hífen (`-`) ou ponto (`.`) dependendo da convenção da camada

**Exemplos**:
- `back/src/transaction/transaction.entity.ts`
- `front/src/components/transaction-card.tsx`
- `back/src/category/category.controller.ts`

## Imports (`back/`)

- **Aliases** declarados em `back/tsconfig.json`: `@/*` → `./src/*`, `@config/*` →
  `./src/config/*`, `@env/*` → `./src/config/env/*`. Import relativo dentro de `src/` continua
  terminando em `.js` (ESM).
- **Sem `baseUrl`**: o TS 6 o deprecia (`TS5101`) e o lint tipo-aware do projeto recusa caminho
  não-relativo em `paths`. Escreva `"./src/*"`, não `"src/*"`.
- **Onde resolve**: o Bun lê `paths` do `tsconfig.json` e resolve os aliases em `src/` (`bun run
  src/main.ts` funciona); o `nest build` os reescreve como caminho relativo no `dist/`, então
  `node dist/main` também resolve sem loader. O que não resolve é `node` sozinho apontando para um
  `.ts` em `src/`: rode os scripts do app (`dev`, `build` + `prod`, `test`, `test:e2e`).

## Arquivos de teste

- **Idioma das descrições**: português brasileiro
- **Convenção de nome**: `*.spec.ts`, `*.int-spec.ts`, `*.e2e-spec.ts`

**Suffixos**:
- `.spec.ts` — testes unitários
- `.int-spec.ts` — testes de integração
- `.e2e-spec.ts` — testes end-to-end

**Exemplos**:
- `transaction.service.spec.ts`
- `transaction.controller.int-spec.ts`
- `transaction.api.e2e-spec.ts`

**Descrições de testes (em PT-BR)**:
```typescript
it('deve criar uma transação com sucesso', async () => {
  // ...
});

it('não deve criar transação com valor negativo', async () => {
  // ...
});
```

## ADRs

- **Prefixo**: numeração com 3 dígitos seguida de hífen
- **Formato**: `000-nome-do-adr.md`
- **Local**: `docs/adr/`

**Exemplos**:
- `docs/adr/001-escolha-de-orm.md`
- `docs/adr/002-estrutura-de-diretorios.md`
