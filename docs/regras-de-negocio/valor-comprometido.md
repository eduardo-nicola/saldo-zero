# Valor Comprometido

Descoberta: rodada 2, 2026-12-15. Confirmado: entra **parcelas a vencer**, **recorrências
futuras**, **fatura aberta** e **metas do mês**.

## Definição

Valor comprometido é **o dinheiro que já tem destino decidido**, não o que vai sair do caixa. Por
isso dívida real e decisão de guardar convivem no mesmo número, e o número nunca deve ser lido como
"quanto vou pagar".

Forma de cálculo confirmada pelas respostas: é a soma dos lançamentos **não pagos** com data em
aberto, mais os alvos das metas do período. Não é um quinto tipo de lançamento. Meta não é
lançamento e não tem aporte: é régua sobre a categoria — `metas-e-limites.md` (rodada 4).

## Componentes

| Componente            | O que é                                                       | Quando sai da conta         |
| --------------------- | ------------------------------------------------------------- | --------------------------- |
| Parcelas vincendas    | parcelas com data no futuro                                    | quando a parcela é paga     |
| Recorrências futuras  | assinaturas e compromissos ainda não vencidos                  | quando a ocorrência é paga  |
| Fatura aberta         | despesa do cartão cuja data chegou e não foi paga              | quando o pagamento cai      |
| Metas do período        | valor-alvo das metas ainda não cumpridas no período            | quando a meta é cumprida `[a confirmar]` |

## Regra do não duplo

O mesmo dinheiro entra uma vez só, porque cada lançamento não pago ocupa exatamente um componente: a
data dele está no futuro (parcela vincenda, recorrência futura) ou chegou e não foi paga (fatura
aberta). Um lançamento nunca é os dois.

Exemplo: geladeira R$ 1.200 em 12x, primeira parcela com data 10/01.

| Quando                       | O que comprometido vê                | Total  |
| ---------------------------- | ------------------------------------ | ------ |
| Dezembro, antes de qualquer vencimento | 12 parcelas com data futura       | 1.200  |
| 12/01, fatura ainda não paga | 1 parcela em *fatura aberta* + 11 vincendas | 1.200 |
| 20/01, parcela paga          | 11 parcelas vincendas                | 1.100  |

A geladeira nunca aparece como R$ 1.200 em um mês de gasto, e nunca some duas vezes em
comprometido.

## `[a confirmar]`

- Janela da fatura aberta: começa quando a fatura fecha, quando a data de pagamento chega, ou
  enquanto houver despesa do cartão não paga (incluindo o ciclo ainda em curso)?
- Comprometido dos "meses seguintes": quantos meses à frente (3, 12, até a última parcela existir).
- Se o número é sempre total ou se o usuário pode ver componente por componente.
- Meta entra no comprometido do mês e sai quando cumprida, ou fica até o fim do período.

Fechado na rodada 4: fatura vencida não quitada **continua fatura aberta** — só vira parcelas com
data futura quando o usuário negociar parcelamento ou rotativo. Assinatura vencida e não paga fica
em dívida e em comprometido, parada, até o usuário resolver.
