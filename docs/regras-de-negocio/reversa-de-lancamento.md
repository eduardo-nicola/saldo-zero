# Reversa de Lançamento

Decisão 2026-12-16: **estorno não existe.** Não há estado `estornado`, nem operação de estornar,
nem marca especial. Quem precisa rebater o que lançou faz um lançamento normal no sentido contrário.

## Regras

1. Rebater é lançar: desfazer uma despesa de R$ 200 é lançar uma **receita de R$ 200** na data da
   rebatida, categoria opcional ("reembolso", "estorno", ou nenhuma). O caminho inverso é simétrico:
   rebater uma receita é lançar uma despesa.
2. O original não é tocado: valor, data e estado continuam como estão. O domínio não conhece o nome
   "lançamento estornado" — a relação entre as duas linhas é narrativa, não estrutural. O app não
   liga uma linha à outra.
3. A rebatida entra nas somas como qualquer lançamento: receita soma em receita do mês e no saldo,
   despesa soma em gasto do mês e no saldo. Não existe linha que "sai" de uma soma; existe outra
   linha que entra do lado contrário.
4. Rebatida parcial existe naturalmente: o valor da linha contrária é o valor que se quer rebater.
   R$ 80 de volta de uma compra de R$ 200 é uma receita de R$ 80.
5. Rebatida de parcela, de ocorrência de recorrência ou de transferência também é só um lançamento
   contrário na data em que se rebateu. Nenhum mecanismo propaga a rebatida para outras ocorrências.
6. Devolução no cartão é rebatida **no cartão**: lançamento contrário que reduz a fatura, porque o
   dinheiro nunca passou pela conta. Devolução que chega de fato na conta (PIX, estorno na conta
   corrente) é receita normal da conta — o usuário lança o que aconteceu (rodada 4).

## Exemplo

Despesa de janeiro "loja X, R$ 200, 12/01, paga". Em março a compra é devolvida e o dinheiro volta:

- janeiro continua com gasto de R$ 200, sem marca nenhuma;
- março ganha uma receita de R$ 200, que entra no gasto/receita do mês e no saldo;
- o efeito líquido no período é zero; os meses individuais não são recompostos.

## O que rebater não resolve

- **Dívida não paga**: lançamento `não paga` nunca entrou em soma, então uma receita "contrária"
  criaria gasto-fantasma. Rodada 4: o domínio não tem operação de cancelamento — o dono da conta
  edita, apaga ou deixa lá, e o app não intervém.
