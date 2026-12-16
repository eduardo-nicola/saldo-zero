# Estados do Lançamento

Descoberta: rodadas 1 a 3, 2026-12-15. Fecha a trava que a rodada 2 abriu.

Confirmado na rodada 3: compromisso que ainda não foi pago **não é despesa ainda**. O que não foi
pago existe como lançamento com estado, e é esse estado que decide se ele entra nas somas.

Rodada 4, 2026-12-16: o estado `estornado` foi extinto. Reverter lançamento é lançar no sentido
contrário — ver `reversa-de-lancamento.md`.

## Os dois estados

| Estado     | Já é despesa/receita? | Entra em "gasto do mês"? | Entra em "valor comprometido"? | "Quanto eu tenho" |
| ---------- | --------------------- | ------------------------ | ------------------------------ | ----------------- |
| **pago**   | sim                   | sim, na data do lançamento | não                            | mexe, na data     |
| **não paga** | ainda não           | não                      | sim                            | não mexe          |

## Regras

1. **Pagamento não cria lançamento: muda o estado.** O registro que esperava virar gasto é o mesmo
   registro, agora pago. Um compromisso nunca aparece duas vezes. O que pagar faz com a data do
   lançamento está em aberto: ver "A data de um compromisso" abaixo.
2. **Despesa não paga é dívida, não gasto.** Ela responde "quanto eu devo" e compõe valor
   comprometido. Nunca compõe gasto do mês nem altera saldo de conta.
3. **Não existe atraso.** Vencimento passou e ninguém pagou: o lançamento continua não paga. Não há
   estado "atrasada", contagem de dias, juro de domínio nem alerta por prazo. O que existe é a
   data tendo passado, e isso não muda regra de soma.
4. **Não existe estado de estorno.** Reverter um lançamento pago se faz lançando no sentido
   contrário, e a rebatida entra nas somas como qualquer lançamento: `reversa-de-lancamento.md`.
5. **Meio-pago não existe.** Estado `pago` só chega com o valor cheio. Pagar parte de uma cobrança
   não tem mecanismo no domínio: o usuário edita, apaga ou cria lançamentos — o app não modela
   parcelamento de pagamento. (rodada 4)
6. **Recorrência vencida fica parada.** O dia passou e ninguém pagou: a ocorrência continua não
   paga, na data dela, até o usuário pagar ou apagar. O domínio não purga, não recria no mês
   seguinte, não alerta — o app organiza, não administra a conta. (rodada 4)
7. **Um lançamento tem uma data só.** Não existe par vencimento/pagamento no domínio.

## A data de um compromisso

Um lançamento tem uma data só, e essa data é **o dia em que o dinheiro sai (ou entra)**. Antes de
pagar, ela guarda a previsão desse dia. O pagamento é um evento, não uma segunda data: ao registrar o
pagamento, a data do lançamento passa a ser o dia em que ele aconteceu.

> Parcela prevista para 15/01, paga em 20/03: é gasto de **março**. Janeiro vê essa parcela apenas
> como dívida e como valor comprometido.

Consequência direta: todo mês passado é número móvel. Pagar uma despesa antiga em março mexe o gasto
de março, nunca o de janeiro.

Confirmado na rodada 4, 2026-12-16: a data do pagamento manda. A leitura alternativa (vencer
mandaria sempre, e a parcela paga em março seria gasto de janeiro) foi recusada.

## Fatura do cartão

A quitação move as compras da fatura para `paga`, com a data da quitação: o gasto conta no mês em
que a fatura foi paga. O evento e o nome do cartão na conta pagadora: `contas-e-cartao.md`.
(Fechado na rodada 4.)
