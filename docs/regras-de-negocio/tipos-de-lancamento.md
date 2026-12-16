# Tipos de Lançamento

Descoberta: rodadas 1 a 3, 2026-12-15. Confirmado: existem quatro tipos de lançamento — avulso
(despesa ou receita), parcelamento, recorrência e transferência. Marcado `[a confirmar]` é dedução,
não decisão.

Um lançamento é a menor linha de dinheiro registrada no app. Os tipos não são intercambiáveis:
cada um mexe em números diferentes.

## Matriz de efeitos

| Tipo                      | Saldo em conta         | Fatura do cartão           | Recorte de mês             | Valor comprometido   | Categoria              |
| ------------------------- | ---------------------- | -------------------------- | -------------------------- | -------------------- | ---------------------- |
| Despesa avulsa            | − valor, ao pagar      | + valor, se no cartão      | ver `recorte-de-mes.md`     | só enquanto não paga | opcional               |
| Receita avulsa            | + valor no destino       | devolução no cartão: crédito na fatura | ver `recorte-de-mes.md`     | só se a data é futura | opcional             |
| Parcelamento              | por parcela, ao pagar  | + 1 parcela por ciclo       | cada parcela no seu mês    | parcelas vincendas sim | herdada da compra      |
| Recorrência (assinatura)  | − valor, ao pagar      | idem despesa               | todo mês                   | ocorrências futuras sim | opcional               |
| Transferência             | − origem, + destino    | só quando o destino é cartão | **não entra**              | não entra             | **não tem**            |

Todo lançamento de despesa ou receita existe num de dois estados — `não paga`, `paga` — e o estado
decide em quais colunas da matriz ele aparece: `estados-do-lancamento.md`. Reverter um lançamento não
é estado: é lançamento contrário (`reversa-de-lancamento.md`).

Nenhuma linha é contada duas vezes: enquanto não paga, ela é compromisso (valor comprometido) e não
despesa; ao pagar, vira despesa do mês da sua data e sai de valor comprometido. Ver
`valor-comprometido.md`.

## Despesa e receita avulsas

Uma linha, um valor, uma data, categoria opcional. Ex.: "farmácia, R$ 42,90, 03/12".

Despesa paga no mesmo ato (dinheiro, pix, débito) nasce paga: o estado "não paga" só tem sentido
quando a cobrança é posterior — cartão, parcelamento, boleto, assinatura, compromisso. Despesa de
ontem lançada hoje nasce paga, com a data de ontem: vale o dia do fato (rodada 5).

O valor pode ser **negativo** (rebatida dentro da mesma categoria — `metas-e-limites.md`). Zero não
pode. A data é obrigatória em todo lançamento, com o hoje como padrão (rodada 5).

## Parcelamento

- Uma compra em N vezes são N lançamentos: mesmo valor unitário, mesma categoria, mesma compra
  de origem.
- Pesa no mês a parcela, não a compra. Compra de R$ 1.200 em 12x pesa R$ 100 por mês. Nunca
  R$ 1.200 no mês em que a compra aconteceu.
- Parcelas futuras não são despesas ainda: são compromissos, e compõem valor comprometido até o
  pagamento.
- Sobra de divisão: R$ 100 em 3x dá 33,34 / 33,33 / 33,33 — a **primeira** parcela absorve a sobra
  (confirmado na rodada 5).
- `[a confirmar]`: parcelamento existe em cartão apenas, ou também em boleto e carnê.

## Recorrência (assinaturas e compromissos mensais)

- Aluguel, streaming, salário: um registro que se repete todo mês.
- Cada ocorrência existe antes de ser paga como compromisso, e entra em valor comprometido até o
  pagamento acontecer.
- A ocorrência cai no mesmo dia escolhido para todos os meses. Mês sem esse dia (vence dia 30,
  fevereiro tem 28): a ocorrência vai para o **último dia do mês** (rodada 4).
- Atraso não existe no domínio (`estados-do-lancamento.md`): a ocorrência vence, ninguém paga, e ela
  fica parada, na data dela e não paga, até o usuário resolver (confirmado na rodada 4). O domínio
  não recria a ocorrência no mês seguinte nem a remove da lista.
- `[a confirmar]`: reajuste de assinatura (o plano subiu de preço) é edição da recorrência ou
  lançamento novo.
- `[a confirmar]`: cancelar a recorrência mata as ocorrências futuras; o que já nasceu não pago
  fica no histórico.

## Transferência

- Sai de uma conta e entra em outra. Não é despesa nem receita.
- Não altera o total "quanto eu tenho". Altera o saldo de exatamente duas contas.
- Não tem categoria e não entra em agregado por categoria nem em "gasto do mês".
- Caso especial: transferência conta → cartão é pagamento de fatura. É o único evento que
  reduz a fatura e, no mesmo instante, o saldo da conta. Na conta pagadora, a saída aparece com o
  nome do cartão pago — é quitação, não despesa nova, e não entra em gasto do mês (rodada 4).

## O domínio recusa

- Lançamento sem valor.
- Valor zero: não é despesa nem receita. Reversão não usa valor zero nem estado especial: usa um
  lançamento contrário com valor próprio (`reversa-de-lancamento.md`).
- Transferência com origem e destino na mesma conta.
- Transferência com categoria.
- Parcela com valor zero.
- Duas datas no mesmo lançamento. O domínio tem **uma** data e um estado: `não paga`, `paga`
  (`estados-do-lancamento.md`).
