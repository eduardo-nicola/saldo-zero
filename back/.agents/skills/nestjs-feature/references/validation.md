# Validação no Nest 12

Documentação: https://docs.nestjs.com/application/validation.md

Dois pipes, ambos em `@nestjs/common`:

- `StandardSchemaValidationPipe` (Nest 12.1+) valida parâmetros que declaram um `schema`: Zod, Valibot, ArkType ou qualquer biblioteca [Standard Schema](https://standardschema.dev/). Sem classes, sem metadata de reflection; o tipo do parâmetro é inferido a partir do schema.
- `ValidationPipe` valida parâmetros tipados com uma classe decorada com regras do class-validator (`npm i class-validator class-transformer`).

Cada pipe ignora os parâmetros do outro, então dá para vincular os dois ao mesmo tempo enquanto a app migra de um para o outro.

## Schemas (Zod mostrado)

```typescript
// main.ts
import { StandardSchemaValidationPipe } from '@nestjs/common';
app.useGlobalPipes(new StandardSchemaValidationPipe());
```

```typescript
// notes.schemas.ts
import { z } from 'zod';

export const createNoteSchema = z.object({ title: z.string().trim().min(1).max(200) });
export type CreateNote = z.infer<typeof createNoteSchema>;

// Any subset; a field that's present must be valid, and null is rejected.
export const updateNoteSchema = z
  .object({ title: z.string().trim().min(1).max(200), archived: z.boolean() })
  .partial();
export type UpdateNote = z.infer<typeof updateNoteSchema>;

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});
```

```typescript
// notes.controller.ts
import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';

const id = z.coerce.number().int().positive();

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Post()
  create(@Body({ schema: createNoteSchema }) body: CreateNote) {
    return this.notes.create(body);
  }

  @Get()
  list(@Query({ schema: listQuerySchema }) query: z.infer<typeof listQuerySchema>) {
    return this.notes.list(query);
  }

  @Patch(':id')
  update(@Param('id', { schema: id }) noteId: number, @Body({ schema: updateNoteSchema }) body: UpdateNote) {
    return this.notes.update(noteId, body);
  }
}
```

- `schema` funciona em `@Body()`, `@Query()`, `@Param()`, em uma propriedade única (`@Body('email', { schema: z.email() })`), e em decorators próprios criados por `createParamDecorator()`.
- Valores de path e query são strings: use `z.coerce.number()` para números.
- Por padrão o handler recebe a saída do schema (convertida, com defaults, transformada). `new StandardSchemaValidationPipe({ transform: false })` passa a entrada adiante em vez disso.
- Falhas são 400 com `message` como um array de strings prefixadas pelo caminho da propriedade, por exemplo `"title: Too small: expected string to have >=1 characters"`.
- Chaves desconhecidas: `z.object()` as remove, `z.strictObject()` as rejeita (`Unrecognized key: "age"`).
- Booleanos em query strings: `z.stringbool()` (`"true"`, `"1"`, `"yes"` → true; `"false"`, `"0"`, `"no"` → false; qualquer outra coisa é 400). `z.coerce.boolean()` é o `Boolean()` do JavaScript: qualquer string não vazia, `"false"` incluída, vira `true` (verificado, Zod 4.6).
- Um body vazio no PATCH (`{}`) passa no `.partial()`. Se o contrato exige ao menos um campo, adicione `.refine((v) => Object.keys(v).length > 0, 'Nothing to update')`.
- Os mesmos schemas descrevem a API no `@nestjs/swagger` (Zod 4.2+ se converte sozinho): veja a skill `nestjs-production`.

## DTOs com class-validator

```typescript
// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // add forbidNonWhitelisted: true to reject unknown keys
```

```typescript
import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsString, Length, ValidateIf } from 'class-validator';

export class CreateNoteDto {
  @IsString()
  @Length(1, 200)
  title: string;
}

export class UpdateNoteDto {
  // Not @IsOptional(): that skips every rule for null as well as undefined,
  // so {"title": null} would reach the database.
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 200)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  archived?: boolean;
}

// Or derive it: PartialType() applies @IsOptional() to every field (null gets through)
// unless you pass skipNullProperties: false, which applies the ValidateIf above instead.
export class UpdateNoteDto2 extends PartialType(CreateNoteDto, { skipNullProperties: false }) {}
```

Verificado no Nest 12.5 com class-validator 0.15: com `@IsOptional() @IsString()`, `{"title": null}` passa (200); com `@ValidateIf((_, v) => v !== undefined) @IsString()`, é um 400, e `{}` continua passando.

- Objetos e arrays aninhados: `@ValidateNested()` e `@Type(() => Address)` (do class-transformer) juntos; `@ValidateNested({ each: true })` para arrays. Verificado: com os dois, `{"address":{"city":5}}` é um 400 (`address.city must be a string`); sem `@Type()`, passa como 201.
- `whitelist: true` descarta propriedades desconhecidas sem avisar, então um campo digitado errado (`tilte`) é ignorado em silêncio e o update não faz nada. `forbidNonWhitelisted: true` responde 400 em vez disso.
- Sem `transform: true`, `@Query('page') page: number` continua sendo a string `"2"` em tempo de execução: tipos de TypeScript não convertem nada.
- `ValidationPipe({ transform: true })` transforma o body numa instância do DTO e converte parâmetros primitivos de path/query para os tipos declarados.
- Arrays de DTOs: `new ParseArrayPipe({ items: CreateNoteDto })`.
