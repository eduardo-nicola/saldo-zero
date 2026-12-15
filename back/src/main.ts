import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';
import { AppModule, ObserveInstrument } from './app.module.js';
import { APP_MODES, type Env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, new NodeAdapter(), {
    instrument: ObserveInstrument,
  });
  const config = app.get(ConfigService<Env, true>);
  const port = config.get('APP_PORT', { infer: true });
  await app.listen(port);
  if (config.get('APP_MODE', { infer: true }) === APP_MODES.dev) {
    Logger.log(`API no ar em http://localhost:${port}`, 'Bootstrap');
  }
}
await bootstrap();
