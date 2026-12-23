//*OBJETIVO PRINCIPAL*: VAMOS FAZER O CHART.JS PUXAR OS DADOS DIRETO DA API REST

const API_URL = "http://localhost:3000"
let graficoRecebimentos;
let graficoStatusCobrancas;

// FUNÇÃO VOLTADA AO SERVIDOR API 
// OBS O CAMINHO É A CORRESPONDENCIA DA VARIAVEL API_URL
async function buscarLista(caminho){
    // FETCH = BUSCA POR ALGO
    const resposta = await fetch(`${API_URL}${caminho}`);

    if(!resposta.ok){
        throw new Error(`Erro ${resposta.status} ao buscar ${caminho}`);
    }

    // DADOS = Resposta da requisição em json
    const dados = await resposta.json();
    
    if(!Array.isArray(dados)){
        throw new Error(`A resposta de ${caminho} não é uma lista`);
    }

    return dados;

}

// AGRUPAR OS PAGAMENTOS POR MÊS E EXIBIR NO CHART.JS
function renderizarGraficoRecebimentos(pagamentos, formatarMoeda){
    const canvas = document.querySelector("#recebimentosChart");

    if(!canvas){
        throw new Error("Não foi encontrado o canvas #recebimentosChart no HTML.");
    }

    if(typeof Chart === "undefined"){
        throw new Error("Chart.js não foi carregado. Verifique a conexão com o CDN.");
    }

    const agora = new Date();
    const meses = Array.from({ length: 6 }, (_, indice) => {
        const data = new Date(agora.getFullYear(), agora.getMonth() - 5 + indice, 1);
        const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
        const rotulo = new Intl.DateTimeFormat("pt-BR", { month: "short" })
            .format(data)
            .replace(".", "");

        return { chave, rotulo };
    });

    const totalPorMes = new Map(meses.map(mes => [mes.chave, 0]));

    pagamentos.forEach(pagamento => {
        const mesPagamento = String(pagamento.data_pagamento || "").slice(0, 7);
        const valorPago = Number(pagamento.valor_pago);

        if(totalPorMes.has(mesPagamento) && Number.isFinite(valorPago)){
            totalPorMes.set(mesPagamento, totalPorMes.get(mesPagamento) + valorPago);
        }
    });

    const estilo = getComputedStyle(document.documentElement);
    const corTexto = estilo.getPropertyValue("--mut").trim();
    const corGrade = estilo.getPropertyValue("--bd").trim();
    const corBarra = estilo.getPropertyValue("--blue").trim();

    if(graficoRecebimentos){
        graficoRecebimentos.destroy();
    }

    graficoRecebimentos = new Chart(canvas, {
        type: "bar",
        data: {
            labels: meses.map(mes => mes.rotulo),
            datasets: [{
                label: "Recebimentos",
                data: meses.map(mes => totalPorMes.get(mes.chave)),
                backgroundColor: corBarra,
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
                        label: contexto => `Recebido: ${formatarMoeda(contexto.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: corTexto }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: corGrade },
                    ticks: {
                        color: corTexto,
                        callback: valor => formatarMoeda(valor)
                    }
                }
            }
        }
    });
}

// MOSTRAR A QUANTIDADE DE COBRANCAS DE CADA STATUS EM BARRAS HORIZONTAIS
function renderizarGraficoStatus(cobrancas){
    const canvas = document.querySelector("#statusCobrancasChart");

    if(!canvas){
        throw new Error("Não foi encontrado o canvas #statusCobrancasChart no HTML.");
    }

    if(typeof Chart === "undefined"){
        throw new Error("Chart.js não foi carregado. Verifique a conexão com o CDN.");
    }

    const status = [
        { chave: "a_vencer", rotulo: "A vencer", variavel: "--blue" },
        { chave: "vencida", rotulo: "Vencida", variavel: "--red" },
        { chave: "paga", rotulo: "Paga", variavel: "--green" },
        { chave: "cancelada", rotulo: "Cancelada", variavel: "--gray" }
    ];
    const contagens = status.map(item =>
        cobrancas.filter(cobranca => cobranca.status === item.chave).length
    );
    const estilo = getComputedStyle(document.documentElement);
    const corTexto = estilo.getPropertyValue("--mut").trim();
    const cores = status.map(item =>
        estilo.getPropertyValue(item.variavel).trim()
    );
    const total = document.querySelector("#totalStatusCobrancas");

    if(total){
        total.textContent = String(cobrancas.length);
    }

    if(graficoStatusCobrancas){
        graficoStatusCobrancas.destroy();
    }

    graficoStatusCobrancas = new Chart(canvas, {
        type: "bar",
        data: {
            labels: status.map(item => item.rotulo),
            datasets: [{
                label: "Cobranças",
                data: contagens,
                backgroundColor: cores,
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
                        label: contexto => ` ${contexto.raw} cobrança(s)`
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        color: corTexto,
                        precision: 0,
                        stepSize: 1
                    },
                    grid: { display: false }
                },
                y: {
                    ticks: { color: corTexto },
                    grid: { display: false }
                }
            }
        }
    });
}

// BUSCA DAS ROTAS DAS APIS
// APÓS LINKAR COM O SERVIDOR API COMO A FUNÇÃO 'buscalista', VAMOS PARAMETRIZAR O QUE QUEREMOS BUSCAR DENTRO DA API
async function buscaRequisicoes(){
    try{
        const [cobrancas, pagamentos, clientes] = await Promise.all([
            // VAMOS UTILIZAR FUNÇÃO RESPONSAVEL POR TER ACESSO A API REST
            buscarLista("/cobrancas"),
            buscarLista("/pagamentos"),
            buscarLista("/clientes")
        ]);
        
        
        // CALCULOS FEITOS COM BASE NOS CARDS PRINCIPAIS DA TELA
        // cobrancas = vem da rota '/cobrancas'
        const totalCobrancas = cobrancas.reduce(
            (soma, cobranca) => soma + Number(cobranca.valor_original || 0),
            0
        );

        // pagamentos = vem da rota '/pagamentos'
        const totalRecebido = pagamentos.reduce(
            (soma, pagamento) => soma + Number(pagamento.valor_pago || 0),
            0
        );

        // filtra por status de cobrança e vem da rota cobrancas
        const emAberto = cobrancas.filter(cobranca =>
        cobranca.status === "a_vencer").reduce(
            (soma, cobranca) =>soma + Number(cobranca.saldo_devedor || 0), 0
        );
        
        // filtra por status também
        const emAtraso = cobrancas.filter(
            (cobranca => cobranca.status === "vencida")
        ).reduce((soma, cobranca) => soma + Number(cobranca.saldo_devedor || 0), 0);
        
        
        // ESPECIFICAR QUAL O FORMATO DA MOEDA
        const brl = valor =>
        Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
        
        // BUSCAR OS ELEMENTOS NO HTML
        document.querySelector('#totalCobrancas').textContent = brl(totalCobrancas);
        document.querySelector('#totalRecebido').textContent = brl(totalRecebido);
        document.querySelector('#totalAberto').textContent = brl(emAberto);
        document.querySelector('#totalVencido').textContent = brl(emAtraso);
        document.querySelector('#totalClientes').textContent = clientes.length;

        // CHAMADA DA FUNÇÃO DO CHART.JS
        renderizarGraficoRecebimentos(pagamentos, brl);
        renderizarGraficoStatus(cobrancas);

    }catch (erro) {
    console.error("Falha ao carregar estatísticas:", erro);
  }
}

// SINCRONIZAÇÃO DE DARK E LIGHT THEME
const themeToggle = document.querySelector("#themeToggle");
const temaSalvo = localStorage.getItem("tema");
document.documentElement.dataset.theme = temaSalvo === "dark" ? "dark" : "light";
themeToggle.checked = temaSalvo === "dark";
themeToggle.addEventListener("change", () => {
    const tema = themeToggle.checked ? "dark" : "light";
    document.documentElement.dataset.theme = tema;
    localStorage.setItem("tema", tema);
});

const lucrezaChat = document.querySelector("#lucrezaChat");
document.querySelector("#lucrezaOpen").addEventListener("click", () => {
    lucrezaChat.hidden = false;
    document.querySelector("#lucrezaOpen").setAttribute("aria-expanded", "true");
    document.querySelector("#lucrezaQuestion").focus();
});

document.querySelector("#lucrezaClose").addEventListener("click", () => {
    lucrezaChat.hidden = true;
    document.querySelector("#lucrezaOpen").setAttribute("aria-expanded", "false");
});

document.querySelector("#lucrezaForm").addEventListener("submit", async event => {
    event.preventDefault();
    const input = document.querySelector("#lucrezaQuestion");
    const pergunta = input.value.trim();
    if(!pergunta) return;

    const mensagens = document.querySelector("#lucrezaMessages");
    const mensagemUsuario = document.createElement("p");
    mensagemUsuario.className = "lucreza-message user";
    mensagemUsuario.textContent = pergunta;
    mensagens.append(mensagemUsuario);
    input.value = "";

    const botao = document.querySelector("#lucrezaForm button");
    botao.disabled = true;
    try {
        const response = await fetch("http://localhost:8001/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pergunta })
        });
        const data = await response.json();
        if(!response.ok) throw new Error(data.detail || "Não consegui responder agora.");

        const mensagemAgente = document.createElement("p");
        mensagemAgente.className = "lucreza-message";
        mensagemAgente.textContent = data.resposta;
        mensagens.append(mensagemAgente);
    } catch (error) {
        const mensagemErro = document.createElement("p");
        mensagemErro.className = "lucreza-message error";
        mensagemErro.textContent = error.message || "Não foi possível conectar à Lucreza.";
        mensagens.append(mensagemErro);
    } finally {
        botao.disabled = false;
        mensagens.scrollTop = mensagens.scrollHeight;
    }
});

buscaRequisicoes();