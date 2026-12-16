# Metas e Limites

Descoberta: rodada 2, 2026-12-15. Confirmado: **nada é bloqueado.** Ultrapassar limite é um fato
a mostrar, não uma barreira a registrar.

Rodada 4 (2026-12-16) deu a meta e ao limite a mesma forma: ambos se prendem a uma categoria, têm
período escolhido pelo usuário e podem existir em vários sobre a mesma categoria.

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
5. Estourar limite de uma categoria não altera saldo de conta, não gera despesa e não cria
   lançamento. Limite é régua sobre lançamentos que já existem.
6. Excedente **não** carrega automaticamente para o período seguinte. Ele é do período em que
   aconteceu. Carregamento, se um dia existir, é regra nova e abre pendência.

## Contas do limite

- Limite consumido = soma dos lançamentos **pagos** do período na categoria
  (`estados-do-lancamento.md` + `recorte-de-mes.md`).
- Disponível = limite − consumido. Disponível negativo é o excedente, e negativo é permitido em
  qualquer número do domínio (rodada 3).
- Percentual é apresentação, não regra: o domínio guarda dois valores, limite e consumido.
- Rebatida lançada como receita **não** devolve limite consumido de despesa: limite soma só a
  categoria no sentido que a régua mede. Liberar limite exige despesa negativa — `[a confirmar]` se
  despesa de valor negativo existe, em `pendencias.md`.

## `[a confirmar]`

- Estados da meta (no prazo, cumprida, atrasada?) e o que a meta faz no fim do período sem cumprir.
- Meta cumprida sai do valor comprometido ou fica até o fim do período (`valor-comprometido.md`).
- Excedente da meta (passou do alvo): carrega para o período seguinte ou morre no período.

Fechado na rodada 4: limite e meta por categoria (pai ou filho), período livre (semana, mês, ano),
mais de um por categoria no mesmo período, meta soma despesas **ou** receitas da categoria — o
sentido é escolhido na criação —, e meta não é lançamento.
