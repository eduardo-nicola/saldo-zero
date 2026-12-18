# Saldo Zero

App de finanças pessoais em um monorepo de Bun workspaces: `back/` é a API NestJS, `front/` é a SPA. Este arquivo traz apenas o que vale para os dois apps. As regras do app onde você está editando ficam no `AGENTS.md` daquela pasta.

## Antes de escrever código

1. Leia o `AGENTS.md` do diretório que você vai editar (`back/AGENTS.md`, `front/AGENTS.md`). Ele está mais perto do código e vence este arquivo onde os dois falam do mesmo assunto.
2. Algo sobre saldo, categoria, lançamento, reversão ou recorte de mês: leia `docs/regras-de-negocio/`
   antes de implementar. Se você teve que deduzir uma regra lendo código, escreva-a no doc no mesmo
   commit. Regra que não está em `docs/` não existe.
3. Algo sobre testes: leia `docs/arquitetura/tests.md`. Algo sobre estrutura de pastas, modelo de dados, contrato entre apps ou banco: leia `docs/arquitetura/`. Mudança difícil de reverter abre uma ADR em `docs/adr/`.
4. `docs/` diz o que o sistema faz. Os `AGENTS.md` dizem como se trabalha aqui. Se discordarem, `docs/` vence e o `AGENTS.md` está errado: corrija na mesma entrega.

## Comandos

`bun install` roda uma vez, na raiz, e atende os dois apps. A raiz tem só apelidos de script (`b:dev` = `dev` de `back/`): não há build na raiz. Qualquer script de app também roda daqui com `bun run --cwd <app> <script>`, e argumento vai depois de `--`.

| App   | Instalar                | Rodar em dev        | Testes                                    | Verificação      |
| ----- | ----------------------- | ------------------- | ----------------------------------------- | ---------------- |
| `back`  | `bun install` (raiz)  | `bun run b:dev` (raiz) · `bun run dev` (em `back/`) | `b:test` · `b:test:e2e`           | `bun run b:lint` |
| `front` | `bun install` (raiz)  | `bun run f:dev` (raiz) · `bun run dev` (em `front/`) | `f:test`                          | `bun run f:lint` |

Um passo não está pronto enquanto `bun run lint` e os testes do app que você mudou não passarem. Rode os dois e mostre a saída.

## Vale para todo o repo

- Bun é o package manager. O único lockfile é `bun.lock` na raiz: não gere `package-lock.json`, `yarn.lock` nem `pnpm-lock.yaml`, nem lockfile dentro de `back/` ou `front/`. Rodar `bun install` de uma pasta de app já resolve o workspace da raiz, então não há como errar aí.
- O `package.json` da raiz declara os `workspaces` e os apelidos `b:*` / `f:*` dos scripts dos apps. Nenhuma dependência aqui: dependência entra no `package.json` do app que a usa.
- Um app não importa código do outro. O workspace compartilha instalador e lockfile, não a fronteira entre eles.
- Os dois apps são ESM: `__dirname` não existe (use `import.meta.dirname`). Import relativo termina em `.js` no `back/`, que roda em Node; no `front/` o bundler resolve `./x` sem extensão e não conhece `.js` de arquivo `.tsx`.
- Formato vem do Prettier configurado no `.prettierrc` da raiz, um config para os dois apps (`extends` em `.prettierrc` é ignorado, então não há config por app): aspas duplas e vírgula final. Lint é `oxlint`, e `typescript/no-floating-promises` é erro.
- Comentário em código só o estritamente necessário. A explicação mora em `docs/`; no código cabe só a referência: `// Decidido em docs/adr/001-escolha-de-banco-e-orm.md`. Não reescreva em comentário o que já está no doc.
- Commits seguem `tipo: descrição` em pt-br, como o histórico (`doc: pt-br skills`).
- `.env` não se commita. Nunca grave chave de serviço em arquivo de código por conta própria.
- `back/.agents/skills/` é gerenciada por `npx @nestjs/skills`: não edite à mão, ela é sobrescrita no update.
- O kanban do projeto é o GitHub Projects deste repositório e a tarefa é uma issue: não existe lista
  paralela nem planilha. Ao criar, puxar, fechar ou priorizar tarefa, leia
  `docs/gestao-do-projeto/kanban-github.md`.

## Indeciso ainda

Lista vazia desde 2026-12-17: #2 (banco e ORM), #3 (contrato), #6 (idioma dos identificadores) e #5
(stack do front — ADR 004) foram respondidas e cada resposta virou regra em `docs/`. #4
(autenticação) foi respondida na própria issue, sem nunca ter entrado nesta lista: identidade do
Google, sessão em cookie httpOnly, ADR 003.

O mecanismo continua: pergunta que trava trabalho vira issue no kanban antes de virar código. Não
invente resposta: pergunte. A resposta fecha a issue no mesmo commit do ADR ou da regra.

## Como manter os AGENTS.md deste repo

- Uma linha entra aqui por um destes três motivos: um agente errou sem ela; ela é invisível no código (intenção, limite de negócio, decisão); ou o erro custa caro (dinheiro, dados, segurança, deploy).
- Se dá para descobrir lendo `package.json`, `tsconfig.json` ou um `git grep`, corte a linha.
- Imperativo, uma ideia por linha, negativo quando for o caso ("não use X aqui"). "Prefira", "evite" e "código limpo" não guiam ninguém.
- Passou de ~80 linhas: mova a explicação para `docs/` e deixe aqui só o gatilho ("ao mexer em X, leia `docs/Y.md`").
- Um agente errou? Corrija a regra que deixou ele errar, não só o código que ele escreveu.
