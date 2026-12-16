# Pendências de Descoberta

Perguntas que ainda não têm regra escrita, na ordem em que destravam trabalho. Uma resposta
chegando vira regra no arquivo do tópico: apague o `[a confirmar]` de lá, apague a linha daqui, no
mesmo commit.

Nada aqui é decisão técnica: banco, API, tela, biblioteca, autenticação e formato de valor não são
assunto deste diretório.

## Só sobrou isso (parcelamento e recorrência)

1. Parcelamento existe só em cartão, ou também em boleto e carnê (boleto parcelado em 3 viria como
   3 lançamentos por vencimento). (`tipos-de-lancamento.md`)
2. Reajuste de assinatura (o plano subiu): é edição da recorrência — mudando as próximas ocorrências
   — ou lançamento novo a partir do reajuste? (`tipos-de-lancamento.md`)
3. Cancelar a recorrência: está escrito que mata as ocorrências futuras e deixa no histórico o que já
   nasceu não pago. Confirmar. (`tipos-de-lancamento.md`)

Nada disso trava os seis números: descreve como a linha de recorrência se comporta, não o que soma.
Exibir o comprometido como total único ou aberto por componente **não é regra de negócio** — decisão
de tela, mora no `front/`.

## Fechadas na rodada 5 (2026-12-16)

- Conta não tem tipo: nome + saldo, comportamento igual para todas; "reserva" é nome de conta.
- Sobra de divisão de parcela vai na **primeira** parcela (33,34 / 33,33 / 33,33); uma moeda só.
- Data é obrigatória em todo lançamento; padrão hoje.
- Registro retroativo: despesa de ontem paga em dinheiro e lançada hoje nasce **paga**, data de
  ontem.
- Pai e filho homônimos em pais diferentes: permitido.
- Meta: só cumprida/não cumprida, sem estado de atraso; fim do período congela o número; excedente
  não carrega; meta cumprida sai do valor comprometido.
- Lançamento de valor negativo existe (rebatida que libera limite); valor zero continua recusado.
- Fatura aberta conta no comprometido só após o vencimento da fatura; antes, a compra ocupa o
  componente "compra em ciclo" com o mesmo valor — o total não muda no vencimento.
- Comprometido sem janela de horizonte: vai até o último compromisso que existir.
- Nenhum mês é fechado/travado, nunca; fechar um dia abre ADR.
- Os nomes dos seis números estão confirmados pelo dono: Saldo em contas, Gasto do mês, Receita do
  mês, Dívida, Valor comprometido, Limite e meta.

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
