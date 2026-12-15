# Modules, providers e escopos

Documentação: https://docs.nestjs.com/modules.md, https://docs.nestjs.com/fundamentals/custom-providers.md, https://docs.nestjs.com/fundamentals/injection-scopes.md, https://docs.nestjs.com/faq/common-errors.md. Cada comportamento marcado como "verificado" foi executado no Nest 12.5.

## Uma instância por module que o lista

```typescript
@Module({ providers: [Counter, A], exports: [A] }) class ModA {}
@Module({ providers: [Counter, B], exports: [B] }) class ModB {}
// A and B get two different Counter instances: state set through one isn't seen by the other (checked).
```

Compartilhe um provider listando-o em um único module, exportando-o e importando esse module onde ele é injetado:

```typescript
@Module({ providers: [Counter], exports: [Counter] }) class CounterModule {}
@Module({ imports: [CounterModule], providers: [A], exports: [A] }) class ModA {}
```

`@Global()` torna os exports de um module injetáveis em qualquer lugar sem importá-lo. Deixe isso para infraestrutura de toda a aplicação (config, banco de dados, logging); um feature module global esconde quem depende de quê.

## Dynamic modules

`XModule.forRoot(options)` configura um pacote uma vez, no module raiz; `XModule.forFeature(...)` (repositórios TypeORM, por exemplo) ou um import simples dão aos feature modules o que eles precisam. Use `forRootAsync({ imports: [ConfigModule], inject: [ConfigService], useFactory: (config) => ({...}) })` quando as opções vêm da configuração; `forRoot({...})` avalia o argumento quando o arquivo é importado.

## Tokens para o que não são classes

```typescript
export const NOTES_REPOSITORY = Symbol('NOTES_REPOSITORY');

@Module({
  providers: [
    { provide: NOTES_REPOSITORY, useClass: SqlNotesRepository }, // or useValue / useFactory
    NotesService,
  ],
})
export class NotesModule {}

@Injectable()
export class NotesService {
  constructor(@Inject(NOTES_REPOSITORY) private readonly repository: NotesRepository) {} // NotesRepository: an interface
}
```

Uma interface ou type alias não existe em tempo de execução, então injetar uma sem `@Inject(token)` faz a aplicação falhar no startup com `?` no índice daquele parâmetro.

## `import type` e injeção de dependência

O Nest lê os tipos dos parâmetros do construtor a partir da metadata dos decorators em tempo de execução. `import type { NotesService }` apaga isso, e a app para com `Nest can't resolve dependencies of the NotesController (?). Please make sure that the argument Function at index [0] ...` (verificado). Use um value import para toda classe que você injeta, e desative auto-fixes (`consistent-type-imports`) que os reescrevam.

O inverso também vale sob `isolatedModules` (o padrão do scaffold): um tipo usado apenas numa assinatura decorada, como `Request` do express ou `RawBodyRequest`, deve ser importado com `import type`, ou o `tsc` para com TS1272 (verificado).

## Escopos

- Providers são singletons por padrão: uma instância para a app, criada no startup. Mantenha dados por request fora dos campos deles.
- `@Injectable({ scope: Scope.REQUEST })` cria uma instância por request, e o escopo sobe pela cadeia: todo provider e controller que o injeta vira request-scoped também, com uma instância por request para a cadeia inteira.
- Lifecycle hooks (`onModuleInit`, `onApplicationBootstrap`, `onModuleDestroy`, ...) nunca são chamados em classes request-scoped (verificado: 0 chamadas).
- Um método `@Cron()`, `@Interval()` ou `@Timeout()` numa classe que depende de um provider request-scoped nunca é agendado: o `@nestjs/schedule` só agenda classes cuja árvore de dependências é estática, e registra um aviso para as demais.
- WebSocket gateways (Nest 12+) podem depender de providers request-scoped: o escopo passa a ser a conexão, uma instância por socket conectado, então podem guardar estado por conexão (docs: `/websockets/gateways`, "Request-scoped gateways").
- Para "quem está chamando" dentro de services, injete um contexto em vez de um provider request-scoped: `AuthenticationContext` de `@nestjs/authentication`, ou `AsyncLocalStorage` (`nestjs-cls`, docs: `/recipes/async-local-storage`).

## Dependências circulares

Dois modules que se importam entre si, ou dois providers que se injetam entre si, falham no startup ou injetam `undefined`. Mova o que ambos precisam para um terceiro module. `forwardRef(() => OtherModule)` nos dois lados funciona, mas esconde um problema de design e faz a ordem de inicialização importar.

## Trabalho de startup

- `onModuleInit()`: depois que os providers do module são criados; `onApplicationBootstrap()`: depois que todo module é inicializado. Ambos podem ser `async`, e o Nest espera por eles antes de começar a escutar.
- Trabalho que precisa de um provider de outro module já pronto vai em `onApplicationBootstrap()`.
- Uma factory async (`useFactory: async () => ...`) atrasa tudo que a injeta até ela resolver: o lugar certo para "conectar, depois migrar".
