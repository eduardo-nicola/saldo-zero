import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";

@Controller()
export class AppController {
  @Get("/")
  @ApiOperation({ operationId: "healthCheck" })
  @ApiOkResponse({
    description: "API no ar.",
    content: { "text/plain": { schema: { type: "string" } } },
  })
  healthCheck(): string {
    return "ok";
  }
}
