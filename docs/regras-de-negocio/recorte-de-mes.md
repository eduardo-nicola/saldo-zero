# Recorte de Mês

Descoberta: rodadas 1 a 3, 2026-12-15. Confirmado em três frentes: mês do calendário civil (dia 1 ao
último dia), **sem mês comercial** e sem fechamento em dia 20; a data que decide o mês é a **data do
lançamento**, e esta é a data do fato (rodada 1), não a de competência; um lançamento tem **uma data
só** (rodada 3).

## A regra

1. Um lançamento pertence ao mês do calendário civil em que a data dele cai.
2. Só entra na soma de gasto (ou receita) de um mês o que está com estado `pago`
   (`estados-do-lancamento.md`).
3. Despesa não paga não está em mês de gasto nenhum. Ela está em dívida e em valor comprometido.
4. A data de um compromisso ainda não pago é a previsão do dia em que o dinheiro vai sair; ao
   pagar, a data passa a ser o dia do pagamento. Compra no cartão nasce com a data da compra e a
   quitação da fatura move essa data (escolha fechada na rodada 4).

## Fechado na rodada 4

"Compra em janeiro, fatura paga em fevereiro" é gasto de **fevereiro**: a quitação move a data das
compras para o dia da quitação. O valor comprometido e a dívida enxergam a compra desde a data da
compra.

## Casos da regra

| Situação                                  | Mês do gasto               |
| ----------------------------------------- | -------------------------- |
| Despesa paga em dinheiro 03/12            | dezembro                   |
| Parcela vencendo 15/01, paga 15/01        | janeiro                    |
| Parcela vencendo 15/01, paga 20/03        | março                      |
| Parcela vencendo 15/01, ainda não paga    | fora de todo recorte       |
| Compra no cartão 10/01, fatura paga 10/02 | fevereiro (data da quitação) |
| Salário recebido 05/12                    | dezembro                   |
| Compromisso agendado para 20/04           | abril, quando for pago     |
| Rebatida de 20/03 de uma despesa de janeiro | março; janeiro fica como está |

Consequência aceita: **nenhum mês passado é número fechado.** Pagar em março uma despesa que venceu
em janeiro coloca esses R$ em março, não em janeiro (escolha confirmada na rodada 4). "Gasto de
janeiro" é o que foi pago com data de janeiro, e nada mais.

Essa é a escolha da rodada 1 e ela tem preço conhecido: "o mês em que o gasto se refere" e "o mês em
que ele conta" divergem para tudo que passa por cartão, parcela e boleto. O app compensa com duas
visões que respondem a outras perguntas — fatura ("quanto eu devo") e valor comprometido ("quanto já
tem dono") — que não são recortes de gasto.

## Recorte não é fechamento

Editar um lançamento de dezembro em março muda dezembro. Uma despesa de janeiro rebatida em março é
um lançamento de março: janeiro fica como está, sem regra especial para a rebatida. Não existe mês
travado, fechado ou arquivado — **confirmado como permanente na rodada 5**: nenhuma soma de mês
algum dia congela por decisão, só por ausência de movimento. Se alguém propuser fechamento, é regra
nova e abre ADR.
