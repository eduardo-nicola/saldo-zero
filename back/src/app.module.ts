import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { createObserveModule } from "@nestjs/observe";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AppController } from "./app.controller.js";
import { AppConfigModule } from "@config/config.module.js";
import { createDatabaseOptions } from "@db/data-source.js";
import { EnvSchema } from "@env/env.js";
import { EnvService } from "@env/env.service.js";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: EnvSchema }),
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [EnvService],
      useFactory: (env: EnvService) =>
        createDatabaseOptions({
          host: env.getOrThrow("DB_HOST"),
          port: env.getOrThrow("DB_PORT"),
          username: env.getOrThrow("DB_USERNAME"),
          password: env.getOrThrow("DB_PASSWORD"),
          database: env.getOrThrow("DB_NAME"),
        }),
    }),
    ObserveModule.forRootAsync({
      inject: [EnvService],
      useFactory: (env: EnvService) => ({
        appKey: env.get("OBSERVE_APP_KEY"),
        appSecret: env.get("OBSERVE_APP_SECRET"),
        serviceId: `szero-back-${env.getOrThrow("APP_MODE")}`,
      }),
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
