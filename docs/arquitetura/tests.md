# Testes

Toda camada de código deve ter sua própria suíte de testes, com hierarquia definida entre eles.

## Hierarquia

- **E2E**: cobertura mínima — apenas 1 cenário de sucesso e 1 de falha. Valida integração entre camadas.
- **Unitários**: cobertura completa — todos os casos de borda, invalidações, variações de entrada.

## Responsabilidade

A responsabilidade de teste depende 100% da forma como o código é construído. Prefira estruturas que permitem inversão de dependências, permitindo escolher o nível de teste adequado.

## Exemplo: API de criar usuário

### E2E

- Usuário criado com sucesso (todos os dados válidos)
- Usuário não criado (dados inválidos — falha de validação)

### Unitários

- Email incorreto (vazios, formatos inválidos, domínios bloqueados)
- Nome incorreto (vazio, tamanho mínimo/máximo, caracteres especiais)
- Senha incorreta (vazia, tamanho mínimo, ausência de números/letras)

*O exemplo pressupõe cadastro por senha. O Saldo Zero não tem senha — a identidade vem do Google,
decidido em [`docs/adr/003-autenticacao.md`](../adr/003-autenticacao.md). O que se copia é a hierarquia
(e2e: um sucesso e uma falha; unit: todo caso de borda), não a suíte de senha, que não tem onde cair.*
