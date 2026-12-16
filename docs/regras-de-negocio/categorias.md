# Categoria

Descoberta: rodada 2, 2026-12-15. Confirmado: categoria é **opcional** e **hierárquica, máximo
dois níveis**.

## Regras

1. Lançamento pode existir sem categoria. "Sem categoria" não é uma categoria criada pelo sistema:
   é a ausência dela, e aparece como linha própria em qualquer agregado.
2. Níveis: pai e filho. `Moradia → Aluguel`. Não existe neto. Criar terceiro nível é erro de
   domínio.
3. O pai é a soma dos filhos mais os lançamentos marcados direto no pai.
   Ex.: `Moradia` R$ 2.000 = `Aluguel` R$ 1.800 + `Conta de luz` R$ 150 + R$ 50 marcados em
   `Moradia` sem filho.
4. Um lançamento tem **uma** categoria, não várias. Quando tem filho marcado, o pai dele é
   deduzido pelo vínculo, não por escolha do usuário.
5. Categoria é criada, renomeada e movida entre níveis pelo usuário.
6. **Categoria não é apagada, é ocultada** (rodada 4): ocultar tira a categoria da lista de escolhas
   de novos lançamentos. O que já a usa continua categorizado e continua somando normalmente, em
   todas as somas e em todos os períodos. Ocultar nunca muda número de mês passado. Reativar a
   categoria a devolve à lista.
7. **Uma lista só** (rodada 4): categoria não tem tipo. Despesa e receita escolhem da mesma lista, e
   receita avulsa pode ter categoria — salário em `Renda/Salário`, reembolso em `Estornos`.
8. **O app abre com lista padrão editável** (rodada 4): o usuário renomeia, oculta e cria as suas
   desde o primeiro uso. Nenhum nome da lista é regra de domínio.
9. Estourar limite não tem relação com categoria aqui: ver `metas-e-limites.md`.

## Limites

- Máximo de profundidade: 2.
- Uma categoria por lançamento.
- Pai e filho podem ter homônimos desde que em pais diferentes (`Mercado/Verduras`,
  `Quitanda/Verduras`) `[a confirmar]`.

## `[a confirmar]`

- Pai e filho podem ter homônimos desde que em pais diferentes (`Mercado/Verduras`,
  `Quitanda/Verduras`) — só isso ficou aberto.

Fechado na rodada 4: categoria com lançamentos **não se apaga, oculta**; lista única sem tipo;
receita avulsa tem categoria; o app abre com lista padrão editável; pagamento de fatura não usa
categoria — a linha na conta é identificada pelo nome do cartão pago.
