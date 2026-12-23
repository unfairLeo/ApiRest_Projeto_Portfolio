const API_URL = window.location.origin;
const $ = (selector) => document.querySelector(selector);
const moeda = (value) => Number(value || 0).toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const statusInfo = [
  { key: "a_vencer", label: "A vencer", color: "--blue" },
  { key: "vencida", label: "Vencida", color: "--red" },
  { key: "paga", label: "Paga", color: "--green" },
  { key: "cancelada", label: "Cancelada", color: "--gray" }
];

let graficoRecebimentos;
let graficoStatus;

async function buscar(path) {
  const response = await fetch(`${API_URL}${path}`);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.erro || data?.message || `A API respondeu com erro ${response.status}.`);
  }
  if (!Array.isArray(data)) {
    throw new Error(`A resposta de ${path} veio em um formato inesperado.`);
  }
  return data;
}

function dataLocal(iso) {
  const [year, month, day] = String(iso || "").slice(0, 10).split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : null;
}

function ultimosMeses() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      label: new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(date)
        .replace(".", "")
    };
  });
}

function atualizarIndicadores(cobrancas, pagamentos, clientes) {
  const porStatus = Object.fromEntries(statusInfo.map(({ key }) => [key, 0]));
  let totalOriginal = 0;
  let emAberto = 0;
  let vencido = 0;

  for (const cobranca of cobrancas) {
    const status = cobranca.status;
    if (Object.hasOwn(porStatus, status)) porStatus[status] += 1;
    totalOriginal += Number(cobranca.valor_original) || 0;
    const saldo = Number(cobranca.saldo_devedor) || 0;
    if (status === "a_vencer" || status === "vencida") emAberto += saldo;
    if (status === "vencida") vencido += saldo;
  }

  const totalRecebido = pagamentos.reduce(
    (total, pagamento) => total + (Number(pagamento.valor_pago) || 0),
    0
  );
  const totalCobrancas = cobrancas.length;
  const taxaRecebimento = totalOriginal > 0
    ? Math.min(100, (totalRecebido / totalOriginal) * 100)
    : 0;

  $("#totalBilled").textContent = moeda(totalOriginal);
  $("#totalReceived").textContent = moeda(totalRecebido);
  $("#totalOpen").textContent = moeda(emAberto);
  $("#totalOverdue").textContent = moeda(vencido);
  $("#openNote").textContent = `${porStatus.a_vencer + porStatus.vencida} cobranças aguardando pagamento`;
  $("#overdueNote").textContent = `${porStatus.vencida} cobranças vencidas`;
  $("#chargeCount").textContent = totalCobrancas;
  $("#clientCount").textContent = clientes.length;
  $("#averageCharge").textContent = moeda(totalCobrancas ? totalOriginal / totalCobrancas : 0);
  $("#collectionRate").textContent = `${taxaRecebimento.toFixed(1).replace(".", ",")}%`;

  renderizarStatus(porStatus, totalCobrancas);
  renderizarRecebimentos(pagamentos);
}

function renderizarStatus(counts, total) {
  const canvas = $("#statusChart");
  const empty = $("#statusChartEmpty");
  $("#chargeCount").textContent = String(total);

  if (!total) {
    graficoStatus?.destroy();
    canvas.hidden = true;
    empty.textContent = "Ainda não há cobranças para exibir.";
    empty.hidden = false;
    return;
  }

  if (typeof Chart === "undefined") {
    throw new Error("Chart.js não carregou. Verifique a conexão e atualize a página.");
  }

  canvas.hidden = false;
  empty.hidden = true;
  graficoStatus?.destroy();
  const style = getComputedStyle(document.documentElement);
  const colors = statusInfo.map(({ color }) => style.getPropertyValue(color).trim());

  graficoStatus = new Chart(canvas, {
    type: "bar",
    data: {
      labels: statusInfo.map(({ label }) => label),
      datasets: [{
        label: "Cobranças",
        data: statusInfo.map(({ key }) => counts[key]),
        backgroundColor: colors,
        borderRadius: 6,
        barThickness: 18
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => ` ${context.raw} cobrança(s)`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0, stepSize: 1 },
          grid: { display: false }
        },
        y: { grid: { display: false } }
      }
    }
  });
}

function renderizarRecebimentos(pagamentos) {
  const meses = ultimosMeses();
  const valores = meses.map(({ year, month }) => pagamentos.reduce((sum, pagamento) => {
    const date = dataLocal(pagamento.data_pagamento);
    return date && date.getFullYear() === year && date.getMonth() === month
      ? sum + (Number(pagamento.valor_pago) || 0)
      : sum;
  }, 0));
  const canvas = $("#monthlyChart");
  const empty = $("#monthlyChartEmpty");

  if (!pagamentos.length) {
    graficoRecebimentos?.destroy();
    canvas.hidden = true;
    empty.textContent = "Ainda não há pagamentos registrados.";
    empty.hidden = false;
    return;
  }

  if (typeof Chart === "undefined") {
    throw new Error("Chart.js não carregou. Verifique a conexão e atualize a página.");
  }

  canvas.hidden = false;
  empty.hidden = true;
  graficoRecebimentos?.destroy();
  const style = getComputedStyle(document.documentElement);
  const textColor = style.getPropertyValue("--mut").trim();
  const gridColor = style.getPropertyValue("--bd").trim();
  const blue = style.getPropertyValue("--blue").trim();
  const green = style.getPropertyValue("--green").trim();

  graficoRecebimentos = new Chart(canvas, {
    type: "bar",
    data: {
      labels: meses.map(({ label }) => label),
      datasets: [{
        label: "Recebimentos",
        data: valores,
        backgroundColor: valores.map((_, index) =>
          index === meses.length - 1 ? green : blue
        ),
        borderRadius: 6,
        maxBarThickness: 42
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => `Recebido: ${moeda(context.raw)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: textColor }
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            callback: (value) => moedaCompacta(value)
          }
        }
      }
    }
  });
} 

function moedaCompacta(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}

async function carregarEstatisticas() {
  const button = $("#refreshStats");
  const error = $("#statsError");
  button.disabled = true;
  error.hidden = true;

  try {
    const [cobrancas, pagamentos, clientes] = await Promise.all([
      buscar("/cobrancas"),
      buscar("/pagamentos"),
      buscar("/clientes")
    ]);
    atualizarIndicadores(cobrancas, pagamentos, clientes);
    $("#updatedAt").textContent = `Atualizado às ${new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date())}`;
  } catch (cause) {
    error.textContent = `${cause.message} Verifique se a API está ativa e tente atualizar novamente.`;
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
}

const themeToggle = $("#themeToggle");
const savedTheme = localStorage.getItem("tema");
document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";
themeToggle.checked = savedTheme === "dark";
themeToggle.addEventListener("change", () => {
  const theme = themeToggle.checked ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("tema", theme);
});

$("#refreshStats").addEventListener("click", carregarEstatisticas);
carregarEstatisticas();