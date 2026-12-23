const API_URL = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  ? "http://localhost:3000"
  : window.location.origin;
const $ = (selector) => document.querySelector(selector);
const moeda = (value) => Number(value || 0).toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const statusInfo = [
  { key: "a_vencer", label: "A vencer", color: "var(--blue)" },
  { key: "vencida", label: "Vencida", color: "var(--red)" },
  { key: "paga", label: "Paga", color: "var(--green)" },
  { key: "cancelada", label: "Cancelada", color: "var(--gray)" }
];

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
  const container = $("#statusBreakdown");
  if (!total) {
    container.innerHTML = '<p class="chart-empty">Ainda não há cobranças para exibir.</p>';
    return;
  }

  container.innerHTML = statusInfo.map(({ key, label, color }) => {
    const count = counts[key];
    const percentage = (count / total) * 100;
    return `
      <div class="status-item">
        <div class="status-item-heading">
          <span class="status-label"><i class="status-dot" style="--status-color:${color}"></i>${label}</span>
          <strong>${count} <span class="status-percentage">(${percentage.toFixed(0)}%)</span></strong>
        </div>
        <div class="status-track" role="progressbar" aria-label="${label}" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${total}">
          <div class="status-fill" style="--status-color:${color};width:${percentage}%"></div>
        </div>
      </div>`;
  }).join("");
}

function renderizarRecebimentos(pagamentos) {
  const meses = ultimosMeses();
  const valores = meses.map(({ year, month }) => pagamentos.reduce((sum, pagamento) => {
    const date = dataLocal(pagamento.data_pagamento);
    return date && date.getFullYear() === year && date.getMonth() === month
      ? sum + (Number(pagamento.valor_pago) || 0)
      : sum;
  }, 0));
  const maiorValor = Math.max(...valores, 0);
  const container = $("#monthlyChart");

  if (!pagamentos.length) {
    container.innerHTML = '<p class="chart-empty">Ainda não há pagamentos registrados.</p>';
    return;
  }

  container.innerHTML = meses.map(({ label }, index) => {
    const value = valores[index];
    const height = maiorValor ? Math.max(value ? 5 : 0, (value / maiorValor) * 100) : 0;
    const accessibleMonth = `${label} ${meses[index].year}`;
    return `
      <div class="month-column ${index === meses.length - 1 ? "current" : ""}" title="${accessibleMonth}: ${moeda(value)}">
        <span class="month-value">${moedaCompacta(value)}</span>
        <div class="month-track"><i class="month-bar" style="height:${height}%"></i></div>
        <span class="month-label">${label}</span>
      </div>`;
  }).join("");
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