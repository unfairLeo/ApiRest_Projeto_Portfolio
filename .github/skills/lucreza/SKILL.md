---
name: cobra-code-guide
description: Ajuda a entender, navegar, corrigir e implementar funcionalidades no código da API e painel Cobra.
---

# Guia de código do Cobra

Use estas instruções para explicar como o projeto funciona ou ajudar a alterá-lo. Baseie as respostas no código atual; leia os arquivos relevantes antes de afirmar detalhes e não presuma que documentação antiga está atualizada.

## Mapa do projeto

- `src/app.ts`: configura Express, middleware e monta as rotas.
- `src/server.ts`: inicia o servidor e executa o job diário de lembretes.
- `src/routes/`: associa caminhos HTTP aos métodos dos controllers.
- `src/controller/`: valida requisições e converte resultados/erros em respostas HTTP.
- `src/service/`: contém regras de negócio, como cálculos de cobrança e régua de lembretes.
- `src/repository/`: acessa PostgreSQL/Neon usando `pg`; SQL parametrizado deve usar parâmetros `$1`, `$2`, etc.
- `src/model/`: tipos TypeScript das entidades.
- `view/`: interface web estática; `view/style.css` contém estilos.
- `tests/controllers.test.js`: testes automatizados, inclusive testes dos services com repositórios falsos.
- `migrations/`: alterações SQL do schema que precisam ser aplicadas ao banco.

## Fluxo comum de uma requisição

Explique o caminho de ponta a ponta quando for útil:

1. A rota em `src/routes/` recebe a requisição.
2. O controller valida os dados e chama service ou repository.
3. O service aplica regras de negócio.
4. O repository executa SQL no Neon.
5. O resultado retorna pelo controller como resposta HTTP.

Nem todo endpoint usa todas as camadas. Confirme o fluxo específico no código antes de descrevê-lo.

## Como ajudar em alterações

- Faça mudanças pequenas e relacionadas ao pedido; preserve o estilo existente.
- Antes de editar, procure implementações e testes semelhantes para reutilizar padrões.
- Para regras de negócio, prefira testes com repositórios falsos, sem depender de conexão real com Neon.
- Rode `npm test` após mudanças e relate claramente qualquer validação não executada.
- Mudanças de schema devem ter migration em `migrations/`; não execute SQL destrutivo nem aplique migrations remotas sem autorização explícita.
- Use `NEON_CONECTION` como o nome atual da variável de conexão, até que o código e o `.env` sejam alterados juntos.
- Nunca mostre, registre em logs, teste imprimindo ou peça ao usuário para compartilhar segredos do `.env`.
- Não afirme que uma integração externa ou operação real no Neon foi validada apenas porque os testes unitários passaram.

## Ao explicar o código

- Use linguagem simples e, quando ajudar, acompanhe uma requisição pelo fluxo entre arquivos.
- Diferencie comportamento implementado, comportamento documentado e trabalho pendente.
- Aponte os arquivos e símbolos relevantes; evite despejar arquivos inteiros ou sugerir alterações não relacionadas.
