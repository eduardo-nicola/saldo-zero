import { NodeAdapter } from '@nestjs/platform-node';
import { getDataSourceToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { SwaggerModule } from '@nestjs/swagger';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { AppModule } from '@/app.module.js';
import { contractConfig } from '@config/openapi.js';

/**
 * Serializa o contrato em `contracts/openapi.json`.
 *
 * O `DataSource` é trocado por um objeto vazio pelo mesmo motivo de
 * `src/config/config.int-spec.ts`: o documento nasce do grafo real de módulos e de nenhuma
 * dependência externa, então regerar o contrato não pede Postgres no ar.
 *
 * Rodar: `bun run contract` (em `back/`) ou `bun run b:contract` (na raiz).
 */
const module = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(getDataSourceToken())
  .useValue({})
  .compile();
const app = module.createNestApplication(new NodeAdapter());

await app.init();
const document = SwaggerModule.createDocument(app, contractConfig());
await app.close();

const file = join(import.meta.dirname, '..', '..', 'contracts', 'openapi.json');
await mkdir(dirname(file), { recursive: true });
await writeFile(file, `${JSON.stringify(document, null, 2)}\n`);

const routes = Object.keys(document.paths ?? {}).sort();
console.log(`contracts/openapi.json: ${routes.length} rota(s) — ${routes.join(', ') || 'nenhuma'}`);
