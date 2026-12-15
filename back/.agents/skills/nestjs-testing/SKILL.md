---
name: nestjs-testing
description: Testes unitários, de serviço e end-to-end para uma aplicação NestJS com @nestjs/testing - Test.createTestingModule, mock e override de providers e guards globais, Supertest contra o app real, login de usuários de teste, SSE, databases de teste, Vitest em projetos ESM (Jest em projetos CommonJS). Use ao escrever, rodar ou corrigir testes em uma aplicação NestJS.
license: MIT
---

# Testando uma aplicação NestJS

Docs: https://docs.nestjs.com/fundamentals/testing.md. Receitas, cada uma executada com Vitest na configuração do scaffold: [references/testing.md](references/testing.md).

**Escopo primeiro.** Quando a tarefa disser como testar, faça exatamente isso. Quando não disser nada, cubra o comportamento que você alterou com testes focados (um teste unitário para uma policy ou uma regra de serviço, um teste e2e por rota nova e seu principal erro) em vez de suítes e2e amplas, e verifique o resto rodando o app.

## Escolha o nível

| O quê | Como | Velocidade |
| --- | --- | --- |
| Uma policy, uma função pura, um mapper | `new NotePolicy(fakeQuotas)`: sem Nest nenhum | ms |
| As regras de um serviço | `Test.createTestingModule({ providers: [NotesService, { provide: NotesRepository, useValue: { findById: vi.fn() } }] })` | ms |
| Um serviço com as policies reais | o acima mais `imports: [AuthorizationModule.forRoot()]` e um stub de `AuthenticationContext` | ms |
| Uma rota como os clientes a veem | `imports: [AppModule]`, Supertest em `app.getHttpServer()`, um database novo | centenas de ms |

## Runner

- Projetos vindos do `nest new` são ESM com **Vitest** (`globals: true`): `npm test` roda `src/**/*.spec.ts`, `npm run test:e2e` roda `test/**/*.e2e-spec.ts`. Os mocks são `vi.fn()`/`vi.spyOn()`; imports relativos terminam em `.js`. Um arquivo: `npx vitest run src/notes/notes.service.spec.ts`; um teste: adicione `-t "name"`.
- Projetos CommonJS usam Jest (`jest.fn()`). Siga o `package.json` do projeto.

## Regras que economizam tempo de depuração

- **O app de testes não executa `main.ts`.** Pipes, filters, prefixos e versioning definidos ali ficam de fora nos testes: coloque-os em um único `configureApp(app)` chamado tanto pelo `main.ts` quanto pelos testes, ou registre-os como providers `APP_PIPE`/`APP_FILTER`.
- **As opções do module são lidas quando o arquivo do module é importado.** Defina as variáveis de ambiente (caminho do database, segredos) no `test.env` da configuração do Vitest, ou importe o `AppModule` dinamicamente depois de defini-las.
- **Uma guard global registrada com `useClass` não pode ser substituída nos testes.** Nem `.overrideGuard(ThrottlerGuard)` nem `.overrideProvider(ThrottlerGuard)` alcançam `{ provide: APP_GUARD, useClass: ThrottlerGuard }` (verificado). Registre-a como `ThrottlerGuard` mais `{ provide: APP_GUARD, useExisting: ThrottlerGuard }`, e então `.overrideProvider(ThrottlerGuard).useValue({ canActivate: () => true })` funciona. Ou mantenha a guard e dê aos testes um limite que eles não vão atingir.
- **Faça login de usuários de forma barata.** Sobrescreva o `PasswordHasher` com `new PasswordHasher({ logN: 10 })` (o padrão custa ~0,3 s e 128 MiB por hash); gere um token bearer com `app.get(TokenService).issue(user.id)`; rode código de serviço como um usuário com `app.get(AuthenticationContext).run({ user }, fn)`. Mantenha um teste que faz login pela rota real.
- **Um database por arquivo de teste.** O Vitest roda arquivos em paralelo: um arquivo ou schema SQLite compartilhado faz com que interfiram entre si. Crie um arquivo temporário (ou schema) por arquivo, aplique as migrations e apague-o depois.
- **Sem portas, sem sobras.** `await app.init()` e `request(app.getHttpServer())` não precisam de porta; `afterAll(() => app.close())` fecha conexões e timers. Não deixe nenhum server ou watcher rodando ao terminar.
- **Código dependente de tempo** (lembretes, expiração, janelas de rate): injete um relógio ou o delay, em vez de dormir nos testes.
- **Teste o que o cliente vê** nos testes e2e: status codes, bodies, headers. Afirme o status exato que o contrato especifica (`expect(201)` em um create, `expect(200)` em um login), o que também pega o 201 padrão do `@Post()`.

## Quando os testes não iniciam

- `Nest can't resolve dependencies of NotesService (?)` em um teste unitário: falta um provider no testing module. Adicione um stub `useValue` para ele, ou `useMocker(() => ({}))` para tudo que estiver faltando.
- O app funciona, mas o módulo de testes não: algo está registrado apenas no `main.ts` (veja acima), ou as variáveis de ambiente são lidas antes de os testes as definirem.
