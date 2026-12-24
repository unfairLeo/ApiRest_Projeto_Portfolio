const API_URL = 'http://localhost:3000';
const localEnvironment = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const LUCREZA_URL = localEnvironment ? `${API_URL}/lucreza/chat` : "/lucreza/chat";


// IDEIA PRINCIPAL: *FAZER COM QUE O ENDPOINT QUE VOU CRIAR COSULTE A API REST E FIQUE DE ACORDO COM OS DADOS DAS ROTAS DA API*

// FUNÇAO QUE POSSIBILITA A ENTRADA DA CONSULTA DA API REST
async function consultarAPI(caminho){
  // TEMOS QUE ESPERAR A RESPOSTA 
  // resposta = esperar a busca no servidor da api url para podermos acessar os caminhos
    const resposta = await fetch(`${API_URL}${caminho}`);

    if(!resposta.ok){
      throw new Error(`A API respondeu com erro ${resposta.status}`);
    }

    return resposta.json();
}

// PEGAR AS ETPAS DE DENTRO DA API QUE FIZEMOS
async function carregarDadosRotasAPI(){
  try{
    const [cobrancas, clientes, pagamentos] = await Promise.all([
      consultarAPI('/cobrancas'),
      consultarAPI('/clientes'),
      consultarAPI('/pagamentos')
    ]);
    console.log({ cobrancas, clientes, pagamentos });

    // FAZ OS CACULOS A PARTIR DOS CARDS PRINCIPAIS DA TELA DE ESTATISTICAS
    const totalCobrado = cobrancas.reduce(
      (total, cobranca) => total + Number(cobranca.valor_original || 0),
      0);

    const totalRecebido = pagamentos.reduce(
      (total, pagamento) => total + Number(pagamento.valor_pago || 0),
      0);

    const cobrancasEmAberto = cobrancas.filter(
      (cobranca) => cobranca.status === "a_vencer" || cobranca.status === "vencida");

    const cobrancasEmAtraso = cobrancas.filter(
      (cobranca) => cobranca.status === "vencida");

    const totalEmAberto = cobrancasEmAberto.reduce(
      (total, cobranca) => total + Number(cobranca.saldo_devedor || 0),
      0);

    const totalEmAtraso = cobrancasEmAtraso.reduce(
      (total, cobranca) => total + Number(cobranca.saldo_devedor || 0),
      0);

    // ACHANDO OS IDS OU CLASSE NO HTML
    document.querySelector("#totalBilled").textContent = converterParaBRL(totalCobrado);
    document.querySelector("#totalReceived").textContent = converterParaBRL(totalRecebido);
    document.querySelector("#totalOpen").textContent = converterParaBRL(totalEmAberto);
    document.querySelector("#totalOverdue").textContent = converterParaBRL(totalEmAtraso);
    document.querySelector("#openNote").textContent =
      `${cobrancasEmAberto.length} cobranças aguardando pagamento`;
    document.querySelector("#overdueNote").textContent =
      `${cobrancasEmAtraso.length} cobranças vencidas`;
    document.querySelector("#chargeCount").textContent = cobrancas.length;
    document.querySelector("#clientCount").textContent = clientes.length;
    document.querySelector("#averageCharge").textContent =
      converterParaBRL(cobrancas.length ? totalCobrado / cobrancas.length : 0);
    document.querySelector("#collectionRate").textContent = `${(totalCobrado ? (totalRecebido / totalCobrado) * 100 : 0).toFixed(1).replace(".", ",")}%`;

    const statusInfo = [
      { key: "a_vencer", label: "A vencer", color: "--blue" },
      { key: "vencida", label: "Vencida", color: "--red" },
      { key: "paga", label: "Paga", color: "--green" },
      { key: "cancelada", label: "Cancelada", color: "--gray" }
    ];
    const quantidadePorStatus = Object.fromEntries(
      statusInfo.map(({ key }) => [
        key,
        cobrancas.filter((cobranca) => cobranca.status === key).length
      ])
    );
    document.querySelector("#statusBreakdown").innerHTML = statusInfo.map(
      ({ key, label, color }) => {
        const quantidade = quantidadePorStatus[key];
        const percentual = cobrancas.length ? (quantidade / cobrancas.length) * 100 : 0;
        return `
          <div class="status-item">
            <div class="status-item-heading">
              <span class="status-label"><i class="status-dot" style="--status-color:var(${color})"></i>${label}</span>
              <strong>${quantidade} <span class="status-percentage">(${percentual.toFixed(0)}%)</span></strong>
            </div>
            <div class="status-track">
              <div class="status-fill" style="--status-color:var(${color});width:${percentual}%"></div>
            </div>
          </div>`;
      }
    ).join("");

    const meses = Array.from({ length: 6 }, (_, index) => {
      const agora = new Date();
      return new Date(agora.getFullYear(), agora.getMonth() - 5 + index, 1);
    });
    const valoresMensais = meses.map((mes) => pagamentos.reduce((soma, pagamento) => {
      const data = new Date(`${pagamento.data_pagamento}`.slice(0, 10) + "T00:00:00");
      return data.getFullYear() === mes.getFullYear() && data.getMonth() === mes.getMonth()
        ? soma + Number(pagamento.valor_pago || 0)
        : soma;
    }, 0));
    const maiorValorMensal = Math.max(...valoresMensais, 0);
    document.querySelector("#monthlyChart").innerHTML = meses.map((mes, index) => {
      const valor = valoresMensais[index];
      const altura = maiorValorMensal ? (valor / maiorValorMensal) * 100 : 0;
      const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(mes)
        .replace(".", "");
      return `
        <div class="month-column ${index === meses.length - 1 ? "current" : ""}">
          <span class="month-value">${converterParaBRL(valor)}</span>
          <div class="month-track"><i class="month-bar" style="height:${altura}%"></i></div>
          <span class="month-label">${nomeMes}</span>
        </div>`;
    }).join("");

    window.graficoBarras.data.labels = ["Cobrado", "Recebido"];
    window.graficoBarras.data.datasets[0].data = [totalCobrado, totalRecebido];
    window.graficoBarras.update();
    window.graficoBarrasHorizontais.data.labels = statusInfo.map(({ label }) => label);
    window.graficoBarrasHorizontais.data.datasets[0].data =
      statusInfo.map(({ key }) => quantidadePorStatus[key]);
    window.graficoBarrasHorizontais.data.datasets[0].backgroundColor =
      statusInfo.map(({ color }) => obterCorCSS(color));
    window.graficoBarrasHorizontais.data.datasets[0].borderColor =
      statusInfo.map(({ color }) => obterCorCSS(color));
    window.graficoBarrasHorizontais.update();

    // DEFINE UM horario em que foi modificado
    document.querySelector("#updatedAt").textContent =
      `Atualizado às ${new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date())}`;

  } catch (erro) {
    console.error("Não foi possível carregar os dados da API:", erro);
    document.querySelector("#statsError").textContent = `Não foi possível carregar os dados da API: ${erro instanceof Error ? erro.message : erro}`;
    document.querySelector("#statsError").hidden = false;
  }
}

document.querySelector("#refreshStats").addEventListener("click", carregarDadosRotasAPI);
carregarDadosRotasAPI();

// CONVERTER PARA REAL
function converterParaBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function obterCorCSS(variavel) {
  return getComputedStyle(document.documentElement).getPropertyValue(variavel).trim();
}

// GRAFICOS CHART.JS
window.graficoBarras = new Chart(document.querySelector("#barChart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [{
      label: "Valores",
      data: [],
      backgroundColor: [obterCorCSS("--blue"), obterCorCSS("--green")],
      borderColor: [obterCorCSS("--blue"), obterCorCSS("--green")],
      borderWidth: 1
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false
  }
});

window.graficoBarrasHorizontais = new Chart(
  document.querySelector("#horizontalBarChart"),
  {
    type: "bar",
    data: {
      labels: [],
      datasets: [{
        label: "Valores",
        data: [],
        backgroundColor: [
          obterCorCSS("--blue"),
          obterCorCSS("--red"),
          obterCorCSS("--green"),
          obterCorCSS("--gray")
        ],
        borderColor: [
          obterCorCSS("--blue"),
          obterCorCSS("--red"),
          obterCorCSS("--green"),
          obterCorCSS("--gray")
        ],
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false
    }
  }
);

// DESENHO DO LUCREZAVIA JS
const lucrezaChat = document.querySelector("#lucrezaChat");
const lucrezaOpen = document.querySelector("#lucrezaOpen");
const lucrezaMessages = document.querySelector("#lucrezaMessages");

lucrezaOpen.addEventListener("click", () => {
  lucrezaChat.hidden = false;
  lucrezaOpen.setAttribute("aria-expanded", "true");
  document.querySelector("#lucrezaQuestion").focus();
});

document.querySelector("#lucrezaClose").addEventListener("click", () => {
  lucrezaChat.hidden = true;
  lucrezaOpen.setAttribute("aria-expanded", "false");
});

document.querySelector("#lucrezaForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.querySelector("#lucrezaQuestion");
  const pergunta = input.value.trim();
  if (pergunta.length < 2) return;

  const mensagemUsuario = document.createElement("p");
  mensagemUsuario.className = "lucreza-message user";
  mensagemUsuario.textContent = pergunta;
  lucrezaMessages.append(mensagemUsuario);
  input.value = "";

  const botao = document.querySelector("#lucrezaForm button");
  botao.disabled = true;
  try {
    const response = await fetch(LUCREZA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pergunta })
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.detail || data?.erro || `O serviço respondeu com erro ${response.status}.`);
    }
    if (typeof data?.resposta !== "string" || !data.resposta.trim()) {
      throw new Error("O serviço respondeu em um formato inesperado. Tente novamente.");
    }

    const mensagemAgente = document.createElement("p");
    mensagemAgente.className = "lucreza-message";
    mensagemAgente.textContent = data.resposta;
    lucrezaMessages.append(mensagemAgente);
  } catch (error) {
    const mensagemErro = document.createElement("p");
    mensagemErro.className = "lucreza-message error";
    mensagemErro.textContent = error instanceof TypeError
      ? "Não foi possível conectar à Lucreza. Verifique se a API e o serviço do agente estão ativos e tente novamente."
      : error instanceof Error
        ? error.message
        : "Ocorreu um erro inesperado. Tente novamente.";
    lucrezaMessages.append(mensagemErro);
  } finally {
    botao.disabled = false;
    lucrezaMessages.scrollTop = lucrezaMessages.scrollHeight;
  }
});
