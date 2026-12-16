# Valor Comprometido

Descoberta: rodada 2, 2026-12-15. Confirmado: entra **parcelas a vencer**, **recorrências
futuras**, **fatura aberta** e **metas do período**.

## Definição

Valor comprometido é **o dinheiro que já tem destino decidido**, não o que vai sair do caixa. Por
isso dívida real e decisão de guardar convivem no mesmo número, e o número nunca deve ser lido como
"quanto vou pagar".

Forma de cálculo confirmada pelas respostas: é a soma dos lançamentos **não pagos**, mais os alvos
das metas ainda não cumpridas do período. Não é um quinto tipo de lançamento. Meta não é
lançamento e não tem aporte: é régua sobre a categoria — `metas-e-limites.md` (rodada 4).

## Componentes

| Componente           | O que é                                                            | Quando sai da conta                        |
| -------------------- | ------------------------------------------------------------------- | ------------------------------------------ |
| Parcelas vincendas   | parcelas com data no futuro                                          | quando a parcela é paga                    |
| Recorrências futuras | assinaturas e compromissos ainda não vencidos                        | quando a ocorrência é paga                 |
| Compra em ciclo      | compra de cartão não paga **antes** do vencimento da fatura          | quando a fatura vence (vira fatura aberta) |
| Fatura aberta        | despesa do cartão cuja data de pagamento **chegou** e não foi paga  | quando o pagamento cai                      |
| Metas do período     | valor-alvo das metas ainda não cumpridas                             | quando a meta é cumprida (rodada 5)        |

Recorrência vencida e não paga fica no componente dela (não paga, na data), para sempre até o
usuário resolver (rodada 4).

## Regra do não duplo

O mesmo dinheiro entra uma vez só, porque cada lançamento não pago ocupa exatamente um componente:
a data dele está no futuro, ou é compra de cartão em ciclo ainda não vencido, ou chegou e não foi
paga. Um lançamento nunca é dois componentes. A virada de "compra em ciclo" para "fatura aberta"
troca o rótulo, não o valor: o total não muda no dia do vencimento.

Exemplo: geladeira R$ 1.200 em 12x, primeira parcela com data 10/01.

| Quando                       | O que comprometido vê                | Total  |
| ---------------------------- | ------------------------------------ | ------ |
| Dezembro, antes de qualquer vencimento | 12 parcelas com data futura       | 1.200  |
| 12/01, fatura ainda não paga | 1 parcela em *fatura aberta* + 11 vincendas | 1.200 |
| 20/01, parcela paga          | 11 parcelas vincendas                | 1.100  |

A geladeira nunca aparece como R$ 1.200 em um mês de gasto, e nunca some duas vezes em
comprometido.

## Horizonte

**Sem janela** (rodada 5): a previsão comprometida vai até a última parcela, recorrência ou meta
que existir. Não há corte fixo de meses; o período de referência é o do próprio compromisso.

## `[a confirmar]`

Nenhum. Fechado na rodada 5 (2026-12-16): janela da fatura aberta (só após o vencimento da fatura;
antes, a compra é "compra em ciclo"), horizonte sem janela, e meta cumprida sai do comprometido.
Se o número é mostrado como total único ou aberto por componente **não é regra de negócio** —
decisão de tela, mora no `front/`.
