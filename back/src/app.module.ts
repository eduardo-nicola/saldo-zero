import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import type { Env } from './config/env.js';
import { EnvSchema } from './config/env.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: EnvSchema }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        type: 'postgres' as const,
        url: config.getOrThrow('DATABASE_URL', { infer: true }),
        // `synchronize: true` só em banco descartável: ele apaga coluna e dado.
        synchronize: false,
        // As entidades vêm dos `forFeature()` de cada módulo de contexto.
        autoLoadEntities: true,
        // Uma tentativa: banco fora do ar derruba a subida na hora, em vez de
        // espernear 30 s de retry antes de morrer.
        retryAttempts: 1,
      }),
    }),
    ObserveModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        appKey: config.get('OBSERVE_APP_KEY', { infer: true }),
        appSecret: config.get('OBSERVE_APP_SECRET', { infer: true }),
        serviceId: 'back',
      }),
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
