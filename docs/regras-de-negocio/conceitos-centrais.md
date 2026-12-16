# Conceitos Centrais

Descoberta: rodada 1, 2026-12-15. Marcado `[a confirmar]` é o que foi deduzido da conversa e
ainda não tem decisão do dono do produto.

Não existe "o saldo" no singular. O app responde a seis perguntas diferentes, cada uma com um número
próprio, e cada número muda por eventos próprios. Os seis nomes abaixo foram **confirmados pelo dono
do produto na rodada 5** (2026-12-16): são vocabulário do domínio, não sugestão. O que não deve mudar
é a estrutura de números independentes.

| Pergunta do usuário              | Nome no domínio            | O que é                                                          |
| -------------------------------- | -------------------------- | ---------------------------------------------------------------- |
| "Quanto eu tenho?"               | Saldo em contas            | soma do que existe hoje em cada conta, mesmo negativa             |
| "Quanto eu gastei neste mês?"    | Gasto do mês               | despesas **pagas** cujo recorte cai naquele mês                    |
| "Quanto eu recebi neste mês?"    | Receita do mês             | receitas pagas do mês                                              |
| "Quanto eu devo?"                | Dívida                     | lançamentos não pagos, de cartão ou não                          |
| "Quanto já está combinado?"      | Valor comprometido         | dívida + parcelas e recorrências futuras + metas do período        |
| "Quanto eu decidi poder gastar?" | Limite e meta              | teto e piso definidos pelo usuário, por período e por categoria    |

Os seis dependem do estado do lançamento: só `pago` entra em gasto, receita e saldo; `não paga`
compõe dívida. Não existe quarto caminho: rebater um lançamento é lançar no sentido contrário
(`reversa-de-lancamento.md`).

## Regras

1. Cada um dos seis números é definido sozinho. Nenhum é derivado de outro por subtração na tela.
2. Misturá-los é erro de domínio. Exemplos de erro: tratar fatura do cartão como se fosse saldo de
   conta; tratar parcela não paga como gasto já feito; tratar transferência como despesa.
3. Valor comprometido é o que dá ao app responder sobre meses que ainda não chegaram. Sem ele,
   "previsão de valor comprometido dos meses seguintes" não existe.
4. Despesa não paga não é gasto. Ela existe como lançamento com estado `não paga`, compõe dívida e
   valor comprometido, e só entra em gasto quando é paga.

## O que "Saldo Zero" significa

Nada. Rodada 2, 2026-12-15: o nome não é promessa de negócio. Não existe no domínio nenhum número que
deva chegar a zero, nenhuma regra de "zerar o mês", nenhum orçamento base zero. Quem chegar
procurando essa regra não vai encontrá-la, e ninguém deve escrevê-la.

## Estado atravessa os seis números

Despesa vira gasto quando é paga, e rebater é lançamento contrário, não estado: o original nunca
deixa de contar. O estado é regra própria e decide o que cada número conta:
`estados-do-lancamento.md`.

Consequência que já é regra: **"quanto eu devo" e "valor comprometido" são feitos dos mesmos
lançamentos não pagos**, vistos de ângulos diferentes — um é a dívida, outro é o destino decidido
do dinheiro. Ver `valor-comprometido.md`.

## Fora de decisão até aqui

Nenhum número está travado: a rodada 5 (2026-12-16) fechou as pendências que mudavam soma. O que
sobrou em `pendencias.md` são detalhes de parcelamento e recorrência que não travam os seis números.
