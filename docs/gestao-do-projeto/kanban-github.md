# Kanban no GitHub

O kanban do projeto **é o GitHub** do repositório `eduardo-nicola/saldo-zero`. Não existe quadro em
ferramenta separada, planilha, nem lista paralela: se a tarefa não está no GitHub, ela não existe.

- **Quadro**: GitHub Projects (board v2) `Saldo Zero` — https://github.com/users/eduardo-nicola/projects
- **Tarefa**: issue no repositório. O quadro só ordena o que já é issue.
- **Épico**: issue guarda-chuva, com as tarefas ligadas como sub-issue (`--parent`).
- **Unidade de execução**: branch + pull request ligado à issue com `Closes #N`.

O board ainda não foi criado: `gh` só mexe em Project com o escopo `project` no token. Para deixar o
quadro de pé, `gh auth refresh -s project` e depois `gh project create --owner eduardo-nicola --title
"Saldo Zero"`, ligando o repositório ao quadro. As issues, essas sim, já existem e já carregam tipo,
milestone, épico e bloqueios: o quadro entra depois, sem retrabalho.

## Estado atual

Aberto em 2026-12-16, a partir de `docs/regras-de-negocio/` e `docs/arquitetura/`. Três épicos, 40
issues, na ordem em que destravam trabalho:

| Épico                        | Milestone    | Guarda                                       |
| ---------------------------- | ------------ | -------------------------------------------- |
| #1 Fundações (não-funcional) | `Fundações`  | #2..#6 ADRs e decisões, #7 modelagem, #8..#16 esqueleto |
| #17 Domínio (funcional)      | `Domínio`    | #18..#21 acesso e isolamento, #22..#24 estrutura, #25..#33 lançamentos, réguas e os seis números |
| #34 Interfaces (funcional)   | `Interfaces` | #35 base da SPA, #36..#41 telas               |

A sequência não é sugestão: `#7` (modelagem) vem antes de qualquer soma, e nada de `Interfaces` abre
com o contrato (#3) ou a stack (#5) em aberto. Uma task com bloqueador aberto não sai de `Backlog`.

## Ordem do trabalho: milestones

Os três milestones são a ordem, não a data:

| Milestone    | O que entrega                                                       |
| ------------ | ------------------------------------------------------------------- |
| `Fundações`  | esqueleto: ADRs, banco, migrações, testes, CI, módulos, validação   |
| `Domínio`    | do cadastro ao painel: acesso, contas, cartão, categoria, lançamento |
| `Interfaces` | SPA: telas consumindo o contrato do back                            |

Uma task de `Interfaces` que depende de uma de `Domínio` aberta não começa: ela fica bloqueada.

## Labels

| Label           | Quando usar                                                              |
| --------------- | ------------------------------------------------------------------------ |
| `não-funcional` | arquitetura, infra, qualidade: não entrega tela                          |
| `funcional`     | comportamento visível para quem usa o app                                 |
| `epico`         | guarda-chuva de tarefas: não se implementa sozinho                        |
| `decisão`       | precisa de ADR ou regra escrita antes de código                           |
| `bug`           | comportamento que contradiz `docs/regras-de-negocio/`                     |
| `documentation` | doc de `docs/` ou `AGENTS.md`                                            |

Tipo de issue (`Task`, `Bug`, `Feature`) é campo nativo do GitHub: label não substitui, e issue de
tarefa nasce com `--type Task`.

## Colunas do quadro

`Backlog` → `A fazer` → `Em progresso` → `Em revisão` → `Concluído`

- Uma pessoa, uma task em `Em progresso`. Puxar para frente é decisão humana: nenhum agente move o
  próprio card sem alguém pedir.
- `Concluído` exige o aceite da issue cumprido e a saída de `lint` e testes colada no PR.
- Task bloqueada não sai de `Backlog`: o motivo do bloqueio é o `Blocked by` nativo do GitHub, não um
  comentário solto.

## Como criar uma tarefa

```bash
gh issue create \
  --title "Categorias: dois níveis, lista única, ocultar (não apagar)" \
  --type Task --label funcional --milestone Domínio \
  --parent <número-do-épico> --blocked-by <número>
```

- Título em pt-br, imperativo, uma entrega só. Sem prefixo de tipo no título: o tipo é label.
- Corpo no formato de `.github/ISSUE_TEMPLATE/tarefa.md`: **Por que**, **O que fazer**, **Onde
  manda**, **Aceite**.
- **Onde manda** lista o arquivo de `docs/` que a task implementa. Sem essa linha, a task não está
  pronta: ou a regra existe em `docs/`, ou a task é escrever a regra.
- Criar issue com `gh` não exige escopo extra; adicionar ao quadro com `--project` exige o escopo
  `project` (`gh auth refresh -s project`). Sem ele, o quadro puxa a issue pela automação do repo.

## Como fechar uma tarefa

1. Branch do PR com o mesmo `tipo` do commit: `feat/categorias`, `doc/kanban-github`.
2. `Closes #N` na descrição do PR — o quadro move o card sozinho quando o PR entra.
3. Um PR fecha mais de uma issue só quando as duas são o mesmo passo e não fazem sentido separadas.
4. Ao fechar, atualizar o quadro e escrever a regra descoberta no caminho (abaixo).

## O que a tarefa não decide

- **Regra de negócio**: nasce em `docs/regras-de-negocio/<tópico>.md`. A issue implementa, não
  inventa. Pergunta sem resposta do dono do produto não vira regra: vira `[a confirmar]` no arquivo do
  tópico e linha numerada em `docs/regras-de-negocio/pendencias.md`.
- **Decisão de arquitetura**: ADR em `docs/adr/NNN-<assunto>.md`, e a issue referencia o ADR.
- **Prioridade**: é a ordem dos milestones mais o `Blocked by`. Nenhuma label de "urgente" existe
  aqui; se algo precisa furar a fila, quem decide é o dono do produto, e a decisão entra no ADR ou na
  issue que abriu a exceção.

## Quando a issue é sobre doc dos AGENTS

Tarefa que muda `AGENTS.md` ou `docs/` fecha sozinha, sem código: a regra existe quando está escrita
(`docs/regras-de-negocio/INDEX.md`, "Como contribuir"). O aceite dela é o arquivo, não o teste.
