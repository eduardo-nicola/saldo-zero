# Front — SPA React 19 + Vite 8

Saída estática em `dist/`, sem servidor próprio, consumindo a API do `back/` pelo contrato. Decisão
em `../docs/adr/004-stack-do-front.md`. Vale junto com `../AGENTS.md`.

## Stack

React 19.3 · Vite 8.4 (`@vitejs/plugin-react`) · TanStack Router 1.171 com rotas de arquivo ·
TanStack Query 5.108 para estado de dado · Tailwind 4.3 + shadcn/ui 4.24 (preset `base-nova`, Base UI
por baixo) · TypeScript 6 com `strict` e `verbatimModuleSyntax` · Vitest 4 + happy-dom + Testing
Library · `oxlint --type-aware`. Nenhum servidor neste app: nada de SSR, nada de `Bun.serve` no front.

## Comandos (de `front/`)

- `bun install` é na raiz. · De `front/`: `bun run dev` · `bun run test` · `bun run lint` · `bun run build` — `tsc --noEmit` e depois o bundle · `bun run types` · `bun run format`.
- Apelidos na raiz: `bun run f:dev`, `f:test`, `f:lint`, `f:build`, `f:types`, `f:format`, `f:preview`. Argumento passa depois de `--`.
- 5173 não é escolha local: é o `URL_KEYS.front` do back (`../docs/arquitetura/back/urls.md`), usado em CORS e CSRF. O dev é `strictPort`: porta ocupada derruba o boot. Não troque a porta, libere a 5173.

## Regras duras

- O front não calcula regra de negócio. Saldo, recorte de mês e agregação vêm da API; a UI só apresenta.
- Dinheiro chega do back como inteiro em centavos: formatar para exibir é a única conta que este app faz. Sem biblioteca de moeda.
- Tipos de payload nunca se escrevem à mão: `bun run types` gera `src/api/contract.ts` a partir de `../contracts/openapi.json`. Campo faltando no tipo gerado é schema faltando no `back/`, não tipo a escrever aqui. Pipeline em `../docs/arquitetura/contrato.md`.
- `src/routeTree.gen.ts` e `src/api/contract.ts` são gerados e commitados: não se editam à mão, e estão fora do lint e do formato. Rota nova é arquivo novo em `src/routes/`; o plugin do router faz o resto.
- Não há token nem credencial a guardar: `GET /me` é o único estado de login e toda chamada ao back leva `credentials: 'include'`. Regra em `../docs/arquitetura/autenticacao.md`.
- Origem do back não é variável de ambiente: nasce em `src/config/urls.ts`, um valor por modo, como no back. `VITE_API_URL` é a terceira lista que alguém esquece.
- Componente de UI novo entra com `bunx shadcn@latest add <nome>`. Depois disso o arquivo em `src/components/ui/` é do repo: editar é esperado, não é violação.
- Todo `fetch` do front passa por um módulo de API (`src/api/`), nunca de dentro do componente: é o único lugar onde `credentials`, o envelope de erro (`code`, `message`, `fields`) e o 401 são tratados uma vez.
- Identificador em inglês, texto de tela em pt-br; arquivo de código minúsculo com hífen (`src/components/money-text.tsx`). Tabela em `../docs/arquitetura/nomenclatura.md`.
- Import relativo no front não leva extensão (`moduleResolution: "bundler"`); tipo entra em `import type`. O `.js` obrigatório é regra do `back/`, que roda em Node.
- Mude `src/**` e rode `lint`, `test` e `build` antes de dizer que está pronto. O `tsc --noEmit` do build é o que vê resposta de contrato saída `unknown`.

## Leia antes de mexer

- Contrato, envelope de erro, camada de API, roteamento, estado: `../docs/arquitetura/`. O cliente
  tipado, `src/config/urls.ts` e o formatador de centavos nascem na issue #35, sobre essas regras.
- Qualquer número que apareça na tela: `../docs/regras-de-negocio/`.
- Regra de autenticação e para onde vai o 401: `../docs/arquitetura/autenticacao.md`.
- Decisão difícil de reverter: `../docs/adr/`.
