# Front — SPA

<!-- Template do AGENTS.md de um app novo. Preencha quando o stack for decidido; apague o
que não se aplicar e corte as linhas TODO assim que elas virarem verdade. -->

Vale junto com `../AGENTS.md`.

## Stack

TODO: framework, bundler, gerenciador de estado, UI. Decisão de peso vai para `../docs/adr/`.

## Comandos (de `front/`)

- `bun install` atende o workspace inteiro, rode de onde estiver. · TODO: dev · testes · `lint` · `build`.

## Regras duras

- O front não calcula regra de negócio. Saldo, recorte de mês e agregação vêm da API; a UI só apresenta.
- Dinheiro chega do back como inteiro em centavos: formatar para exibir é a única conta que este app faz.
- Tipos de payload nunca se escrevem à mão: `bunx openapi-typescript@7 ../contracts/openapi.json -o src/api/contract.ts`. Pipeline e script `f:types` em `../docs/arquitetura/contrato.md`.
- Mude `/src/**` e rode `lint` + testes antes de dizer que está pronto.

## Leia antes de mexer

- Estado compartilhado, camada de API, roteamento: `../docs/arquitetura/`.
- Login, sessão, "estou logado?", para onde vai o 401: `../docs/arquitetura/autenticacao.md`. Não há
  token nem credencial a guardar: `GET /me` é o único estado de login.
- Qualquer número que apareça na tela: `../docs/regras-de-negocio/`.
