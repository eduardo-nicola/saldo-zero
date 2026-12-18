# Arquitetura

Este diretório contém documentação de arquitetura do sistema.

## Índice

- [Tests](./tests.md) — hierarquia de testes (E2E vs unitários)
- [Nomenclatura](./nomenclatura.md) — idioma dos identificadores, nomes de arquivos, testes, ADRs
- [Contrato](./contrato.md) — pipeline OpenAPI: onde nasce, como regerar, como o front consome
- [Autenticação](./autenticacao.md) — as quatro rotas, o cookie de sessão e o que o front faz com o 401
- Decisões registradas: `docs/adr/` — [001 escolha de banco e ORM](../adr/001-escolha-de-banco-e-orm.md),
  [002 contrato back ↔ front](../adr/002-contrato-back-front.md),
  [003 autenticação](../adr/003-autenticacao.md),
  [004 stack do front](../adr/004-stack-do-front.md)

### `back/`

- [Env](./back/env.md) — variáveis de ambiente do backend, schema e defaults
- [Banco](./back/banco.md) — DER do esqueleto, os seis números e de onde leem, índices
- [URLs](./back/urls.md) — tabela de URLs por `APP_MODE` e o `UrlService` que resolve

## Por onde começar

- **Regras compartilhadas** (válidas para `back/` e `front/`): neste diretório (`docs/arquitetura/`)
- **Regras específicas de app**: `docs/arquitetura/back/` ou `docs/arquitetura/front/`

## Estrutura

- `docs/arquitetura/` — regras arquitetônicas compartilhadas entre apps
- `docs/arquitetura/back/` — regras específicas do backend (NestJS)
- `docs/arquitetura/front/` — regras específicas do frontend (SPA)
