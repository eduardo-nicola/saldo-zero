import { Global, Module } from "@nestjs/common";
import { EnvService } from "@env/env.service.js";
import { UrlService } from "@url/url.service.js";

@Global()
@Module({
  providers: [EnvService, UrlService],
  exports: [EnvService, UrlService],
})
export class AppConfigModule {}
