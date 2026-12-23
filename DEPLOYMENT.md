# Deploy do Cobra

## Vercel: interface e API Express

Importe o repositório do GitHub na Vercel. A interface é servida de `public/`,
e a Vercel detecta a aplicação Express exportada por `src/app.ts`.
`src/localServer.ts` é usado somente no desenvolvimento local.

Configure estas variáveis no projeto Vercel (Production e Preview, conforme
necessário):

- `NEON_CONECTION`: string de conexão PostgreSQL.
- `GOOGLE_CLIENT_ID`: ID do cliente OAuth Web usado pelo Google Identity
  Services.
- `ADMIN_EMAIL`: e-mail exato da conta Google autorizada.
- `LUCREZA_API_URL`: URL pública base do serviço Render, sem `/chat`.
- `LUCREZA_API_TOKEN`: segredo aleatório compartilhado com o serviço Lucreza
  no Render.

Não envie arquivos `.env` nem arquivos JSON de client secret OAuth. O login
Google usa no navegador apenas o client ID público; a API valida o ID token e
autoriza somente o valor de `ADMIN_EMAIL`. Não existe cadastro público.

No Google Cloud Console, configure a tela de consentimento OAuth e adicione a
origem Vercel de produção (e `http://localhost:3000` para desenvolvimento) às
origens JavaScript autorizadas do cliente OAuth.

## Render: Lucreza e job diário de lembretes

Crie os serviços do Render usando o `render.yaml` deste repositório. Configure
`GROQ_LLM` e `LUCREZA_API_TOKEN` no serviço Python e `NEON_CONECTION` no job
Node diário, nas configurações de ambiente do Render. O job está agendado para
12:00 UTC (09:00 no horário de Brasília).

Depois que o serviço web do Render estiver disponível, configure sua URL base
como `LUCREZA_API_URL` na Vercel e faça um novo deploy. O navegador envia
perguntas pelo endpoint Express autenticado; ele não acessa o Render
diretamente.

## Verificação inicial

1. Acesse `/health` e confirme `{"status":"ok"}`.
2. Entre com a conta Google definida em `ADMIN_EMAIL`.
3. Confirme que uma conta Google não autorizada não acessa `/clientes` nem as
   demais rotas de dados.
4. Confirme que o painel carrega os dados e que a Lucreza responde.

A API e o painel usam o mesmo banco. Use uma branch Neon de teste para previews
e configure credenciais de produção somente nos ambientes da Vercel e do
Render.
