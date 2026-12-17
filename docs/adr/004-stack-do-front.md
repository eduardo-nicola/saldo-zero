# ADR 004: stack do front

- **Status**: aceito
- **Data**: 2026-12-17
- **Issue**: #5 (épico #1, Fundações)
- **Decisão**: o `front/` é uma **SPA React 19 (19.3.1) sem servidor próprio**, compilada pelo **Vite 8
  (8.4.4)**, com **TanStack Router (1.171.0)** para rotas de arquivo tipadas, **TanStack Query
  (5.108.8)** para estado vindo da API, **Tailwind CSS 4 (4.3.5)** mais **shadcn/ui (4.24.1, base
  Base UI)** para componente, e **`openapi-typescript` (7.13.0)** para tipo de payload — o tipo do
  contrato que a ADR 002 definiu, nunca a mão. Mesma caixa de ferramentas do `back/`: TypeScript 6,
  Vitest 4, `oxlint` com tipos, Prettier com config única na raiz do repo.

## Contexto

`front/` era um diretório com dois arquivos: `AGENTS.md` de template cheio de TODO e um
`package.json` sem dependência nem script. O `package.json` da raiz publicava `f:dev` chamando um
`dev` que não existe — o apelido mentia desde que foi escrito. E a tabela de comandos do
`AGENTS.md` da raiz não podia sair de "TODO" enquanto isto estivesse aberto.

A pergunta não era só "qual framework". Cinco coisas travavam as outras: se o front tem servidor
(SSR) ou não; de onde ele sabe a origem do back em dev e em produção; como entra o tipo gerado pelo
contrato; qual das três caixas de teste/lint/formato do repo vale para `.tsx`; e qual porta o Vite
ouve, porque `URL_KEYS.front` no `back/` já está fixada em `http://localhost:5173` para CORS e CSRF
(ADR 003).

O que já estava decidido e estreitou a escolha: o `back/` é dono do dado, da regra de negócio e da
sessão (ADR 001, 002, 003); o contrato é um JSON serializado em `contracts/openapi.json` e o tipo do
front nasce dele; dinheiro chega em inteiro de centavos; o front não calcula nada, apresenta; e um
app não importa código do outro.

## Critérios

Vêm da issue #5, dos `AGENTS.md` e das ADRs 001..003:

| Critério | SPA Vite + React + TanStack | Framework com servidor (Next, React Router v8, Nuxt, SvelteKit) | Vue 3 / Svelte 5 | Kit de UI com tema (Mantine, Ark UI) |
| --- | --- | --- | --- | --- |
| Servidor na frente do NestJS | nenhum: saída estática | um segundo processo Node para hospedar e cache | nenhum (com `adapter-static`) | nenhum |
| Casa com as duas origens de ADR 003 (`front`/`backPublic`) | sim | obriga a repensar cookie, CORS e o redirect do Google | sim | sim |
| Rota tipada chegando no `tsc` do build | sim: `routeTree.gen.ts` | só no modo framework, que é o servidor da linha acima | React Router idem; Vue Router é tipado em string | não é o problema deles |
| Tipo de payload vem do contrato (ADR 002) | sim: `openapi-typescript`, agnóstico de framework | idem | idem | idem |
| Custo de manter sozinho | biblioteca que não se mantém sozinha: markup copiado no repo | servidor, cache, deploy e hidratação | exige reescrever a camada de componente | tema de terceiro entre a tela e o CSS |
| Sobreposição com o `back/` (Vitest, `oxlint`, TS, Prettier) | total: mesma caixa, dois runtimes | parcial | parcial | parcial |

## Decisão

**O front apresenta; nada mais.** A saída do build é um diretório estático (`front/dist/`), servido
por qualquer coisa que sirva arquivo — o servidor é o do deploy, nunca um segundo Node no repo.

- **Framework: React 19.** O outro app do repo é TypeScript com decorators e o mesmo `tsc`; React é
  onde a dupla roteador tipado + cache de servidor já existe pronta, e onde a oferta de componente
  acessível é maior. Vue e Svelte estão bem servidos de TanStack (`@tanstack/vue-*`, `@tanstack/svelte-*`):
  o que decide aqui não é qualidade deles, é manter uma comunidade de tipos só num repo de uma pessoa.
- **Bundler e dev server: Vite 8**, com `@vitejs/plugin-react`. Bun continua sendo o instalador do
  workspace (linker isolado: as dependências do front caem em `front/node_modules/`); Bun não é o
  bundler nem o servidor desta SPA — ver "rejeitados".
- **Roteamento: TanStack Router com rotas de arquivo** (`src/routes/__root.tsx`,
  `src/routes/index.tsx`). O `@tanstack/router-plugin` gera `src/routeTree.gen.ts`, commitado, e o
  `tsc --noEmit` do `f:build` lê aquele arquivo: caminho, params e search params entram no tipo. É
  o que faz `?month=2026-12` do recorte de mês (#33) ser tipado em vez de string solta.
- **Estado de dado: TanStack Query.** Não há store de UI: hoje nenhuma tela precisa de estado global,
  e o que existe de global é sessão, que mora no `GET /me` (ADR 003, regra 14). Cache de servidor sem
  um Redux por cima. Se um dia aparecer estado de cliente que justifique um gerenciador, isso abre ADR.
- **Componente: Tailwind 4 + shadcn/ui**, preset `base-nova` (Base UI 1.9.0 por baixo, `lucide-react`
  nos ícones, Geist variável no texto). `components.json` em `front/`, util `cn` em
  `src/lib/utils.ts`, tokens de tema em `src/index.css`. O componente é **código copiado para o repo**:
  depois de `add`, o arquivo é nosso e se edita.
- **Tipo de API: `openapi-typescript` contra `contracts/openapi.json`**, no script `f:types`, gravando
  `front/src/api/contract.ts`. Executa a ADR 002; o cliente que chama fica para #35.

Rejeitados: **framework com servidor** (Next, React Router em modo framework, Nuxt, SvelteKit,
Vinxi) — põe um segundo processo Node na frente do NestJS para resolver cache, hidratação, deploy e
as duas origens de ADR 003 de novo, tudo que o app não precisa: quem calcula número é a API;
**`bun build --serve` / `Bun.serve` no front** — SPA precisa de fallback de índice e de cache de
impresso; o único jeito de acertar é escrever um servidor, que é o item rejeitado acima;
**cliente gerado do contrato** (`openapi-fetch` 0.17.0, `openapi-react-query` 0.5.4) — valida em
runtime o que o Zod já validou no `back/`, e a ADR 002 escolheu gerar **tipo**, não SDK; o que entra
em #35 é um `fetch` de uma camada, não uma dependência; **`@openapi-generator`** — já rejeitado na
ADR 002, continua rejeitado; **kit com tema** (Mantine, Ark UI, HeroUI, daisyUI) — mete CSS de
terceiro entre a tela e o Tailwind que já está pago; **CSS-in-JS de runtime** (`styled-components`,
`emotion`) — custo no bundle e no React 19 para resolver um problema que o Tailwind já resolve;
**ESLint** — o repo lint com `oxlint`; dois linters, duas listas de regra.

## Consequências

1. **Uma config de formato no repo.** `.prettierrc` passa a morar na raiz e `back/.prettierrc` deixa
   de existir: o Prettier resolve a config subindo a árvore (medido, ver abaixo) e `extends` em
   `.prettierrc` é **ignorado** — quem tentou "herdar" a config do back recebeu
   `[warn] Ignored unknown option { extends }` e saiu formatando com as defaults. Uma config, dois
   apps. O ignore é por app (`front/.prettierignore`), porque `--ignore-path` é relativo ao diretório
   de onde se roda, não à config.
2. **Dois arquivos gerados, commitados, e nunca editados à mão**: `src/routeTree.gen.ts` (dono:
   `@tanstack/router-plugin`, regera em `dev` e `build`) e `src/api/contract.ts` (dono:
   `bun run f:types`). Os dois estão fora do lint e do formato. Contrato novo sai de
   `bun run b:contract && bun run f:types`, nessa ordem, no mesmo commit do controller.
3. **`f:build` checa tipo antes de empacotar** (`tsc --noEmit && vite build`). É aqui que o "resposta
   sem `@ApiOkResponse({ standardSchema })` vira `unknown`" da ADR 002 aparece — em build, não na tela.
4. **Porta 5173 é contrato com o back**, não preferência do bundler: `server.port = 5173` com
   `strictPort: true`. O `back/` usa `http://localhost:5173` como origem confiável de sessão e CSRF
   (`docs/arquitetura/back/urls.md`). `strictPort` existe para o dev morrer na hora em vez de subir em
   5174 e a SPA inteira responder 401 com uma mensagem que não aponta para nada. Mudou a porta, mudam
   a tabela do back e o redirect autorizado no console do Google.
5. **Nenhuma origem nova no front.** A origem do back chega da mesma forma que no `back/`: arquivo de
   config com um valor por modo, não variável de ambiente. Quem escreve `import.meta.env.VITE_API_URL`
   está criando a terceira lista que a regra de `urls.md` existe para evitar. O arquivo
   (`src/config/urls.ts`) nasce com a camada de API em #35.
6. **Zero dependência de dinheiro e de data.** Centavo é `integer` no contrato (ADR 002, regra 6) e
   o formador é `Intl.NumberFormat` com `pt-BR`; data é string ISO (`format: date`) e o `Intl.DateTimeFormat`
   resolve exibição. O formatador com teste entra em #35, com o cliente.
7. **A regra de ESM dos `AGENTS.md` ganha alcance**: `import` relativo terminando em `.js` vale para o
   `back/`, que roda em Node. No `front/`, `moduleResolution: "bundler"` resolve `./placeholder` sem
   extensão e o Vite não conhece `.js` de arquivo `.tsx`. A linha da raiz foi ajustada na mesma entrega
   em vez de deixar uma regra que o `front/` quebra no primeiro arquivo.
8. **TypeScript 6 e Vitest 4, as mesmas major do `back/`**, com o mesmo `strict` e
   `verbatimModuleSyntax: true` (daí `import type` para tipo). Migrar para TS 7 é um commit dos dois
   apps, nunca de um.
9. **`oxlint --type-aware` também aqui** (`front/.oxlintrc.json` com `env.browser`), com as duas regras
   da raiz (`typescript/no-floating-promises` é erro). Sem ESLint, sem plugin de terceiros.
10. **Componente novo entra por registro**: `bunx shadcn@latest add <nome>`, e o arquivo criado em
    `src/components/ui/` passa a ser nosso — editar é permitido e é o esperado quando a tela pedir um
    detalhe que o registry não tem.
11. **A fonte vem do preset**: `@fontsource-variable/geist` entra no bundle com cinco pesos de woff2
    (~76 kB de arquivo, latinos 29,4 kB). Trocar fonte são duas linhas em `src/index.css` e o `--font-sans`
    do `@theme`.
12. **Devtools do TanStack fica fora** até doer: entra uma linha em `__root.tsx` com
    `@tanstack/react-router-devtools` (1.167.5) como devDependency quando a primeira tela de domínio
    estiver no ar.
13. **Teste de componente é Vitest + happy-dom + Testing Library**, sem Playwright no front nesta
    entrega — o harness de #9 decide se existe e2e de navegador e o CI de #10 decide onde roda. O
    aceite da issue pedia `f:test` passando, não cobertura.

## Evidência medida

Executado em 2026-12-17, Bun 1.4.5, Node 26.13.1, `front/` deste repo.

- **Instalação**: `bun install` na raiz com `front/package.json` preenchido → 104 pacotes, lockfile
  único em `bun.lock`. Bun 1.4.5 usa linker isolado: as dependências ficaram em `front/node_modules/`
  e a raiz guarda só o store em `node_modules/.bun`. Nada de `package-lock.json`, nem lockfile em `front/`.
- **Versões resolvidas** (não as pedidas, as que entraram): react 19.3.1, react-dom 19.3.1,
  vite 8.4.4, vitest 4.1.12, typescript 6.0.3, oxlint 1.98.0, tailwindcss 4.3.5,
  @tanstack/react-router 1.171.0, @tanstack/react-query 5.108.8, @tanstack/router-plugin 1.170.1,
  happy-dom 21.0.4, openapi-typescript 7.13.0.
- **`f:dev`**: `VITE v8.4.4 ready in 692 ms` em `http://localhost:5173/`; `GET /` respondeu 200 com
  `<script type="module" src="/src/main.tsx">` e `GET /src/main.tsx` respondeu 200.
- **Renderização de verdade** (Chromium no `localhost:5173`): `<h1>Saldo Zero</h1>` e o parágrafo do
  placeholder no snapshot de acessibilidade; `text-muted-foreground` resolveu para
  `oklch(0.556 0 0)` (o token do tema shadcn, não um valor inventado), `font-family` veio
  `"Geist Variable", sans-serif` e `max-w-3xl` deu `768px`. Console limpo, exceto `favicon.ico` 404,
  que passou a existir (`front/public/favicon.svg`) por causa dessa medição.
- **`f:build`**: `tsc --noEmit` sem erro e `vite build` em **446..478 ms**; saída `index.js` de
  **321,60 kB (102,90 kB gzip)**, CSS **11,53 kB (3,15 kB gzip)**, mais cinco woff2 do Geist. O
  code-splitting do router produziu um chunk `routes-*.js` separado (0,49 kB) sem nenhum `.lazy.tsx`
  escrito à mão.
- **`f:lint`**: `oxlint --type-aware src/ vite.config.ts vitest.config.ts` → exit 0 limpo. O type-aware
  foi provado com um arquivo descartável: `fetch("/x");` solto dentro de função async →
  `error typescript(no-floating-promises)` e exit 1; removido, voltou a zero. (Regra que precisa do
  tipo: sem `--type-aware` ela não dispara.)
- **`f:test`**: 1 arquivo, 1 teste, **827 ms**, ambiente `happy-dom`, matcher do `jest-dom` via
  `src/test/setup.ts`. O teste usa `getByRole("heading")`, ou seja, Testing Library sobre DOM real.
- **`f:types`**: `openapi-typescript ../contracts/openapi.json -o src/api/contract.ts` em **35,4 ms**;
  `paths["/"].get` apontando para `operations["healthCheck"]` — a cadeia Zod → `contracts/openapi.json`
  → tipo do front, ponta a ponta, com o documento que o `back/` já exporta.
- **shadcn `init`**: `bunx shadcn@4.24.1 init -y --no-monorepo -b base -p nova` detectou `Found Vite`
  e `Validating Tailwind CSS. Found v4`, criou `components.json` e `src/lib/utils.ts` e escreveu os
  tokens em `src/index.css` (129 linhas). Trouxe como dependência: `@base-ui/react` 1.9.0,
  `class-variance-authority` 0.7.1, `cn` 0.5.2 (o `clsx` + `tailwind-merge` compilado, reexportado por
  `src/lib/utils.ts`), `lucide-react` 1.94.0, `tw-animate-css` 1.5.0, `@fontsource-variable/geist`
  5.3.1 e `shadcn` 4.24.1 — este último é lido no CSS (`@import "shadcn/tailwind.css"`), não só no CLI.
  Um detalhe do CLI: o prompt de preset não é pulado por `-y`; `-p <nome>` é o que deixa a chamada
  não-interativa, e foi assim que rodou aqui.
- **shadcn `add`**: `bunx shadcn@4.24.1 add button -y -o` criou `src/components/ui/button.tsx`
  (57 linhas), **nenhuma dependência nova**, build e lint verdes, e o CSS pulou de 11,53 kB para
  22,41 kB (4,88 kB gzip) — é Tailwind recolhendo as classes do arquivo, não runtime a mais. O
  componente **não foi commitado**: `front/` fica sem arquivo morto, quem adiciona é a issue que precisa
  do botão (#36 abre a tela de entrar). A medição prova o caminho, e ele está documentado em `front/AGENTS.md`.
- **Config de formato única**: `prettier --find-config-path src/main.tsx` de `front/` e
  `--find-config-path src/main.ts` de `back/` devolvem os dois `../.prettierrc`. Com
  `front/.prettierignore` protegendo os gerados, `prettier --check .` em `front/` → "All matched files
  use Prettier code style", e `prettier --check "src/**/*.ts"` em `back/` idem — mover a config não
  reformtou uma linha do back.

## O que este ADR não decide

- **A camada de API e as rotas reais** — cliente com `credentials: 'include'`, o `GET /me` no boot, o
  tratamento de 401, `src/config/urls.ts` e o formatador de centavos com teste: **#35**. As regras que
  #35 cumpre já estão escritas (`docs/arquitetura/autenticacao.md`, `docs/arquitetura/contrato.md`).
- **Tela, layout, tema escuro e identidade visual**: #36..#41. Os tokens do preset `base-nova` são
  ponto de partida editável, não design aprovado.
- **O `f:lint` e `f:test` travando merge**: #10, que ganha o check do contrato junto.
- **Domínio de produção, hosting estático e a URL `prod` que falta na tabela**: #16 (e #10 para a
  pipeline). `URL_KEYS.front` em `prod` continua ausente de propósito.
- **e2e de navegador no front**: #9 decide a hierarquia; nada aqui instala Playwright.
- **Gerenciador de estado de cliente**: não escolhido porque não há problema; aparece um, abre ADR 005.
