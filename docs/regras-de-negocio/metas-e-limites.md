# Metas e Limites

Descoberta: rodada 2, 2026-12-15. Confirmado: **nada é bloqueado.** Ultrapassar limite é um fato
a mostrar, não uma barreira a registrar.

Rodada 4 (2026-12-16) deu a meta e ao limite a mesma forma: ambos se prendem a uma categoria, têm
período escolhido pelo usuário e podem existir em vários sobre a mesma categoria. Rodada 5 fechou
os estados da meta e o valor negativo.

## Regras

1. Limite e meta são réguas sobre lançamentos, não lançamentos. Cada um tem: **categoria-alvo**
   (pai ou filho; pai soma os filhos), **período escolhido pelo usuário** (semana, mês, ano — o que
   a régua corta) e **valor-alvo**. Pode haver mais de um limite (ou meta) na mesma categoria no
   mesmo período (rodada 4).
2. Limite não tem alvo "mês inteiro": quem quer frear o total usa uma categoria raiz do próprio
   consumo. O número do mês continua existindo como soma, só não como régua configurável.
3. Gasto acima do limite continua sendo registrado normalmente. O app mostra o excedente
   (R$ 50 acima), nunca impede, nunca corrige o valor, nunca divide o lançamento.
4. Meta é o "caixinha": soma, no período, os lançamentos **pagos** da categoria no sentido escolhido
   na criação — **despesas** ou **receitas** (rodada 4). Meta não cria lançamento, não transfere
   dinheiro e não toca saldo: o que faz a meta andar é lançamento normal já classificado na
   categoria. Ex.: meta "R$ 500 em `Poupança` somando receitas" cumpre quando as receitas pagas de
   `Poupança` no período chegam a 500.
5. Meta tem **um estado só: cumprida ou não** (rodada 5). Não existe "atrasada", contagem de dias
   nem alerta de prazo — o domínio recusou atraso para lançamentos e recusa para metas. No fim do
   período a régua **congela** atingido e alvo como histórico; o período novo começa do zero.
   Excedente (passou do alvo) **não carrega** para o período seguinte.
6. Meta cumprida **sai** do valor comprometido: o destino decidido se realizou nos próprios
   lançamentos, somar o alvo de novo contaria duas vezes (rodada 5).
7. Estourar limite de uma categoria não altera saldo de conta, não gera despesa e não cria
   lançamento. Limite é régua sobre lançamentos que já existem.
8. Excedente de limite **não** carrega automaticamente para o período seguinte. Ele é do período em
   que aconteceu.

## Contas do limite

- Limite consumido = soma dos lançamentos **pagos** do período na categoria
  (`estados-do-lancamento.md` + `recorte-de-mes.md`).
- Disponível = limite − consumido. Disponível negativo é o excedente, e negativo é permitido em
  qualquer número do domínio (rodada 3).
- Percentual é apresentação, não regra: o domínio guarda dois valores, limite e consumido.

## Valor negativo

- **Lançamento de valor negativo existe** (rodada 5): despesa de −R$ 200 na mesma categoria abate o
  limite consumido e o gasto do mês em que cai. É o caminho para rebater mantendo o efeito dentro
  da régua de despesa. Receita negativa é simétrica. Valor **zero** continua recusado
  (`tipos-de-lancamento.md`).
- Rebatida lançada como receita do lado contrário continua válida, mas não devolve limite consumido
  de despesa — limite soma só o sentido que a régua mede.

## `[a confirmar]`

Nenhum.
