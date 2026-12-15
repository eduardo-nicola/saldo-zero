# Detalhes de HTTP

Documentação: https://docs.nestjs.com/controllers.md, https://docs.nestjs.com/exception-filters.md, https://docs.nestjs.com/interceptors.md, https://docs.nestjs.com/http/versioning.md, https://docs.nestjs.com/faq/raw-body.md, https://docs.nestjs.com/http/server-sent-events.md

Os trechos desta página foram executados no Nest 12.5 com o adaptador Express.

## Status codes

```typescript
@Post('login')
@HttpCode(200) // @Post() defaults to 201 Created
login(@Body({ schema: credentialsSchema }) body: Credentials) { ... }

@Delete(':id')
@HttpCode(204) // no body
remove(@Param('id', { schema: id }) noteId: number) { return this.notes.remove(noteId); }
```

Para um status decidido em tempo de execução, injete a resposta com passthrough, assim o Nest continua serializando o valor de retorno: `@Res({ passthrough: true }) res: Response` e `res.status(202)`.

## Errors

Lance as exceções embutidas (`BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException`, `UnprocessableEntityException`, `HttpException` para qualquer outro código). O Nest as responde como `{ "statusCode": 404, "message": "...", "error": "Not Found" }`; qualquer outro error lançado é um 500 com `"Internal server error"`.

Quando o contrato da API fixa um error body diferente, mapeie cada `HttpException` num único filter global. Os pipes de validação e os guards (inclusive os de `@nestjs/authentication` e os de `@nestjs/throttler`) lançam `HttpException`s, então estão cobertos:

```typescript
// src/common/http-error.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'string' ? body : [(body as { message?: string | string[] }).message ?? exception.message].flat().join('; ');
      res.status(exception.getStatus()).json({ code: exception.getStatus(), detail: message }); // the contract's shape
      return;
    }
    this.logger.error(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ code: 500, detail: 'Internal server error' });
  }
}

// main.ts
app.useGlobalFilters(new HttpErrorFilter());
```

Headers de resposta definidos por quem lança (por exemplo `WWW-Authenticate` do guard de autenticação, `Retry-After` do throttler) já estão na resposta quando o filter roda, então são preservados.

Este filter é para o adaptador Express (o padrão). No Fastify, use `res.status(...).send(...)` com `FastifyReply`, ou o `httpAdapter.reply()` do `HttpAdapterHost` para os dois.

Um body JSON impossível de interpretar é um 400 do body parser, que chega ao filter como `BadRequestException`.

## Opções de bootstrap que mudam o comportamento HTTP

```typescript
// main.ts
import type { NestExpressApplication } from '@nestjs/platform-express';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  rawBody: true, // keeps req.rawBody (a Buffer) for webhook signature checks
});
app.useBodyParser('json', { limit: '100kb' }); // larger bodies: 413
app.setGlobalPrefix('api', { exclude: ['health'] }); // /api/notes, but /health stays at the root
app.enableVersioning({ type: VersioningType.URI, defaultVersion: ['1', VERSION_NEUTRAL] }); // /api/v1/notes and /api/notes
app.set('trust proxy', 1); // Express: behind one proxy, req.ip is the client's address, not the proxy's
await app.listen(process.env.PORT ?? 3000);
```

- `setGlobalPrefix()` muda toda rota de controller, health checks incluídos, a menos que você os `exclude`; probes e balanceadores de carga passam a receber 404. `SwaggerModule.setup()` não recebe o prefixo a menos que você passe `useGlobalPrefix: true`.
- O limite de body JSON é 100 kB por padrão no Express. Aumente-o por necessidade, não globalmente para megabytes.
- Verifique a assinatura de um webhook sobre `req.rawBody` (`@Req() req: RawBodyRequest<Request>`, com `import type { RawBodyRequest }`), nunca sobre `JSON.stringify(body)`, que não são os bytes que o remetente assinou.
- No adaptador Node, estas são opções do construtor: `new NodeAdapter({ trustProxy: 'loopback' })` (uma lista de nomes ou endereços, sem contagem de hops), `querystringParser`, `maxParamLength`; `useBodyParser()` funciona igual (verificado). Fastify: `new FastifyAdapter({ trustProxy: true })`.
- Sem `trust proxy`, todo cliente atrás de um balanceador de carga tem o IP do proxy, então limites de taxa por IP e logs juntam todo mundo. Confie apenas nos hops que você realmente tem.

## Request IDs

```typescript
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const incoming = req.header('x-request-id');
    const id = incoming && /^[\w.-]{1,128}$/.test(incoming) ? incoming : randomUUID();
    res.setHeader('X-Request-Id', id);
    return next.handle();
  }
}
// AppModule providers: { provide: APP_INTERCEPTOR, useClass: RequestIdInterceptor }
```

- Valide um id recebido antes de devolvê-lo na resposta (tamanho, caracteres): ele vai parar em logs e headers de resposta.
- Um interceptor roda depois dos guards, então um request que um guard recusa (401, 403, 429) não recebe o header dele. Se toda resposta precisar carregar um, defina-o em middleware (`app.use((req, res, next) => { ...; next(); })` no `main.ts`), que roda antes.
- O NestJS Observe adota um `x-request-id` recebido bem-formado como trace id e o grava nas linhas de log (`nestjs-production`).

## Lendo o request

- `@Param('id')`, `@Query('cursor')`, `@Body()`, `@Headers('x-tenant-id')`, `@Ip()`: cada um com um `{ schema }` opcional ou pipes.
- Um seu: `export const TenantId = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().headers['x-tenant-id'])`, usado como `@TenantId({ schema: z.uuid() }) tenantId: string`.
- Evite `@Res()` sem `passthrough: true`: você passa a ser dono da resposta inteira, e interceptors, `@HttpCode()` e serialização deixam de se aplicar àquela rota.

## Headers de resposta

`@Header('Cache-Control', 'no-store')` para os estáticos; os dinâmicos por `@Res({ passthrough: true }) res` e `res.setHeader(...)`, ou um interceptor. Headers definidos antes de uma exceção ser lançada sobrevivem a ela (`WWW-Authenticate` do guard, `Retry-After` do throttler).

## Listagens

Pagines por cursor, não por offset: `WHERE id > :cursor ORDER BY id LIMIT :limit + 1`. A linha extra diz se existe próxima página sem um `COUNT(*)`, e inserções não deslocam páginas (`nestjs-data` tem a query). Limite o `limit` no schema (`z.coerce.number().int().min(1).max(100).default(20)`), e retorne o próximo cursor (`{ items, nextCursor }`) ou um header `Link`, conforme o contrato definir.

## Surpresas de roteamento e serialização (verificado)

- Wildcards nomeados (Nest 11+, Express 5): com `@Get('files/{*path}')`, `/files/` e `/files/a/b` casam (`path` é `['a', 'b']`) e `/files` dá 404; com `@Get('docs/*path')`, `/docs/a` casa e `/docs/` e `/docs` dão 404.
- Query strings: `?filter[status]=done` chega como `{ "filter[status]": "done" }`; depois de `app.set('query parser', 'extended')`, como `{ "filter": { "status": "done" } }`.

- Adaptador Express: `@Get(':id')` declarado antes de `@Get('search')` no mesmo controller: `GET /notes/search` cai em `findOne` com `id = 'search'`. Caminhos estáticos primeiro. Adaptador Node, mesmo controller: `/notes/search` cai em `search`, porque casa por especificidade (ambos verificados).
- `ClassSerializerInterceptor` + `@Exclude() passwordHash` numa classe de entidade: uma instância retornada sai como `{"id":1,"email":"a@x.io"}`, mas um objeto simples com os mesmos campos sai com `passwordHash`. Rows do Drizzle e a maioria dos resultados de query são objetos simples.
- Um interceptor fazendo `map((data) => ({ data }))` transforma um evento SSE `{ data: { hello: 1 } }` em `data: {"data":{"hello":1}}`, com o `type` e o `id` do evento enterrados lá dentro. Deixe rotas `@Sse()` e de streaming de fora dos interceptors que embrulham a resposta.

## Ids que não são números

`ParseIntPipe` e `z.coerce.number()` respondem 400 para `/notes/abc`. Quando o contrato trata um id assim como "not found", dê esse status ao pipe (verificado: `/items/abc` responde 404, `/items/7` devolve o número 7):

```typescript
@Get(':id')
findOne(@Param('id', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND })) id: number) { ... }
```

Ou faça você mesmo o parse, por exemplo para rejeitar também valores acima de `Number.MAX_SAFE_INTEGER`:

```typescript
@Get(':id')
findOne(@Param('id') raw: string) {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id)) throw new NotFoundException('Note not found');
  return this.notes.findOne(id);
}
```

## Server-Sent Events

```typescript
import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Observable, finalize, map } from 'rxjs';

@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Sse('events')
  stream(@CurrentUser() user: User): Observable<MessageEvent> {
    return this.events.forUser(user.id).pipe(
      map((e): MessageEvent => ({ type: e.type, data: e.payload })), // event name; data is a string or an object
      finalize(() => this.events.release(user.id)), // runs on disconnect too
    );
  }
}
```

- Um `EventsService` com um `Subject` por usuário (ou um único `Subject` filtrado por id de usuário) basta dentro de um processo; entre instâncias, use Redis pub/sub ou uma fila.
- Guards e o usuário são resolvidos uma vez, quando o stream abre. Um token, key ou sessão revogados, ou um usuário excluído, continua recebendo eventos até o stream ser completado: veja "Encerrando streams na revogação" abaixo.
- Para enviar um primeiro evento de imediato (alguns clientes esperam por um), comece o observable com ele: `startWith({ type: 'ready', data: {} })`.
- Para comentários de keep-alive ou controle total dos bytes, um handler também pode retornar um `ReadableStream` web ou um generator assíncrono: https://docs.nestjs.com/http/streaming-responses.md
- Encerrar com streams abertos: o servidor HTTP espera as conexões abertas, então com um stream aberto o `SIGTERM` não para a app (verificado no Nest 12.5: ainda rodando 5 s depois). Complete os streams em `beforeApplicationShutdown()`, que roda antes de o servidor fechar (com `app.enableShutdownHooks()`); então ela sai na hora. `NestFactory.create(AppModule, { forceCloseConnections: true })` é a alternativa bruta.

## Encerrando streams na revogação

```typescript
@Injectable()
export class StreamRevocations {
  private readonly revoked = new Subject<string>();
  /** Emits when `credentialId` is revoked. */
  until(credentialId: string) {
    return this.revoked.pipe(filter((id) => id === credentialId));
  }
  revoke(credentialId: string) {
    this.revoked.next(credentialId);
  }
}

// in the SSE handler: the response ends when this key (or session, or user) is revoked
return this.events.forUser(user.id).pipe(
  map((e): MessageEvent => ({ type: e.type, data: e.payload })),
  takeUntil(this.revocations.until(keyId)),
  finalize(() => this.events.release(user.id)),
);

// wherever the credential is revoked: API key deleted, session ended, user deleted
this.revocations.revoke(keyId);
```

Verificado: depois do `DELETE`, a resposta aberta termina e `finalize()` roda. Com várias instâncias, publique as revogações por Redis (ou consulte o status da credencial) para que a instância que segura o stream fique sabendo.
