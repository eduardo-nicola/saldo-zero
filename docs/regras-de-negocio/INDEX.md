# Regras de Negócio

Este diretório contém a especificação das regras de negócio do Saldo Zero.

## Estrutura

- Cada regra ou tópico tem seu próprio arquivo `.md`
- Nomeie arquivos usando hífens: `recorte-de-mes.md`, `reversa-de-lancamento.md`, etc.
- Todo texto em português brasileiro
- Seja específico: exemplos, limites, cenários de erro
- Regra de negócio só. Banco, API, tela, biblioteca e formato de valor não vivem aqui: vivem em
  `docs/arquitetura/` e `docs/adr/`

## Como contribute

1. Antes de mudar código, defina ou atualize a regra aqui
2. Referencie o arquivo no commit: `feat: adicionar regra para [tema] (docs/regras-de-negocio/...)`
3. Commits de regra não precisam de código: a regra existe quando está escrita
4. Uma pergunta sem resposta não vira regra inventada: entra como `[a confirmar]` no arquivo do
   tópico e como linha numerada em `pendencias.md`

## Status de cada regra

- Regra escrita sem marcador: confirmada pelo dono do produto nas rodadas de descoberta de
  2026-12-15 (rodadas 1 a 3),
  2026-12-16 (rodadas 4 e 5).
- `[a confirmar]`: dedução da conversa, ainda sem decisão. Vale como regra até ser respondida.
  Ao responder, apague o marcador do arquivo e a linha de `pendencias.md` no mesmo commit.

## Índice

| Arquivo                       | Responde                                                        |
| ----------------------------- | --------------------------------------------------------------- |
| `conceitos-centrais.md`       | os seis números do app e o que cada um significa                 |
| `estados-do-lancamento.md`    | `pago`, `não paga`: quem entra em qual soma                        |
| `tipos-de-lancamento.md`      | despesa, receita, parcelamento, recorrência, transferência      |
| `recorte-de-mes.md`           | qual data coloca o lançamento no mês, e o mês que nunca fecha    |
| `contas-e-cartao.md`          | conta tem saldo, cartão tem fatura e limite                       |
| `categorias.md`               | opcional, hierárquica em dois níveis, pai soma filhos            |
| `metas-e-limites.md`          | estourar limite é fato, nunca barreira                          |
| `valor-comprometido.md`       | o que já tem destino decidido, sem contar o dinheiro duas vezes |
| `reversa-de-lancamento.md`    | não existe estorno: rebater é lançar no sentido contrário            |
| `pendencias.md`               | o que ainda não tem regra, na ordem que destrava trabalho         |

## A ordem das regras

Toda soma do app depende de duas decisões encadeadas. Se elas mudarem, o resto muda junto:

1. `estados-do-lancamento.md` — o que existe como despesa antes de o dinheiro sair.
2. `recorte-de-mes.md` — qual data decide o mês em que essa despesa conta.

Nenhum agregado, limite, meta ou número de tela deve ser escrito com a 1 ou a 2 em aberto.
