# Contas e Cartão

Descoberta: rodada 1, 2026-12-15. Confirmado: contas são lugares onde o dinheiro está; cartão é
crédito e não é conta.

## Conta

- Conta é um lugar onde dinheiro existe e, portanto, tem saldo.
- O número "quanto eu tenho" é a soma dos saldos de todas as contas.
- Uma conta nunca tem dois lançamentos pelo mesmo dinheiro: o que sai de uma entra em outra, ou é
  despesa/receita.
- Conta **não tem tipo** (rodada 5): conta é nome + saldo, e o comportamento é idêntico para todas.
  "Reserva", "carteira", "pix" são nomes que o usuário dá, não classes do domínio.
- Conta **pode** ficar negativa (rodada 3): o domínio não impede que saídas superem o que a conta
  tinha. "Quanto eu tenho" pode ser menor que a soma das contas positivas e pode ser negativo.

## Cartão

- Cartão **não é conta**: estrutura separada, sem saldo. O domínio reconhece N cartões, cada um com
  fatura e limite próprios (rodada 4).
- Compra no cartão não altera o saldo de conta nenhuma no momento da compra: ela nasce como
  lançamento `não paga`, na data da compra, e despesa não paga não toca em saldo nem em gasto
  (`estados-do-lancamento.md`).
- A fatura é a soma das compras do cartão ainda não pagas. Cresce com cada compra e só diminui por
  **pagamento da fatura** (transferência conta → cartão) ou por crédito de devolução.
- Pagar a fatura é o único evento que mexe em dois números de uma vez: reduz a fatura e reduz o
  saldo da conta. A saída fica registrada na conta pagadora **com o nome do cartão pago** — é
  quitação de dívida, não despesa nova; não entra em "gasto do mês" (rodada 4).
- Ao quitar, as compras daquela fatura passam de `não paga` para `paga` com a **data da quitação**:
  o gasto delas conta no mês em que a fatura foi paga (rodada 4, com a regra da data do pagamento).
- Devolução de compra no cartão é lançamento contrário **no cartão**: crédito que reduz a fatura.
  Não toca saldo de conta, porque o dinheiro nunca passou por lá (rodada 4).
- Fatura vencida e não quitada **continua fatura aberta** em dívida. Só vira parcelas com data
  futura quando o usuário negociar parcelamento ou rotativo — o domínio não decompõe fatura sozinho
  (rodada 4).
- Limite consumido é regra de régua, não de barreira: estourar o limite não impede registrar nada
  (`metas-e-limites.md`).

## Exemplo fechado

05/01: compra de R$ 300 no cartão, limite R$ 1.000, conta com saldo R$ 2.000. Fatura vence 10/02 e
é paga nesse dia.

| Número            | Antes | Depois da compra | Depois de pagar 10/02 |
| ----------------- | ----- | ---------------- | --------------------- |
| Saldo da conta    | 2.000 | 2.000            | 1.700                 |
| Fatura do cartão  | 0     | 300              | 0                     |
| Limite disponível | 1.000 | 700              | 1.000                 |
| Quanto eu tenho   | 2.000 | 2.000            | 1.700                 |
| Valor comprometido| —     | +300             | 0                     |
| Gasto do mês      | —     | nenhum           | fevereiro: os 300       |

Confirmado na rodada 4: a quitação de 10/02 move a data da compra para 10/02, então os R$ 300 são
gasto de **fevereiro**. A saída de R$ 300 na conta nesse dia é o pagamento do cartão registrado com
o nome dele — reduz fatura e saldo, mas **não** entra em gasto do mês: a despesa já são os próprios
300 da compra. Contar os dois seria o mesmo dinheiro duas vezes.
