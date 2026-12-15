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
