# API de Cobranças

Cadastra clientes e cobranças, muda o status pela data, calcula multa e juros, registra pagamentos e envia lembretes automáticos.

**Stack:** FastAPI (ou Node) · PostgreSQL · Swagger · React (depois)

---

## Status do projeto

- [x] Semana 1: clientes, cobranças, validações
- [x] Semana 2: status automático, multa e juros
- [x] Semana 3: pagamentos e cancelamento
- [X] Semana 4: régua de lembretes (job diário; aplicar migration e validar no Neon)
- [X] Interface (painel por status) -> Adicionar filtros para a visão ficar mais dinamica
- [ ] Integrações (e-mail, WhatsApp, Pix)
- [ ] Complementos para melhorar a usabilidade do sistema

> Regra de ouro: só avance de etapa com os testes passando.

---

## Banco: 4 tabelas

| Tabela | Campos principais |
|---|---|
| **clientes** | id, nome, email, telefone |
| **cobrancas** | id, cliente_id, descricao, valor_original, vencimento, status |
| **pagamentos** | id, cobranca_id, valor_pago, data_pagamento |
| **lem bretes** | id, cobranca_id, tipo (D-3, D0, D+5), canal, enviado_em |

Ligações: cliente → várias cobranças → vários pagamentos e lembretes.

---

## Ciclo de status

```mermaid
stateDiagram-v2
    [*] --> a_vencer
    a_vencer --> vencida: passou o vencimento (job)
    a_vencer --> paga: pagamento total
    vencida --> paga: pagamento total
    a_vencer --> cancelada
    vencida --> cancelada
    paga --> [*]
    cancelada --> [*]
```

`paga` e `cancelada` são finais. Pagamento parcial só reduz o saldo.

---

## Regras (cada uma vira um teste)

- [x] 1. Cobrança nasce `a_vencer`
- [x] 2. Passou o vencimento sem pagar vira `vencida`
- [x] 3. Vencida recebe multa de 2% e juros de 1% ao mês (por dia)
- [x] 4. Pagamento total muda para `paga`
- [x] 5. Pagamento parcial mantém o status e reduz o saldo
- [ ] 6. Cobrança paga não pode ser cancelada
- [ ] 7. Cobrança cancelada não gera lembrete nem juros
- [ ] 8. Lembretes em D-3, D0 e D+5, sem duplicar
- [x] 9. Valor deve ser maior que zero
- [x] 10. Vencimento deve ser uma data válida
- [x] 11. Pagamento não pode exceder o saldo
- [x] 12. Não aceita pagamento em cobrança paga ou cancelada

<details>
<summary>Fórmulas</summary>

```
dias_atraso   = hoje - vencimento (mínimo 0)
multa         = valor_original * 0.02   (se atrasada)
juros         = valor_original * 0.01 / 30 * dias_atraso
valor_atual   = valor_original + multa + juros
saldo_devedor = valor_atual - soma(pagamentos)
```
Calcule na consulta; não grave o valor atualizado.
</details>

---

## Endpoints

| Método | Rota | Para quê |
|---|---|---|
| POST/GET | `/clientes` | Cadastrar e listar |
| POST | `/cobrancas` | Criar cobrança |
| GET | `/cobrancas?status=vencida` | Listar com filtro |
| GET | `/cobrancas/{id}` | Detalhe com juros e multa |
| GET/POST | `/pagamentos/cobranca/{id}` | Listar ou registrar pagamentos de uma cobrança |
| PATCH | `/cobrancas/{id}/cancelar` | Cancelar |
| GET | `/dashboard` | Totais e inadimplência |

---

<details>
<summary>Fluxo do pagamento</summary>

```mermaid
flowchart TD
    A[Receber pagamento] --> B{Cobrança existe?}
    B -- Não --> X1[404]
    B -- Sim --> C{Paga ou cancelada?}
    C -- Sim --> X2[409]
    C -- Não --> D{Valor > 0 e <= saldo?}
    D -- Não --> X3[400]
    D -- Sim --> E[Registrar]
    E --> F{Saldo = 0?}
    F -- Sim --> G[Status paga]
    F -- Não --> H[Mantém status]
```
</details>

<details>
<summary>Fluxo do job diário</summary>

```mermaid
flowchart TD
    A[Job diário] --> B[Buscar cobranças em aberto]
    B --> C{Venceu?}
    C -- Sim --> D[Status vencida]
    C -- Não --> E[Mantém a_vencer]
    D --> F{D+5, D0 ou D-3?}
    E --> F
    F -- Não --> Z[Fim]
    F -- Sim --> G{Já enviado?}
    G -- Sim --> Z
    G -- Não --> H[Enviar e registrar]
    H --> Z
```
</details>

---

## Como rodar

```bash
# 1. criar .env com NEON_CONECTION (connection string do Neon)
# 2. instalar dependências
# 3. aplicar migrations em migrations/ no Neon
# 4. iniciar a API
# 5. abrir /docs (Swagger)
```

Nunca suba o `.env` para o GitHub.

### Assistente Lucreza (desenvolvimento local)

Defina `GROQ_LLM` no `.env` com uma API key Groq; nunca use a chave no frontend.
Instale as dependências Python uma vez:

```bash
python -m pip install -r Agente-Auxiliar/requirements.txt
```

Inicie a API Express e o serviço Python da Lucreza juntos:

```bash
npm run dev
```

Esse comando executa os serviços em processos separados: a API Express em `http://localhost:3000` e a Lucreza em `http://localhost:8001`. Uma falha no serviço Python não encerra a API Express. Para iniciar cada processo individualmente, use `npm run dev:api` ou `npm run dev:lucreza`. O endpoint `http://localhost:8001/health` confirma a disponibilidade do serviço de IA.

## Testes

Execute os testes automatizados com:

```bash
npm test
```

Os testes usam repositórios falsos e não precisam acessar o Neon.
