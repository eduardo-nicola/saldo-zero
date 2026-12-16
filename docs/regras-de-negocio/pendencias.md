# Pendências de Descoberta

Perguntas que ainda não têm regra escrita, na ordem em que destravam trabalho. Uma resposta
chegando vira regra no arquivo do tópico: apague o `[a confirmar]` de lá, apague a linha daqui, no
mesmo commit.

Nada aqui é decisão técnica: banco, API, tela, biblioteca, autenticação e formato de valor não são
assunto deste diretório.

## Conta e dinheiro

1. Quais tipos de conta o domínio reconhece (banco, carteira, dinheiro físico, reserva).
2. Arredondamento: sobra de divisão de parcela, valor mínimo, mais de uma moeda.
3. Data é obrigatória em todo lançamento? Lançamento sem data entra em qual mês.
4. Registro retroativo: despesa de ontem lançada hoje nasce paga. Confirmar.

## Categoria

5. Pai e filho homônimos em pais diferentes está escrito como permitido, mas sem confirmação.

## Meta, limite e valor comprometido

6. Estados da meta (no prazo, cumprida, atrasada?), o que acontece no fim do período sem cumprimento
   e se o excedente carrega para o período seguinte. (`metas-e-limites.md`)
7. Meta cumprida sai do valor comprometido ou fica até o fim do período. (`valor-comprometido.md`)
8. Rebatida lançada como receita não devolve limite consumido. Para liberar limite é preciso lançar
   despesa de valor negativo — despesa negativa existe no domínio? (`metas-e-limites.md`)
9. Janela da fatura aberta no comprometido: só a fatura vencida, ou o ciclo em curso inteiro.
   (`valor-comprometido.md`)
10. Horizonte: quantos meses à frente a previsão comprometida vai.
11. Comprometido componente por componente ou sempre um total único.

## Estrutura do domínio

12. Mês pode ser fechado/travado algum dia? Está escrito que não; se um dia puder, abre ADR.
    (`recorte-de-mes.md`)
13. O nome dos seis números precisa ser escolhido pelo dono do produto: hoje são proposta desta
    descoberta. (`conceitos-centrais.md`)

## Fechadas na rodada 4 (2026-12-16)

- **Estorno e o estado `estornado` não existem mais**: rebater é lançar despesa ou receita no
  sentido contrário, com o valor desejado e categoria opcional. O original não é tocado e o app não
  liga as duas linhas. `estornos.md` virou `reversa-de-lancamento.md`.
- **Rebatida não tem regra de mês própria**: é lançamento normal, conta no mês da sua data.
- **Data do pagamento manda no recorte**: prevista 15/01 e paga 20/03 é gasto de março.
- **Pagamento parcial não existe**: pago é valor cheio.
- **Recorrência vencida fica parada**: na data dela, não paga, até o usuário pagar ou apagar.
- **Cancelar dívida não paga não é regra do app**: o dono edita, apaga ou deixa lá.
- **Cartão não é conta, e são N cartões** com fatura e limite por cartão.
- **Pagamento de fatura**: saída na conta pagadora com o nome do cartão pago; não é despesa nova,
  não entra em gasto do mês, e não usa categoria. As compras quitadas passam a `paga` na data da
  quitação e contam no gasto desse mês.
- **Compra no cartão nasce com a data da compra**.
- **Fatura vencida não quitada continua fatura aberta**: só vira parcelas se o usuário negociar.
- **Devolução no cartão reduz a fatura**: crédito no cartão, não saldo de conta.
- **Recorrência em mês curto**: a ocorrência vai para o último dia do mês.
- **Apagar categoria não existe: oculta.** Oculta some da escolha para lançamentos novos e não muda
  soma nenhuma. (`categorias.md`)
- **Categoria é lista única, sem tipo**; receita avulsa tem categoria. (`categorias.md`)
- **O app abre com lista padrão editável** de categorias. (`categorias.md`)
- **Limite e meta têm a mesma forma**: categoria-alvo (pai ou filho), período escolhido (semana,
  mês, ano), mais de um na mesma categoria; meta soma despesas **ou** receitas da categoria, no
  sentido escolhido na criação, e não é lançamento. (`metas-e-limites.md`)

## Fechadas nas rodadas 1, 2 e 3 (2026-12-15)

Não reabrir sem motivo novo: o nome do app não é promessa de negócio · quatro tipos de lançamento ·
conta tem saldo, cartão tem fatura e limite · uma data e um estado por lançamento · estados `pago` e
`não paga` · despesa não paga não é gasto · não existe atraso · limite nunca bloqueia · qualquer
número pode ficar negativo · categoria é opcional e tem no máximo dois níveis · valor comprometido
soma parcelas, recorrências, fatura aberta e metas · recorte é calendário civil, sem mês comercial.
