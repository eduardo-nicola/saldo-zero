# Nomenclatura

## Arquivos `.md` (documentação)

- **Idioma**: português brasileiro
- **Separador**: hífen (`-`)
- **Extensão**: `.md` (maiúsculo)
- **Índices e guias**: `INDEX.md`, `AGENTS.md` (maiúsculo)

**Exemplos**:
- `docs/regras-de-negocio/nomenclatura.md`
- `docs/arquitetura/tests.md`
- `docs/adr/001-estrutura-de-banco.md`
- `docs/adr/002-fluxo-de-autenticacao.md`

## Arquivos de código

- **Idioma**: inglês
- **Separador**: hífen (`-`) ou ponto (`.`) dependendo da convenção da camada

**Exemplos**:
- `back/src/modules/transacao/transacao.entity.ts`
- `front/src/components/transaction-card.tsx`
- `back/src/modules/categoria/categoria.controller.ts`

## Imports (`back/`)

- **Aliases** declarados em `back/tsconfig.json`: `@/*` → `./src/*`, `@config/*` →
  `./src/config/*`, `@env/*` → `./src/config/env/*`. Import relativo dentro de `src/` continua
  terminando em `.js` (ESM).
- **Sem `baseUrl`**: o TS 6 o deprecia (`TS5101`) e o lint tipo-aware do projeto recusa caminho
  não-relativo em `paths`. Escreva `"./src/*"`, não `"src/*"`.
- **Onde resolve**: o Bun lê `paths` do `tsconfig.json` e resolve os aliases em `src/` (`bun run
  src/main.ts` funciona); o `nest build` os reescreve como caminho relativo no `dist/`, então
  `node dist/main` também resolve sem loader. O que não resolve é `node` sozinho apontando para um
  `.ts` em `src/`: rode os scripts do app (`dev`, `build` + `prod`, `test`, `test:e2e`).

## Arquivos de teste

- **Idioma das descrições**: português brasileiro
- **Convenção de nome**: `*.spec.ts`, `*.int-spec.ts`, `*.e2e-spec.ts`

**Suffixos**:
- `.spec.ts` — testes unitários
- `.int-spec.ts` — testes de integração
- `.e2e-spec.ts` — testes end-to-end

**Exemplos**:
- `transacao.service.spec.ts`
- `transacao.controller.int-spec.ts`
- `transacao.api.e2e-spec.ts`

**Descrições de testes (em PT-BR)**:
```typescript
it('deve criar uma transação com sucesso', async () => {
  // ...
});

it('não deve criar transação com valor negativo', async () => {
  // ...
});
```

## ADRs

- **Prefixo**: numeração com 3 dígitos seguida de hífen
- **Formato**: `000-nome-do-adr.md`
- **Local**: `docs/adr/`

**Exemplos**:
- `docs/adr/001-escolha-de-orm.md`
- `docs/adr/002-estrutura-de-diretorios.md`
