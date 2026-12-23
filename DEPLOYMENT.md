# Deploy do Cobra

## Vercel: interface e API Express

Importe o repositório do GitHub na Vercel. A interface fica em `view/` e é
servida pelo Express nos caminhos `/view` e `/Assets`. A Vercel inclui os
arquivos de `view/` na função configurada em `vercel.json`. A raiz redireciona
para `/view/index.html`. `src/localServer.ts` é usado no desenvolvimento local.

O painel e todas as rotas da API são públicos: qualquer pessoa com o endereço
pode consultar e alterar os dados. Não use esta implantação com dados reais ou
confidenciais sem adicionar uma autenticação adequada.

Configure estas variáveis no projeto Vercel (Production e Preview, conforme
necessário):

- `NEON_CONECTION`: string de conexão PostgreSQL.
- `LUCREZA_API_URL`: URL pública base do serviço Render, sem `/chat`.
- `LUCREZA_API_TOKEN`: segredo aleatório compartilhado com o serviço Lucreza
  no Render.

Não envie arquivos `.env` nem segredos ao repositório.

## Render: Lucreza e job diário de lembretes

Crie os serviços do Render usando o `render.yaml` deste repositório. Configure
`GROQ_LLM` e `LUCREZA_API_TOKEN` no serviço Python e `NEON_CONECTION` no job
Node diário, nas configurações de ambiente do Render. O job está agendado para
12:00 UTC (09:00 no horário de Brasília).

Depois que o serviço web do Render estiver disponível, configure sua URL base
como `LUCREZA_API_URL` na Vercel e faça um novo deploy. Em produção, o navegador
envia perguntas pelo endpoint Express; em desenvolvimento local, o painel usa
`http://localhost:8001/chat`.

## Verificação inicial

1. Acesse `/health` e confirme `{"status":"ok"}`.
2. Confirme que o painel e `/Estatisticas/estatistica.html` carregam.
3. Confirme que as rotas da API respondem sem login.
4. Confirme que a Lucreza responde.

A API e o painel usam o mesmo banco. Use uma branch Neon de teste para previews
e configure credenciais de produção somente nos ambientes da Vercel e do
Render. Como o painel está público, não armazene dados pessoais ou financeiros
reais sem implementar autenticação.
