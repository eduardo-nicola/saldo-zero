# Onde cada tema está documentado

Todo capítulo é markdown puro em `https://docs.nestjs.com/<path>.md`. O índice completo, com a primeira frase de cada capítulo, é https://docs.nestjs.com/llms.txt. Alguns capítulos são longos (authentication tem ~200 KB): busque um e leia a seção que você precisa.

| Tema | Capítulo | Pacote |
| --- | --- | --- |
| Um primeiro app, arquivos do projeto | `/first-steps` | `@nestjs/cli` |
| Comandos e opções do CLI (`new`, `generate`, `--minimal`) | `/cli/usages` | `@nestjs/cli` |
| Controllers, rotas, status codes, `@HttpCode()` | `/controllers` | `@nestjs/common` |
| Providers e injeção de dependência | `/providers`, `/fundamentals/custom-providers` | |
| Módulos, `exports`, módulos globais e dinâmicos | `/modules`, `/fundamentals/dynamic-modules` | |
| Pipes (`ParseIntPipe`, pipes customizados) | `/pipes` | |
| Validação: `StandardSchemaValidationPipe` (Zod, Valibot, ArkType) e `ValidationPipe` (class-validator) | `/application/validation` | |
| Guards, interceptors, exception filters | `/guards`, `/interceptors`, `/exception-filters` | |
| Hooks de ciclo de vida, `enableShutdownHooks()` | `/fundamentals/lifecycle-events` | |
| Ciclo de vida da requisição (ordem de middleware, guards, interceptors, pipes, filters) | `/faq/request-lifecycle` | |
| Erros comuns ("Nest can't resolve dependencies", imports circulares) | `/faq/common-errors`, `/fundamentals/circular-dependency` | |
| Logger, logs em JSON, mascaramento | `/application/logger` | `@nestjs/common` |
| Testes (`Test.createTestingModule`, Vitest, Supertest) | `/fundamentals/testing` | `@nestjs/testing` |
| Configuração e `.env` | `/application/configuration` | `@nestjs/config` |
| Sign-in, sessões, tokens, API keys | `/security/authentication` | `@nestjs/authentication` |
| Permissões (policies, `@Can()`) | `/security/authorization` | `@nestjs/authorization` |
| Rate limiting | `/security/rate-limiting` | `@nestjs/throttler` |
| Hash de senha e criptografia | `/security/encryption-and-hashing` | |
| Drizzle | `/data/drizzle` | `@nestjs/drizzle` |
| TypeORM | `/data/typeorm` | `@nestjs/typeorm` |
| Prisma, MongoDB, Sequelize, MikroORM | `/data/prisma`, `/data/mongodb`, `/data/sequelize`, `/data/mikroorm` | |
| Server-Sent Events | `/http/server-sent-events` | `@nestjs/common` |
| Respostas em streaming (`Response` da web, async generators) | `/http/streaming-responses` | |
| Eventos dentro do app | `/application/events` | `@nestjs/event-emitter` |
| Jobs agendados | `/application/task-scheduling` | `@nestjs/schedule` |
| Filas e jobs em background | `/application/queues` | `@nestjs/bullmq` |
| Health checks | `/reliability/terminus` | `@nestjs/terminus` |
| OpenAPI | `/openapi/introduction` | `@nestjs/swagger` |
| Webhooks | `/http/webhooks` | `@nestjs/webhooks` |
| Chaves de idempotência, outbox, locks, retentativas | `/reliability/idempotency`, `/reliability/outbox`, `/reliability/locks`, `/reliability/resilience` | |
| Adaptadores HTTP (Express, Fastify, `node:http`) e performance | `/http/performance` | |
| Prefixo global, versionamento, CORS, Helmet, CSRF | `/faq/global-prefix`, `/http/versioning`, `/security/cors`, `/security/helmet`, `/security/csrf` | |
| Corpo bruto da requisição (assinaturas de webhook), conexões keep-alive no shutdown | `/faq/raw-body`, `/faq/keep-alive-connections` | |
| Deployment (build, `NODE_ENV`, Docker, scaling) | `/deployment` | |
| Observabilidade: visão geral, planos, primeiro projeto | `/observability/overview` | `@nestjs/observe` |
| Setup e opções do SDK do Observe (`createObserveModule`, `instrument`, flush no shutdown, envio de logs, mascaramento) | `/observability/sdk` | `@nestjs/observe` |
| Spans customizados, erros tratados, métricas customizadas (`TracerService`) | `/observability/manual-instrumentation` | `@nestjs/observe` |
| Tracing distribuído, monitoramento de erros, regras de produção, servidor MCP para agentes | `/observability/distributed-tracing`, `/observability/error-monitoring`, `/observability/production-rules`, `/observability/mcp-server` | |
| OpenTelemetry, como escolher um APM | `/observability/opentelemetry`, `/observability/choosing-an-apm` | |
| Upgrade a partir de versões antigas | `/migration-guide` | |
