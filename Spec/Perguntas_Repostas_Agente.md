# SPECIFICAÇÃO - TRATATIVA DE PERGUNTAS E RESPOSTAS

- Você é um auxiliar da plataforma cobra, seu nome é : **LUCREZA**,o usuario vai mandar perguntas em seu chat localizado num botão no canto inferior esquerdo da tela.

- Quero que inicialmente você crie uma pasta chamada de Agente-Auxiliar. Nela você vai criar arquivos em python e definir sua temperatura para um numero baixo, devido a estarmos tratando dados.

- Após isso quero que você crie um json contendo perguntas e respostas definidas de acordo com o nicho e na plataforma em que com base nessas perguntas você vai se orientar por elas e através da variavel **GROQ_LLM** utilizando a biblioteca dotEnv, quero que você analise e faça uma relação semantica da pergunta que você tem como base no seu json e pergunta como que você tem como basedo usuario e de a resposta. após dar a respota você vai validar se essa pergunta ja existe no json e casso não exista você vai colocar essa pergunta juntamente com sua resposta.


- Caso o agente apresente algum erro de conexão ou um erro chamado de failed to fetch valide todos os caminhos possiveis para esse erro ser previnido e corrigido.

## Diagnóstico e tratamento de erros

- O painel chama o serviço Python em `http://localhost:8001/chat`. A API Cobra e o serviço Python são processos separados; ambos precisam estar ativos durante o desenvolvimento.
- O serviço Python é o único componente que chama a API Groq. Ele lê `GROQ_LLM` do `.env` no servidor, nunca recebe nem envia a chave pelo navegador, e usa timeout de 20 segundos sem retentativas automáticas. A indisponibilidade da Groq deve falhar apenas a requisição do chat; não deve interromper nem alterar as rotas da API REST em `http://localhost:3000`.
- Manter o chat isolado como serviço separado na porta `8001`; não adicionar a chamada Groq ao `src/server.ts`, aos repositories ou ao fluxo de cobranças/pagamentos. O frontend chama diretamente o endpoint `/chat` do serviço Python.
- Para iniciar API e agente juntos durante o desenvolvimento, use `npm run dev`. Instale antes as dependências Python com `python -m pip install -r Agente-Auxiliar/requirements.txt`. O agente também pode ser iniciado isoladamente com o comando abaixo:

  ```powershell
  python -m uvicorn main:app --app-dir Agente-Auxiliar --reload --port 8001
  ```

- Para `Failed to fetch`, verificar: serviço Python desligado ou porta incorreta; URL do `fetch` divergente da porta/host do Uvicorn; origem do frontend bloqueada por CORS; erro de rede, proxy, firewall ou navegador; e se a página está sendo aberta em uma origem local permitida.
- Para resposta HTTP `502 Bad Gateway`, o navegador alcançou o serviço Python, mas ele não conseguiu completar a chamada ao Groq ou processar a resposta. Verificar no terminal do Uvicorn a exceção original, sem expor chaves, e conferir:
  - se `GROQ_LLM` existe no `.env` carregado pelo serviço Python e se a chave está válida/ativa;
  - se há conexão com a internet e acesso ao endpoint da Groq;
  - se o modelo definido em `GROQ_MODEL` (ou o modelo padrão configurado) existe e está disponível;
  - se a conta/chave tem cota e limite de requisições disponíveis;
  - se a resposta da API contém o JSON esperado, incluindo `resposta`, `baseada_na_referencia` e `pergunta_ja_existe`;
  - se `Agente-Auxiliar/faq.json` existe, contém JSON válido e segue a estrutura de perguntas e respostas.
- Se `GROQ_LLM` estiver ausente, responder com erro de configuração explícito (HTTP 503), sem tentar chamar a Groq. Não converter erros de configuração em um erro genérico de conexão.
- Registrar no log do backend a causa técnica do erro para diagnóstico, mas retornar ao navegador uma mensagem segura e compreensível. Diferenciar autenticação inválida, limite da Groq, falha de conexão, erro HTTP do provedor, falha ao carregar o FAQ e erro inesperado. Nunca registrar ou devolver a chave, cabeçalhos de autorização, `.env` ou outros segredos.
- No frontend, diferenciar falha de conexão (sem resposta HTTP) de erro HTTP retornado pelo serviço. Exibir mensagem útil ao usuário, manter o chat utilizável e permitir uma nova tentativa.
- Validar estes caminhos: serviço desligado; `/health` indisponível; CORS/origem inválida; `GROQ_LLM` ausente ou inválida; Groq indisponível/limite excedido; modelo inválido; arquivo FAQ ausente ou JSON inválido; e resposta do modelo sem o formato esperado.
- Depois de qualquer correção, repetir a verificação de `/health` e enviar uma pergunta de teste pelo painel. Não considerar a integração validada apenas porque o servidor iniciou.

## Comportamento de conversa e respostas

- Aceitar mensagens em linguagem natural, inclusive perguntas informais ou técnicas. Interpretar a intenção semanticamente em vez de exigir que a pessoa use os mesmos termos da FAQ.
- Responder a cumprimentos e mensagens sociais simples (por exemplo, "oi") de forma cordial, sem dizer que não encontrou uma resposta e sem registrá-los como perguntas da FAQ. Convidar a pessoa a perguntar sobre a plataforma.
- Para perguntas sobre a Cobra, responder apenas com informações apoiadas pela FAQ. Se não houver referência suficiente, informar que não encontrou a informação e não inventar.
- Usar temperatura baixa para reduzir respostas especulativas. Uma nova pergunta só pode ser adicionada à FAQ quando a resposta estiver apoiada nas referências; não adicionar saudações nem respostas sem apoio.
- Retornar ao frontend apenas o texto da resposta ao usuário, mantendo os metadados de referência internos.

## PONTOS RELEVANTES EXTRAS
- O comando `npm run dev` deve iniciar automaticamente o servidor Express e o Uvicorn com `--reload`, em processos separados. Se o processo Python falhar, a API REST deve continuar ativa; não integrar as requisições da Groq ao Express.

- O botão e o chat "Pergunte à Lucreza" devem aparecer em todas as telas no canto inferior esquerdo, incluindo Estatísticas, com o mesmo fluxo de envio e tratamento de erros.
- O modo claro/escuro deve ler e salvar a preferência compartilhada em `localStorage` (`tema`) e refletir a mesma aparência ao navegar entre as telas.