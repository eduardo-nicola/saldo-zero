---
name: Tarefa
about: Uma entrega do kanban, ligada a uma regra ou decisão já escrita
title: ""
labels: não-funcional
type: Task
---

## Por que

<!-- o que trava o trabalho sem esta entrega; uma frase -->

## O que fazer

-

## Onde manda

<!-- os arquivos de docs/ que esta task implementa. Sem essa linha a task não está pronta:
     ou a regra existe em docs/, ou a task é escrever a regra -->

- `docs/regras-de-negocio/`
- `docs/arquitetura/`

## Aceite

- [ ] `bun run b:lint` e `bun run b:test` passando (rodar da raiz, colar a saída no PR)
- [ ] regra ou decisão descoberta no caminho escrita em `docs/` no mesmo commit

<!-- Milestone = ordem (Fundações | Domínio | Interfaces). Épico = --parent. Dependência = Blocked by. -->
