# Receitas de produção

Verificado no Nest 12.5.1, `@nestjs/config` 12.1.1, `@nestjs/throttler` 6.8.0, `@nestjs/terminus` 12.2.0, `@nestjs/swagger` 12.1.2, `@nestjs/authentication` 0.1.6, `@nestjs/observe` 0.3.27, Node 24.

Docs: https://docs.nestjs.com/application/configuration.md, https://docs.nestjs.com/application/logger.md, https://docs.nestjs.com/observability/sdk.md, https://docs.nestjs.com/deployment.md, https://docs.nestjs.com/reliability/terminus.md, https://docs.nestjs.com/security/rate-limiting.md, https://docs.nestjs.com/openapi/introduction.md, https://docs.nestjs.com/fundamentals/lifecycle-events.md

## main.ts

```typescript
import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observe.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  instrument: ObserveInstrument, // with an explicit adapter, these options are the THIRD argument
  logger: new ConsoleLogger({ json: true, logLevels: ['log', 'warn', 'error', 'fatal'], redact: ['password', 'authorization'] }),
});
app.set('trust proxy', 1);
app.enableShutdownHooks();

const server = app.getHttpServer();
server.keepAliveTimeout = 65_000; // longer than the load balancer's idle timeout (AWS ALB: 60 s); Node's default is 5 s
server.headersTimeout = 66_000; // must stay above keepAliveTimeout

await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
```

## Observe

```typescript
// src/observe.ts: one call, shared by AppModule and main.ts
import { createObserveModule } from '@nestjs/observe';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

// app.module.ts, first in imports (before BullModule, so jobs running at shutdown are reported)
ObserveModule.forRoot({
  enabled: process.env.NODE_ENV === 'production', // off: nothing recorded or sent, no keys needed
  appKey: process.env.OBSERVE_APP_KEY ?? '',
  appSecret: process.env.OBSERVE_APP_SECRET ?? '',
  serviceId: 'orders-api',
  http: {
    ignore: ['/health', '/ready'],
    getUserId: (req) => String(req.user?.id ?? 'anonymous'),
  },
}),
```

Verificado com `enabled: false`: o app sobe, registra `Observe is disabled (enabled: false): nothing is recorded or sent.`, e as linhas de log escritas durante uma requisição ainda carregam um `traceId` (um `X-Request-Id` bem formado que chega é adotado como id):

```json
{"level":"log","message":"Listing things","context":"ThingsController","params":{"userId":1,"password":"[REDACTED]","headers":{"authorization":"[REDACTED]"}},"traceId":"abc-123"}
```

- Chaves: `npx @nestjs/observe link` pede ao usuário para aprovar um código em observe.nestjs.com/link, depois grava `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` no `.env` e adiciona `--env-file .env` aos scripts de `nest start`. Sem terminal (ou com `--no-browser`) ele imprime o endereço (`https://observe.nestjs.com/link`) e um código, e espera até o código ser aprovado ou expirar (15 minutos), sem gravar nada antes disso. Um agente pode iniciá-lo e repassar o endereço e o código ao usuário, mas só o usuário pode aprovar. Um projeto criado com `nest new` com Observe e sem chaves sobe normalmente e registra que ainda não está conectado. Produção recebe uma chave própria, da página API Keys do projeto para os segredos da plataforma, não de um `.env` distribuído.
- Injete `TracerService` em qualquer lugar para `createSpan(name, fn)`, `captureError(error, tags?)` em erros tratados, `setAttribute`/`getAttribute` para valores com escopo de requisição, e contadores, gauges e summaries.
- `forwardLogs: true` envia as linhas de `Logger` ao dashboard (Pro ou superior), mascaradas por padrão. `tracesSampleRate` e `http.capture` (headers, corpos de requisições com falha ou lentas) estão no capítulo do SDK.
- Testes que sobem o app com chaves reais: `shutdownFlushTimeout: 0`, ou `enabled: false`.

## Módulo raiz

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { TerminusModule } from '@nestjs/terminus';
import { z } from 'zod';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: z.object({
        PORT: z.coerce.number().default(3000),
        THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
      }),
    }),
    AuthenticationModule.forRoot({ ... }),
    // AuthorizationModule.forRoot(), if used
    TerminusModule,
    RateLimitModule, // after AuthenticationModule: see below
    // feature modules
  ],
  controllers: [HealthController],
})
export class AppModule {}
```

As opções de módulo (`forRoot({...})`) são avaliadas quando o arquivo é importado. Para ler valores pelo `ConfigService`, use `forRootAsync({ inject: [ConfigService], useFactory: (config) => ({...}) })` do módulo.

## Rate limiting, por usuário

```typescript
// rate-limit.module.ts
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

// Imported after AuthenticationModule: global guards run in module order, so request.user is set here.
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: Number(process.env.THROTTLE_LIMIT ?? 100) }],
      getTracker: (req) => (req.user ? `user:${req.user.id}` : `ip:${req.ip}`),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
```

Verificado: com limite de 3, a 4ª requisição do usuário A é um 429 com `Retry-After: 60` e o usuário B ainda recebe 200. Com o mesmo `APP_GUARD` nos `providers` de `AppModule` em vez disso, `req.user` era `undefined` em `getTracker` e o usuário B também recebia 429.

- A chave padrão é por rota (controller + handler + tracker). Para um único orçamento entre todas as rotas, passe `generateKey: (context, tracker, name) => \`${name}:${tracker}\``.
- `@SkipThrottle()` em um controller ou rota tira do limite; `@Throttle({ default: { limit: 5, ttl: 60_000 } })` aperta uma rota específica.
- Rotas `@Public()` não têm usuário, então contam por IP.
- Um bearer token chutado é recusado pela autenticação antes de o throttler contá-lo, quando o throttler roda depois dela. Para contar também as tentativas falhas, limite também por IP em um throttler que roda primeiro (docs: "Rate-limit sign-in" no capítulo de autenticação).
- Os corpos de 429 são `ThrottlerException`s (`HttpException`), então um global exception filter os remodela; o header `Retry-After` já está definido quando o filter roda.

## Health e readiness

```typescript
import { Controller, Get, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { HealthCheck, HealthCheckService, HealthIndicatorService } from '@nestjs/terminus';
import { sql } from 'drizzle-orm';

@Injectable()
export class DatabaseHealthIndicator {
  constructor(private readonly indicators: HealthIndicatorService, @InjectDrizzle() private readonly db: Database) {}

  isHealthy(key: string) {
    // Return nothing from attempt(): its result is copied into the response body.
    return this.indicators.check(key).attempt(async () => { await this.db.run(sql`select 1`); }).withTimeout('1s');
  }
}

@Public()
@SkipThrottle()
@Controller()
export class HealthController {
  constructor(private readonly health: HealthCheckService, private readonly database: DatabaseHealthIndicator) {}

  @Get('health') live() { return { status: 'ok' }; } // liveness: no dependencies; a restart doesn't fix a database

  @Get('ready')
  @HealthCheck()
  ready() { return this.health.check([() => this.database.isHealthy('database')]); } // 503 when a check fails
}

// health.module.ts
@Module({
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 2000 })],
  controllers: [HealthController],
  providers: [DatabaseHealthIndicator],
})
export class HealthModule {}
```

Verificado: `/ready` responde `{"status":"ok","info":{"database":{"responseTime":1,"status":"up"}},...}`; depois de `SIGTERM` ele responde 503 com `"status":"shutting_down"` durante os 2 s configurados, e então o processo encerra. Apps com TypeORM podem usar o `TypeOrmHealthIndicator` nativo (`pingCheck('database')`) no lugar.

## OpenAPI

```typescript
// main.ts
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const config = new DocumentBuilder().setTitle('Orders API').setVersion('1.0').addBearerAuth().build();
const documentFactory = () => {
  const document = SwaggerModule.createDocument(app, config);
  // setup() serves the document outside Nest's router, so it isn't listed: add its own route.
  document.paths['/docs-json'] = {
    get: { summary: 'This OpenAPI document', responses: { '200': { description: 'The document' } } },
  };
  return document;
};
SwaggerModule.setup('docs', app, documentFactory); // JSON at /docs-json by default (jsonDocumentUrl to change it)
```

- Verificado: sem a entrada adicionada, o `paths` do documento JSON não contém a própria rota.
- As rotas vêm dos controllers. Corpos e params declarados com `@Body({ schema })` são convertidos quando a biblioteca de schema expõe Standard JSON Schema (Zod 4.2+); outras bibliotecas exigem `standardSchemaConverter` nas opções de `createDocument()`. DTOs com class-validator exigem `@ApiProperty()` ou o plugin CLI do swagger.
- Documente todo status de resposta com `@ApiResponse({ status, description })` ou `@ApiOkResponse()`/`@ApiCreatedResponse()` onde o contrato os lista.
- `@ApiBearerAuth()` nos controllers que exigem token.

## Shutdown

```typescript
// main.ts
app.enableShutdownHooks();
```

```typescript
@Injectable()
export class EventsService implements BeforeApplicationShutdown {
  private readonly bus = new Subject<AppEvent>();
  beforeApplicationShutdown() {
    this.bus.complete(); // ends open SSE responses, so the HTTP server can close
  }
}
```

Verificado: com um cliente SSE conectado, `SIGTERM` deixou o processo rodando por 5 s e mais; com o `complete()` acima, ele encerrou dentro de um segundo.

Timers e intervalos (workers com `setInterval`, schedulers) param em `onModuleDestroy()`; clientes de banco se fecham quando registrados via `@nestjs/typeorm`/`@nestjs/drizzle`.

## Trabalho em segundo plano persistido

Para trabalho com prazo futuro (e-mails, retentativas), armazene-o com seu horário e status, e no startup (`onApplicationBootstrap()`) carregue o que está pendente: envie o que está atrasado, agende o resto. Um `setTimeout` sozinho se perde no restart. Marque cada job como concluído na mesma statement que o reivindica (`UPDATE ... SET status = 'sent' WHERE id = ? AND status = 'pending'`), para que duas instâncias ou um restart não o enviem duas vezes. `@nestjs/schedule` (cron, intervalos) e `@nestjs/bullmq` (filas com Redis) cobrem necessidades maiores.
