---
name: nestjs-feature
description: Adicione ou altere endpoints HTTP em uma aplicação NestJS - modules, controllers e services, validação de request (Zod ou outra biblioteca Standard Schema com @Body({ schema }), ou DTOs com class-validator), status codes, error response bodies, request IDs, versioning e Server-Sent Events. Use ao adicionar ou alterar endpoints em uma aplicação NestJS.
license: MIT
---

# Adicionando uma feature a uma aplicação NestJS

## Onde o código fica

- Controllers fazem só HTTP (params, uma chamada de service, status codes); services guardam as regras e não sabem nada de HTTP; repositories guardam as queries. Nunca retorne entidades ou rows do ORM: mapeie para um tipo de resposta.
- Um module por feature (`src/notes/` guarda o module, controller, service, repository, DTOs, policy e testes), nunca por camada. Exporte apenas o que outros injetam.
- Para ler a tabela de outra feature, registre o repository dela no seu próprio module (`TypeOrmModule.forFeature([Note])`, ou importe a tabela do Drizzle) em vez de importar o module da outra feature: é assim que começam as dependências circulares entre modules.
- Evite `@Global()`, sempre para feature modules; nada de `SharedModule` pega-tudo.
- Classes de DTO terminam em `Dto` (`CreateNoteDto`), uma por caso de uso (create, update, response).
- Nunca bloqueie o event loop: trabalho pesado de CPU vai para um queue worker ou `worker_threads`.

Todas as 49 convenções, com o que evitar: [references/structure.md](references/structure.md).

## O formato de uma feature

Escreva os arquivos diretamente; cada um é pequeno:

```typescript
// src/notes/notes.module.ts
@Module({ controllers: [NotesController], providers: [NotesService], exports: [NotesService] })
export class NotesModule {}

// src/notes/notes.controller.ts: HTTP only (params, status codes, which service call)
@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}
  @Get(':id') findOne(@Param('id', { schema: id }) noteId: number, @CurrentUser() user: User) { return this.notes.findOne(user.id, noteId); }
}

// src/notes/notes.service.ts: rules and data access; throws Nest exceptions (NotFoundException, ...)
@Injectable()
export class NotesService { ... }
```

Depois adicione `NotesModule` ao `imports` de `AppModule`. `exports` apenas o que outros modules injetam, e importe o module exportador onde ele é usado.

`npx nest g module|controller|service notes --no-spec` faz o mesmo registro se você preferir gerar; `nest g resource` adiciona stubs de CRUD e uma classe de entidade que você vai apagar em grande parte, então só compensa para um CRUD simples (passe `--type rest --crud`, ou ele pergunta).

**Quando não sobe:**
- `Nest can't resolve dependencies of the NotesService (?)`, com `?` no índice N: o N-ésimo parâmetro do construtor não é fornecido no escopo deste module. Adicione o provider a `providers`, ou faça `exports` dele no module de origem e importe esse module. O parâmetro aparece como `Function` ou `Object` quando foi importado com `import type` (metadata do decorator apagada): use um value import para toda classe injetada.
- Dois modules que se importam entre si: quebre o ciclo (leve o provider compartilhado para um terceiro module); `forwardRef(() => OtherModule)` é o último recurso.
- Um provider injetado por interface, ou um valor de configuração, precisa de um token: `{ provide: NOTES_REPO, useClass: SqlNotesRepository }` e `@Inject(NOTES_REPO)`.

**Modules e providers que sobem mas se comportam mal** (detalhes: [references/modules.md](references/modules.md)):
- Uma classe listada nos `providers` de dois modules são duas instâncias com estado separado. Liste-a uma vez, faça `export` dela, importe esse module.
- Chame o `forRoot()` de um module uma vez, no module raiz; feature modules importam `forFeature()` ou o próprio module.
- `Scope.REQUEST` se espalha: tudo que injeta um provider request-scoped vira request-scoped também (uma instância nova por request), os lifecycle hooks (`onModuleInit`, ...) nunca rodam neles, e um `@Cron()` numa classe assim nunca é agendado. (Num WebSocket gateway o escopo é a conexão, desde o Nest 12.) Para dados por request, leia-os do request ou de um context service (`AuthenticationContext`, `AsyncLocalStorage`) em vez disso.

**Onde o código roda**, por request: middleware → guards → interceptors (antes) → pipes → handler → interceptors (depois) → exception filters. Por isso um guard vê o body cru, sem validação, os erros de validação vêm depois da autenticação (um body inválido de um chamador anônimo é 401, não 400), e o mapeamento de resposta de um interceptor não se aplica a errors lançados (quem cuida deles são os filters). Os globais rodam antes dos de controller e, depois, dos de rota.

## Valide todo request body

Escolha um estilo por aplicação e vincule o pipe dele globalmente no `main.ts`. Se a app já tem um, mantenha.

**Zod (ou Valibot, ArkType): sem classes, o tipo é inferido.**

```typescript
// main.ts
app.useGlobalPipes(new StandardSchemaValidationPipe()); // from '@nestjs/common'

// notes.schemas.ts
export const createNoteSchema = z.object({ title: z.string().trim().min(1).max(200) });
export type CreateNote = z.infer<typeof createNoteSchema>;
export const updateNoteSchema = z.object({ title: z.string().trim().min(1).max(200), archived: z.boolean() }).partial();

// notes.controller.ts
@Post()
create(@Body({ schema: createNoteSchema }) body: CreateNote) { ... }

@Get(':id')
findOne(@Param('id', { schema: z.coerce.number().int().positive() }) id: number) { ... }
```

O pipe valida apenas parâmetros que declaram um `schema` e responde 400. `z.object()` remove chaves desconhecidas; `z.strictObject()` as rejeita. `.optional()` e `.partial()` aceitam um campo ausente, mas não `null`. Booleanos vindos de query strings: `z.stringbool()`, não `z.coerce.boolean()`, que transforma `"false"` em `true`.

**DTOs com class-validator**: `app.useGlobalPipes(new ValidationPipe({ whitelist: true }))`. `@IsOptional()` deixa `null` passar por todas as outras regras, então `{"title": null}` chega ao banco de dados: para um campo que pode ser omitido mas não preenchido com `null`, use `@ValidateIf((_, value) => value !== undefined)` no lugar. `PartialType()` de `@nestjs/mapped-types` também aplica `@IsOptional()`, a menos que você passe `{ skipNullProperties: false }`. Objetos e arrays aninhados só são validados com `@ValidateNested()` mais `@Type(() => Address)` do class-transformer; sem `@Type()` qualquer valor passa. Sem `whitelist: true`, campos não declarados chegam ao handler: um body espalhado numa entidade pode definir `ownerId` ou `role` (mass assignment). `whitelist: true` os remove, em silêncio, erros de digitação incluídos; `forbidNonWhitelisted: true` responde 400 em vez disso. (`z.object()` remove chaves desconhecidas por padrão.)

Detalhes e os dois estilos lado a lado: [references/validation.md](references/validation.md).

## Status codes e errors

- `@Post()` responde 201 e qualquer outro método 200. Um POST que não cria nada (sign-in, uma ação) precisa de `@HttpCode(200)`; um DELETE sem body, de `@HttpCode(204)`.
- Lance as exceções do Nest (`NotFoundException`, `ConflictException`, `ForbiddenException`, ...) de services ou controllers; qualquer outra coisa vira 500.
- Parâmetros de path e query são strings: `@Query('page') page: number` guarda `"1"`, então `page + 1` é `"11"`. Converta com um schema (`z.coerce.number()`), `ParseIntPipe`/`ParseFloatPipe`, ou `ValidationPipe({ transform: true })`.
- `ParseIntPipe` responde 400 para um id não numérico. Se o contrato pede 404 nesse caso, `new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND })`.
- O error body do Nest é `{ statusCode, message, error }`. Se o contrato fixa outro formato, adicione um exception filter global; ele passa a cobrir também os erros de validação e os 401 dos guards, que também são `HttpException`s. Veja [references/http.md](references/http.md).

## Rotas e respostas que surpreendem

- No adaptador Express (o padrão), a ordem das rotas importa: `@Get(':id')` declarado antes de `@Get('search')` responde `/search` com `id = 'search'`. Declare caminhos estáticos primeiro. Os adaptadores Node e Fastify casam por especificidade.
- Wildcards são nomeados desde o Nest 11 (Express 5): `files/{*path}` casa `/files/` e `/files/a/b` (`path` é um array de segmentos), `files/*path` exige ao menos um segmento; nenhum dos dois casa `/files` sozinho. Um `files/*` no estilo antigo ainda casa, mas registra `LegacyRouteConverter: Unsupported route path` no startup: use a forma nomeada.
- O Express 5 interpreta query strings de forma plana: `?filter[status]=done` gera a chave `filter[status]`, não `{ filter: { status } }`. `app.set('query parser', 'extended')` devolve os objetos aninhados.
- `ClassSerializerInterceptor` e `@Exclude()` removem campos apenas de instâncias de classe. Um objeto simples (o que a maioria dos ORMs e o Drizzle retorna) sai inteiro, hash de senha incluído. Mapeie para um tipo de resposta, ou retorne `new UserResponse(row)`.
- Um interceptor global que embrulha respostas (`map((data) => ({ data }))`) embrulha também cada evento SSE e cada chunk em streaming: deixe essas rotas de fora.
- `@Catch()` sem argumento pega `HttpException` também: um filter pega-tudo que sempre responde 500 transforma cada 400, 401 e 404 em 500. Trate `HttpException` primeiro (como faz o filter em `references/http.md`), ou estenda `BaseExceptionFilter` e chame `super.catch()` para o que você não tratar.
- Num guard, `reflector.get(KEY, context.getHandler())` não vê metadata definida na classe do controller: `reflector.getAllAndOverride(KEY, [context.getHandler(), context.getClass()])` lê as duas, a do handler primeiro.
- `CacheInterceptor` indexa respostas por URL: numa rota que responde por usuário, o próximo usuário recebe a resposta do primeiro. Sobrescreva `trackBy()` para incluir o usuário, ou não guarde cache dessas rotas.
- `app.useGlobalFilters(new X())`, `useGlobalPipes`, `useGlobalGuards` recebem instâncias criadas fora do container: sem injeção de dependências, e o testing module não as enxerga. Registre-as como providers `APP_FILTER`/`APP_PIPE`/`APP_GUARD` quando precisarem de services.
- CORS com cookies ou `Authorization` vindos do navegador precisa de `credentials: true` e de uma lista de origins; `origin: true` reflete qualquer origin, o que deixa qualquer site chamar a API como o usuário.

## Server-Sent Events

`@Sse('events')` num handler que retorna um `Observable<MessageEvent>`; libere os recursos por cliente em `finalize()`, que roda quando o cliente desconecta. Os guards rodam uma vez, quando o stream abre: um stream mantém seu usuário mesmo depois de o token, a API key ou a sessão serem revogados, ou de o usuário ser excluído. Encerre-o nesses casos: guarde o id da credencial de cada stream aberto e complete aquele stream (`takeUntil(revoked$)`) quando a credencial for revogada. É fácil de deixar passar. Exemplo em [references/http.md](references/http.md).

## Questões HTTP transversais

Request IDs, um prefixo global com exceções, versioning de API, limites de tamanho de body, raw bodies para assinaturas de webhook, headers de resposta, `@Res()` sem perder interceptors: [references/http.md](references/http.md).

## Antes de terminar

Faça o build (`npm run build`), suba a app na porta que você recebeu, teste as novas rotas com `curl`, incluindo um body inválido, um recurso inexistente e uma chamada sem autenticação, e depois pare o servidor pelo PID.
