# Estrutura: onde o código fica, como organizar modules, o que evitar

Convenções que um time experiente de Nest segue, e as que agentes de código mais erram.

## Onde a lógica fica

1. **Controllers fazem só HTTP**: ler params, chamar um método de service, definir status codes e headers. Nenhuma regra de negócio, nenhuma query.
2. **Services guardam os casos de uso e as regras** ("uma nota arquivada não pode ser editada"). Eles não sabem nada de HTTP: nada de `Request`, `Response` ou `@Res()` neles, para que um queue worker ou um comando de CLI também possa chamá-los.
3. **O acesso a dados vive nos repositories** (uma classe sua, ou o repository do ORM atrás de um service), nunca em controllers, e nunca como SQL cru espalhado pelos services.
4. **Formato na borda, regras no service.** Tipos, tamanhos e formatos vão no schema ou no DTO; checagens que precisam do banco de dados ("e-mail em uso", "acima da cota") vão no service.
5. **Permissões:** checagens de rota com `@Can()`, checagens por registro no service depois de carregar o registro (`nestjs-auth`).
6. **Formatos de resposta em um só lugar por recurso**: uma função de mapeamento ou uma classe de resposta, não spreads improvisados em cada handler. Nunca retorne entidades ou rows do ORM diretamente: elas vazam hashes de senha, colunas internas e lazy relations.
7. **Preocupações transversais vão no bloco feito para elas:** autenticação e acesso em guards; logging, medição de tempo e mapeamento de resposta em interceptors; o error body em um único exception filter; parsing e transformação em pipes; trabalho cru sobre o request antes do roteamento em middleware. Regras de negócio não vão em nenhum deles.
8. **Services lançam exceções do Nest** (`NotFoundException`, `ConflictException`, ...) em vez de retornar `null` ou códigos de error que todo controller precisa traduzir.

## Modules e features

9. **Um module por feature ou capacidade de negócio** (`notes`, `billing`, `identity`), nunca por camada técnica: nada de pastas `controllers/`, `services/` ou `repositories/` na raiz.
10. **A pasta da feature guarda tudo sobre ela:** module, controller, service, repository, DTOs ou schemas, policy e os testes dela. Tudo sobre notes fica em `src/notes/`.
11. **Exporte o mínimo possível.** Os `exports` de um module são a API pública dele: apenas o que outros modules realmente injetam.
12. **Para ler a tabela de outra feature:** registre o repository daquela tabela no seu próprio module (`TypeOrmModule.forFeature([Note])` no module que precisa dela; com Drizzle, importe a tabela e consulte-a) em vez de importar o module da outra feature. Feature modules importando uns aos outros é como começam as dependências circulares entre modules. Passe pelo service da feature dona apenas quando a operação precisa executar as regras ou os efeitos colaterais daquela feature.
13. **Infraestrutura compartilhada ganha modules próprios** (banco de dados, config, mail, logging), importados onde precisa. Evite `@Global()` em geral, e sempre para feature modules: um module global esconde quem depende de quê e torna os modules impossíveis de testar ou mover sozinhos. Pacotes que se registram globalmente (`ConfigModule` com `isGlobal`, o module de banco de dados) são a exceção de sempre.
14. **Nada de `SharedModule` ou `CommonModule` pega-tudo** que todo mundo importa. Helpers puros vão em arquivos simples; qualquer coisa com dependências vai num module pequeno e focado.
15. **O `AppModule` raiz compõe**: feature modules, infrastructure modules e providers da aplicação inteira (`APP_GUARD`, `APP_FILTER`, ...). Sem controllers ou services de feature próprios nele.
16. **Um ciclo entre feature modules significa que uma fronteira está errada.** Extraia o que ambos precisam para um terceiro module, registre o repository de que precisa (item 12), ou comunique por eventos. `forwardRef()` é o último recurso.
17. **Efeitos colaterais entre features** ("quando um usuário é excluído, cancele os lembretes dele"): um evento de domínio (`@nestjs/event-emitter`) ou um job enfileirado quando não precisa acontecer na mesma transação; uma chamada direta de service quando precisa.

## Configuração

18. Toda a configuração por `@nestjs/config` com um schema validado no startup; nenhuma leitura de `process.env` espalhada pelos services.
19. Namespaces tipados (`registerAs('database', () => ({...}))`, injetados com `@Inject(databaseConfig.KEY)`) em vez de string keys por toda parte.
20. Opções de module vindas da configuração: `forRootAsync({ inject: [ConfigService], useFactory })`, não `forRoot({ secret: process.env.X })`.
21. Segredos nunca em código nem em arquivos commitados; uma chave separada por ambiente.

## Estilo de código

22. **Injeção via construtor apenas.** `new SomeService()` dentro de um provider contorna o container: as dependências dele, os lifecycle hooks e os overrides de teste deixam de se aplicar.
23. **Abstrações onde existe uma segunda implementação ou uma costura de teste** (um provedor de pagamento, um mailer): uma interface mais um token. Não uma interface e um token para cada classe.
24. **Providers são singletons sem estado.** Dados por request vêm dos argumentos ou de um context service (`AuthenticationContext`), nunca de campos.
25. **Services pequenos e de propósito único.** Separe um que injeta muitos colaboradores não relacionados, ou cujos métodos não compartilham nada.
26. **Nomenclatura do Nest:** `notes.module.ts`/`NotesModule`, `notes.controller.ts`/`NotesController`, `notes.service.ts`/`NotesService`, `notes.service.spec.ts`; classes de DTO terminam em `Dto` (`CreateNoteDto`, `UpdateNoteDto`, `NoteResponseDto`) em `create-note.dto.ts`, e schemas em `notes.schemas.ts` (`createNoteSchema`, tipo `CreateNote`). A CLI, as ferramentas e os outros desenvolvedores procuram esses nomes.
27. **DTOs por caso de uso**: create, update e response são tipos separados, não uma única classe de entidade usada como entrada, saída e tabela ao mesmo tempo. Misturá-los é como um update com read-then-`save()` ressuscita linhas excluídas e como hashes de senha chegam às respostas.

## Performance

28. **Para throughput, use o adaptador Node.** O `NodeAdapter` de `@nestjs/platform-node` (Nest 12.3+) é o adaptador mais rápido: cerca de 50% mais requests por segundo que o Express e cerca de 5% mais que o Fastify nos benchmarks do Nest, com helpers de request/response no estilo Express, então a maioria dos middlewares Express funciona sem mudança. O Express (o padrão do scaffold) continua a escolha segura quando a app depende de APIs do Express que o adaptador Node não implementa (`res.render()`, `res.download()`, ...); o Fastify quando você precisa dos plugins dele. Docs: `/http/performance`.
    - Diferenças entre adaptadores a conhecer (verificado no 12.5): os adaptadores Node e Fastify casam rotas por especificidade, o Express por ordem de declaração; proxies confiáveis são opção do construtor no Node e no Fastify (`new NodeAdapter({ trustProxy: 'loopback' })`), `app.set('trust proxy', 1)` no Express; testes e2e precisam passar o mesmo adaptador para `createNestApplication(new NodeAdapter())`, ou rodam no Express.
    - O adaptador é uma parte pequena de cada request: uma rota que espera o banco de dados ganha pouco. Ele importa em rotas leves com alta taxa de requests.
29. **Nunca bloqueie o event loop.** Um processo Node atende todos os requests em uma thread: um loop pesado de CPU (processamento de imagem ou PDF, grandes transformações de JSON, compressão, criptografia síncrona como `bcrypt.hashSync`/`scryptSync`, regexes sobre entrada não confiável) trava todos os outros requests da instância. Mova esse trabalho para um queue worker (`@nestjs/bullmq`) ou um pool de `worker_threads`, use as APIs assíncronas, e faça streaming de payloads grandes em vez de montá-los na memória.

## Errors e logs

30. Um único exception filter global para o error body; registre ali os errors inesperados, uma vez só.
31. Não capture só para logar e relançar. Capture para tratar (retentar, recorrer a um fallback, mapear para um error de domínio) ou para adicionar contexto.
32. Um `Logger` por classe (`new Logger(NotesService.name)`) com parâmetros estruturados; nunca `console.log`.
33. Instrumente desde o primeiro dia (NestJS Observe, `nestjs-production`), não depois do primeiro incidente.

## O que evitar

34. Providers request-scoped por conveniência: o escopo se espalha para cada dependente e custa uma cadeia de instâncias por request.
35. `@Res()` sem `passthrough: true`.
36. Regras de negócio em guards, interceptors, middleware ou decorators customizados: escondidas, difíceis de achar, difíceis de testar. Um decorator carrega metadata ou extrai um parâmetro; ele não consulta o banco de dados.
37. Services "Deus" (`UsersService` fazendo sign-in, perfil, billing e e-mail).
38. Helpers copiados e colados entre features; extraia-os uma vez.
39. Herança profunda entre services ou controllers; componha em vez disso.
40. Arquitetura além do problema: CQRS, camadas de ports-and-adapters, ou repositories embrulhando repositories numa aplicação pequena. Comece com module, controller, service e repository; adicione estrutura quando uma feature precisar.
41. Microsserviços antes de serem necessários. Um monólito modular com fronteiras de module limpas (itens 9-17) se separa depois.
42. `synchronize: true` em produção, bodies tipados como `any`, validação desativada "temporariamente", TypeScript `strict` desligado.
43. Barrel files (`index.ts` reexportando uma feature) dentro de uma app: eles facilitam imports circulares, que aparecem como providers `undefined` no startup.

## Testes e mudanças

44. Regras vivem em services e policies, então são testáveis em unidade sem HTTP (`nestjs-testing`).
45. Um feature module sobe sozinho num teste com as dependências stubbed. Se não sobe, as fronteiras dele vazam.
46. Uma mudança carrega a feature inteira: fiação do module, schema ou DTO, migration, testes e a descrição OpenAPI juntos.

## Crescendo

47. Dezenas de modules: agrupe-os por domínio (`src/catalog/products`, `src/catalog/categories`); as fronteiras de module viram linhas de posse entre times.
48. Código compartilhado entre várias apps (uma API e um worker) vai em bibliotecas de workspace (`nest g library`); uma app sozinha não precisa de bibliotecas.
49. Clientes externos: faça versioning da API (`app.enableVersioning()`), e nunca mude em silêncio um formato de resposta já publicado.
