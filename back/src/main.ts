import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';
import { AppModule, ObserveInstrument } from './app.module.js';
import { APP_MODES } from '@env/env.js'
import { EnvService } from '@env/env.service.js'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, new NodeAdapter(), {
    instrument: ObserveInstrument,
  });
  const env = app.get(EnvService);
  const port = env.getOrThrow('APP_PORT');
  await app.listen(port);
  if (env.get('APP_MODE') === APP_MODES.dev) {
    Logger.log(`API no ar em http://localhost:${port}`, 'Bootstrap');
  }
}
await bootstrap();
