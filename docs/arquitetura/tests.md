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
