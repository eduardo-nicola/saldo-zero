import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NodeAdapter } from "@nestjs/platform-node";
import { SwaggerModule } from "@nestjs/swagger";
import { AppModule, ObserveInstrument } from "./app.module.js";
import { contractConfig } from "@config/openapi.js";
import { APP_MODES } from "@env/env.js";
import { EnvService } from "@env/env.service.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, new NodeAdapter(), {
    instrument: ObserveInstrument,
  });
  const env = app.get(EnvService);
  const port = env.getOrThrow("APP_PORT");
  const dev = env.get("APP_MODE") === APP_MODES.dev;
  // Montar depois do `listen` deixa /docs em 404 no platform-node (medido). Rota
  // aberta só em dev: regra 10 do ADR 002.
  if (dev) {
    SwaggerModule.setup("docs", app, () =>
      SwaggerModule.createDocument(app, contractConfig()),
    );
  }
  await app.listen(port);
  if (dev) {
    Logger.log(`API no ar em http://localhost:${port}`, "Bootstrap");
  }
}
await bootstrap();
