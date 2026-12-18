# Banco (`back/`)

Decidido em `docs/adr/001-escolha-de-banco-e-orm.md` (Postgres 16 + TypeORM) e modelado na
issue #7. O schema é o SQL versionado de `back/migrations/1797549010228-esqueleto.sql` —
`synchronize: false`, sempre. Migração é SQL escrito à mão: os `CHECK`s, os índices parciais e o
`NULLS NOT DISTINCT` não caberiam em `migration:generate`. **Entities, `DataSource` de CLI,
runner e wiring de módulo nascem com a #12** (a estrutura de pastas é instrução dela); quando
existirem, a entity espelha o SQL, não o contrário.

O idioma dos nomes segue `docs/arquitetura/nomenclatura.md`: tabela e coluna em `snake_case`
inglês — atenção medida: o default do TypeORM mantém a propriedade `camelCase` como coluna, a
#12 precisa de `SnakeNamingStrategy` ou `name:` explícito para casar com este SQL. O
vocabulário vem do glossário.

## Subir e aplicar

```bash
docker compose up -d db   # raiz do repo — Postgres 16 com volume (compose.yaml)
```

Aplicar o esqueleto no dev, até existir o runner da #12:

```bash
psql "postgres://postgres:postgres@localhost:5432/saldozero" \
  -f back/migrations/1797549010228-esqueleto.sql
```

Os valores de dev são os de `back/.env.exemple` (`postgres`/`postgres`/`saldozero`); o
`compose.yaml` lê `DB_USERNAME`/`DB_PASSWORD`/`DB_NAME`/`DB_PORT` com esses mesmos defaults, e
`--env-file back/.env` cobre credenciais diferentes. A mesa de variáveis está em
[`env.md`](./env.md).

## DER

```mermaid
erDiagram
    users ||--o{ accounts : "tem"
    users ||--o{ cards : "tem"
    users ||--o{ categories : "tem"
    users ||--o{ transactions : "lança"
    users ||--o{ limits : "define"
    users ||--o{ goals : "define"
    categories ||--o{ categories : "pai (só raiz é pai)"
    categories ||--o{ transactions : "opcional"
    categories ||--o{ limits : "alvo"
    categories ||--o{ goals : "alvo"
    accounts ||--o{ transactions : "origem ou destino"
    cards ||--o{ transactions : "origem (compra) ou destino (quitação/devolução)"
```

## Tabelas

**`users`** — identidade do Google (ADR 003): `provider` + `subject` únicos, `email`, `name`.
O usuário nasce no primeiro callback; a tabela `sessions` e o estado de login em andamento
entram com #19, não fazem parte do esqueleto.

**`accounts`** — nome + saldo, sem tipo, saldo pode ser negativo. `balance_cents` é a
materialização do "quanto eu tenho" por conta: quem mantém é a aplicação, na mesma transação
que grava o movimento (regra abaixo).

**`cards`** — `credit_limit_cents`, `statement_closing_day`, `statement_due_day` (dias do mês
calendário, 1–31). Sem saldo: a fatura é soma, não coluna. Limite consumido é régua
(`metas-e-limites.md`), não barreira — nada no schema impede estourar.

**`categories`** — `parent_id` opcional (dois níveis; pai é sempre raiz), `name`, `hidden`.
Categoria não se apaga: `hidden` tira da escolha de novos lançamentos e nada muda nas somas.
Índices únicos: `(user_id, name) NULLS NOT DISTINCT` para raízes e `(user_id, parent_id, name)`
para filhos — irmãos homônimos não podem, pai homônimo de filho em outro pai pode.

**`transactions`** — a menor linha de dinheiro:

| Coluna                | Regra que ela trava                                                            |
| --------------------- | ------------------------------------------------------------------------------ |
| `kind`                | `one_off` · `installment` · `recurrence` · `transfer` (os tipos do domínio)     |
| `direction`           | `expense` · `income` · `NULL` só em transferência (a issue nomeia "avulso despesa/receita": aqui é `kind=one_off` + `direction`) |
| `state`               | `paid` · `unpaid`; não existe estorno, rebater é linha contrária                |
| `date`                | **uma** data, dia civil; ao pagar, o pagamento move a data — não há par vencimento/pagamento |
| `amount_cents`        | `bigint`, nunca zero; pode ser negativo (rebatida na mesma régua)               |
| `category_id`         | opcional; `NULL` é "sem categoria", que aparece como linha própria no agregado; transferência nunca tem |
| `source_account_id` / `source_card_id` | de onde o dinheiro sai: despesa paga na conta, compra no cartão, origem da transferência |
| `target_account_id` / `target_card_id` | para onde entra: receita paga, destino da transferência, devolução que credita na fatura |
| `purchase_id`         | só em `installment`: as N parcelas de uma compra compartilham este id           |
| `recurrence_id`       | só em `recurrence`: as ocorrências materializadas compartilham este id          |
| `description`         | texto livre, opcional                                                          |

`CHECK`s que travam os casos que o schema precisa suportar:

- Transferência: origem é conta, destino é conta **ou** cartão (nunca os dois, nunca a mesma
  conta), sem `direction`, sem categoria, `state = paid`, valor > 0.
- Despesa paga tem exatamente **uma** origem (conta ou cartão); receita paga tem exatamente um
  destino; os lados opostos ficam `NULL` — é assim que "dois lançamentos nunca contam o mesmo
  dinheiro duas vezes" vira constraint.
- Parcela ⇔ `purchase_id NOT NULL`; recorrência ⇔ `recurrence_id NOT NULL` (avulso e
  transferência não carregam grupo).
- Nenhum mês é travado: não existe coluna de fechamento em lugar nenhum
  (`recorte-de-mes.md`).

**`limits` / `goals`** — réguas, não lançamentos: `category_id` (pai ou filho), `period`
(`week` · `month` · `year`), `direction` (o sentido que a régua soma), `target_cents > 0`.
Várias sobre a mesma categoria coexistem. O consumido/atual é cálculo sobre
`transactions`, não coluna — por isso editar lançamento de dezembro em março move dezembro, e
o fim de período "congela" sozinho, por ausência de movimento (`metas-e-limites.md`).

## Os seis números, de onde leem

| Número              | De onde lê                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Saldo em contas     | `SUM(accounts.balance_cents)` do usuário                                                                                   |
| Gasto do mês        | `SUM(transactions.amount_cents)` com `user_id`, `state='paid'`, `direction='expense'`, `date` no recorte                    |
| Receita do mês      | idem, `direction='income'`                                                                                                 |
| Dívida              | `SUM(amount_cents)` com `user_id`, `state='unpaid'`                                                                        |
| Valor comprometido  | Dívida + `SUM(goals.target_cents)` das metas **não cumpridas** do período (cumprimento = soma dos pagos da categoria ≥ alvo) |
| Limite e meta       | `limits`/`goals` joined a `transactions` por `category_id` + `direction` + período; alvo é coluna, consumido é soma        |

Transferência **não entra em recorte de mês nenhum**: `direction IS NULL` a deixa fora de gasto
e receita, `state = 'paid'` a deixa fora de dívida, e sem categoria ela não toca agregado de
categoria nem régua. Ela mexe exatamente duas contas via `balance_cents` — inclusive a
quitação de fatura (`transferência conta → cartão`), que também move as compras da fatura para
`paid` com a data da quitação, na mesma transação.

## Decididas no caminho (esta issue descobriu, aqui manda)

1. **A compra parcelada não é linha.** N parcelas são N `transactions` irmãs, filhas de um
   `purchase_id` que não referencia tabela nenhuma: uma linha-compra de R$ 1.200 ao lado das
   parcelas contaria o mesmo dinheiro duas vezes. A "primeira parcela" é a linha de menor
   `date` do grupo (a sobra da divisão mora nela, #15).
2. **Recorrência é linha por ocorrência.** Cada ocorrência existe materializada
   (`recurrence_id` compartilhado): assim o pagamento move o estado e a data dela sem tocar as
   demais, e o horizonte "sem janela, até a última que existir" (`valor-comprometido.md`) é o
   conjunto de linhas que existe de fato. O app materializa ocorrências à frente; o schema não
   gera linha sozinho.
3. **O lugar do dinheiro é coluna de lado, não tabela de movimento.** `source_*`/`target_*`
   ficam na linha: despesa paga na conta tem origem, boleto ainda não pago não tem nenhuma até
   o pagamento escolher, compra no cartão tem `source_card_id` e nunca toca saldo.
4. **Saldo de conta é coluna mantida, não gerada.** `balance_cents` muda em três eventos,
   sempre na transação que grava o lançamento: transferência (duas contas), despesa `paid` com
   origem conta (−), receita `paid` com destino conta (+). Dívida de cartão não passa por aqui.
5. **Devolution no cartão é receita com `target_card_id`.** Reduz a fatura (soma com sinal do
   `direction`) sem tocar saldo — `contas-e-cartao.md` pede exatamente isso.
6. **Profundidade 2 de categoria é da aplicação.** "Pai de pai" não se expressa em `CHECK`;
   o service recusa criar filho de filho (`categorias.md`, regra 2).
7. **`uuid` para toda chave e centavos com conversão explícita.** `gen_random_uuid()` no
   default; dinheiro é `bigint` — o `pg` devolve `string` (regra 4 do ADR 001), e o transformer
   da entity (que a #12 escreve) converte no ponto da aritmética.

## Índices e as somas

| Índice (parcial quando indicado)                | Serve                                              |
| ----------------------------------------------- | -------------------------------------------------- |
| `idx_transactions_user_date`                    | agregados gerais do usuário                        |
| `idx_transactions_user_paid_date` (`state=paid`) | gasto/receita do mês, limite consumido, meta atual |
| `idx_transactions_user_unpaid_date` (`state=unpaid`) | dívida, comprometido                               |
| `idx_transactions_user_category_paid`           | soma por categoria paga                            |
| `idx_transactions_card_unpaid` (origem cartão)  | fatura do cartão                                   |
| `idx_transactions_purchase` / `_recurrence`     | grupos de parcela e recorrência                    |
| `idx_accounts_user`, `idx_cards_user`           | telas de conta e cartão                            |
| `idx_categories_user_parent` + únicos de nome   | árvore e criação                                   |
| `idx_*_user_category` / `_user_period`          | réguas por categoria e período                     |

## Fora do esqueleto

- `sessions` e `oidc_states` (ADR 003) entram com #19.
- Entities, `DataSource` de CLI, runner de migração, `snake_case` no TypeORM e o resto da
  estrutura (`src/modules/`) nascem com a #12, com as instruções dela.
- Suíte de integração batendo neste banco é #9 — o harness validou o schema à mão em
  2026-12-17: `up`/`down`/`up` e ~25 casos de `CHECK`/constraint no `psql` contra Postgres 16
  do compose, mais boot real do `AppModule`.
