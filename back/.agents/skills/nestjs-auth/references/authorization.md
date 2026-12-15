# Receitas de @nestjs/authorization

Tutorial e referência: https://docs.nestjs.com/security/authorization.md. Tudo marcado como "verificado" rodou no Nest 12.5.1 com `@nestjs/authorization` 0.1.4 e `@nestjs/authentication` 0.1.6.

Conteúdo: registro, policies, `before()`, policies com services, checagens de rota, checagens de registro nos services, 401 ou 403, erros e eventos, outra autenticação, testes, produção.

## Registro

```typescript
@Module({
  imports: [
    AuthenticationModule.forRoot({ ... }), // first: its guard sets the user that authorization reads
    AuthorizationModule.forRoot(),          // global module + global guard
    NotesModule,
  ],
})
export class AppModule {}
```

- Guards globais rodam na ordem em que os módulos são lidos. Com `AuthenticationModule` em segundo, o app se recusa a subir.
- **Negar por padrão** (verificado): um handler sem `@Can()`, `@Can.Anyone()` ou `@Public()` responde 403 a um usuário autenticado (401 a um convidado), e o log de inicialização lista cada um desses handlers: `AuthorizationGuard denies every call to AuthController.me, ...: they declare no check`. Leia essa linha depois de adicionar o módulo: é a lista de rotas que você acabou de fechar.

## Policies

```typescript
import { Policy, type PolicyBefore } from '@nestjs/authorization';

@Policy()
export class NotePolicy implements PolicyBefore<User> {
  constructor(private readonly quotas: QuotaService) {} // a policy is a provider: it can inject services

  // Runs ahead of every ability of this policy, on routes and in services alike.
  before(user: User | null) {
    if (user?.role === 'admin') return true; // true allows, false denies, nothing lets the ability decide
  }

  // Route abilities: the guard has no record, and may have a guest (null).
  create(user: User | null) {
    return !!user;
  }

  // Record abilities: called from the service with the record.
  edit(user: User, note: Note) {
    return note.ownerId === user.id;
  }

  // Abilities may be async; guard, authorize() and can() await them.
  async createMore(user: User, current: number) {
    return current < (await this.quotas.maxNotesFor(user));
  }
}
```

- O primeiro parâmetro de uma ability é o usuário; ela devolve `boolean` ou `Promise<boolean>`, e somente um `true` literal permite.
- Registre a policy em `providers` do módulo da feature, junto com os services que ela injeta; `@Policy()` a torna injetável e o módulo a encontra em qualquer lugar.
- Policies precisam ser singletons: uma policy request-scoped, ou que dependa de um provider request-scoped, lança erro na inicialização. Passe fatos de cada requisição como argumentos.
- `before()` pula toda ability da própria policy, inclusive regras que deveriam valer para admins também ("ninguém estorna um pedido já enviado"). Para esses casos, confira o nome da ability que `before()` recebe, ou mantenha-as numa policy sem atalho.
- Verificado: com o `before()` acima, um admin cria acima da cota (`createMore` nunca roda) e edita notas de outros usuários; um usuário acima da cota recebe 403.

## Checagens de rota

```typescript
@Controller('notes')
export class NotesController {
  @Post()
  @Can(NotePolicy, 'create') // the guard calls create(user) before the handler
  create(@Body({ schema: createNoteSchema }) body: CreateNote) { ... }

  @Get()
  @Can.Anyone() // anyone authentication lets through; the service decides what each caller sees
  list() { ... }

  // viewNotesOf(user: User | null, userId: string) in the policy: the third argument supplies userId
  @Get('users/:userId/notes')
  @Can(NotePolicy, 'viewNotesOf', (context) => [context.switchToHttp().getRequest().params.userId])
  listFor(@Param('userId') userId: string) { ... }
}
```

- `@Can()` é verificado por tipos: uma ability escrita errado, ou uma que precisa de um registro, não compila numa rota.
- A função de argumentos roda no guard, antes dos pipes: params são strings cruas. Passe ids, não registros (carregar o registro no guard o carrega duas vezes e responde 403 antes de o handler poder responder 404).
- `@Can()` na classe vale para todo método; `@Can.Anyone()` ou `@Public()` num método o libera ali.

## Checagens de registro nos services

```typescript
@Injectable()
export class NotesService {
  constructor(private readonly authorization: AuthorizationService, private readonly context: AuthenticationContext) {}

  async edit(id: string, changes: UpdateNote) {
    const user = this.context.requireUser();
    const note = await this.repository.findById(id);
    if (!note) throw new NotFoundException();                          // 404 first
    await this.authorization.authorize(NotePolicy, 'edit', user, note); // 403 (401 for a guest) when denied
    return this.repository.update(id, changes);
  }

  async list() {
    const user = this.context.requireUser();
    const notes = await this.repository.findVisibleTo(user); // filter in the query, not by checking every row
    return Promise.all(notes.map(async (note) => ({ ...note, canEdit: await this.authorization.can(NotePolicy, 'edit', user, note) })));
  }
}
```

- `authorize()` lança em caso de negação; `can()` resolve para `true` ou `false` e nunca lança. Verificado: os flags de `can()` saem por linha (`one:true`, `admin0:false`).
- Cada flag de `can()` executa a ability uma vez por linha, trabalho assíncrono incluso: coloque em cache por requisição as buscas lentas (limites, planos).
- Reconfira o estado na hora de escrever: duas requisições podem passar juntas no `authorize()` de um pedido `paid`. Faça a escrita ser condicional (`UPDATE ... WHERE status = 'paid'`).
- Onde a existência é sensível (ids sequenciais, registros de outros usuários), responda 404 em vez de 403: restrinja a consulta pelo dono, para que o registro de outra pessoa simplesmente não seja encontrado.

## 401 ou 403

| Chamador | Status | De |
| --- | --- | --- |
| Sem credenciais ou com credenciais inválidas numa rota que exige usuário | 401 (`WWW-Authenticate`) | autenticação, antes de qualquer policy |
| Convidado numa rota opcional, e a policy nega `null` | 401 | autorização: fazer sign-in pode mudar a resposta |
| Usuário autenticado, e a policy nega | 403 | autorização |

## Erros e eventos

- `authorize()` lança `AuthorizationError` (`reason: 'unauthenticated' | 'forbidden'`, `status`, `policy`, `ability`). Ao sair de um handler, ele vira `UnauthorizedException`/`ForbiddenException`, então um exception filter global o modela. Lançado num guard ou middleware seu, ele não é mapeado e vira um 500: use `can()` nesses casos.
- O corpo do 403 não nomeia a ability. Para saber qual checagem negou quem, assine `AuthorizationEvents.events$` (verificado: `forbidden:NotePolicy.createMore`, `forbidden:NotePolicy.administer`; convidados barrados na autenticação não emitem nada aqui). Um `can()` que devolve `false` não é negação e não emite nada.

```typescript
@Injectable()
export class DenialLog implements OnModuleInit {
  private readonly logger = new Logger(DenialLog.name);
  constructor(private readonly events: AuthorizationEvents) {}
  onModuleInit() {
    this.events.events$.subscribe((e) => this.logger.warn('Denied', { policy: e.policy, ability: e.ability, reason: e.reason, userId: (e.user as User | null)?.id }));
  }
}
```

## Outra autenticação

- O guard lê o usuário de `request.user` (e dos equivalentes para WebSockets, microsserviços e GraphQL). Com outro guard de autenticação (o `AuthGuard()` do Passport, um seu), registre-o como `APP_GUARD` num módulo importado antes de `AuthorizationModule`, nunca com `app.useGlobalGuards()` (esses rodam depois de todo `APP_GUARD`); ali a checagem de ordem só compara nomes de classes, então ela registra um aviso em vez de recusar subir.
- Usuário obtido de outro lugar: `AuthorizationModule.forRoot({ getUser: (context) => ... })`. Autenticação com `@UseGuards()` por rota: `forRoot({ globalGuard: false })` e `@UseGuards(MyAuthGuard, AuthorizationGuard)`.

## Testes

```typescript
// Unit: a policy is a plain class. Calling an ability directly skips before(); test before() on its own.
const quotas = new QuotaService();
const policy = new NotePolicy(quotas);
vi.spyOn(quotas, 'maxNotesFor').mockResolvedValue(1);
expect(await policy.createMore(alice, 0)).toBe(true);
expect(await policy.createMore(alice, 1)).toBe(false);
expect(policy.before({ ...alice, role: 'admin' })).toBe(true);

// Service: the real policy and module, no HTTP. A denial stays an AuthorizationError outside a handler.
const moduleRef = await Test.createTestingModule({
  imports: [AuthorizationModule.forRoot()],
  providers: [
    NotesService,
    NotePolicy,
    { provide: QuotaService, useValue: { maxNotesFor: vi.fn().mockResolvedValue(0) } },
    { provide: AuthenticationContext, useValue: { requireUser: () => alice } },
  ],
}).compile();
await expect(moduleRef.get(NotesService).create('x')).rejects.toMatchObject({ reason: 'forbidden', ability: 'createMore' });
```

Verificado com Vitest na configuração do scaffold. De ponta a ponta, faça sign-in pela rota real e confira uma requisição permitida e uma negada por regra; `.overrideProvider(NotePolicy).useValue(...)` substitui uma policy em todos os lugares de uma vez.

## Produção

- Reveja cada `@Can.Anyone()`: ele abre a rota para todos que a autenticação deixar passar, então o service dela precisa autorizar.
- Não guarde respostas em cache por URL em rotas que fazem checagens de registro: `CacheInterceptor` responde antes do handler e serviria o registro de um usuário para outro sem consultar a policy.
- Apps híbridos: `connectMicroservice(..., { inheritAppConfig: true })`, ou então `@Can()` em message handlers não é aplicado.
- Coloque as checagens de registro nos services, não nos controllers, para que handlers HTTP, resolvers e workers de fila as compartilhem.
