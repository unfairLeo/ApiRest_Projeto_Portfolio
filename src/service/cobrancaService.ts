// contém as regras de negócio, 
// como impedir cancelar cobrança paga e alterar o status.

import type { Cobranca } from "../model/cobrancaModel";
import type { Pagamento } from "../model/pagamentosModel";
import * as cobrancaRepository from "../repository/cobrancaRepository";
import * as pagamentoRepository from "../repository/pagamentoRepository";

export type CobrancaServiceRepositories = {
    cobrancas: Pick<typeof cobrancaRepository, "findall" | "findbyId" | "updateCobranca">;
    pagamentos: Pick<typeof pagamentoRepository, "listarPorCobranca" | "criar">;
};

export class PagamentoError extends Error {
    constructor(
        public readonly code: "COBRANCA_NAO_ENCONTRADA" | "COBRANCA_ENCERRADA" | "VALOR_INVALIDO",
        message: string
    ) {
        super(message);
        this.name = "PagamentoError";
    }
}

// EXPORTANDO A CLASSE DE COBRANÇA ERROR
export class CobrancaError extends Error {
    constructor(
        public readonly code : "COBRANCA_NAO_ENCONTRADA"
            | "COBRANCA_PAGA"
            | "COBRANCA_CANCELADA",
        message: string
    ){
        super(message);
        this.name = "CobrancaError";
    }
} 

function centavos(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function diasEntre(inicio: string, fim: string): number {
    const dataInicio = Date.parse(`${inicio}T00:00:00.000Z`);
    const dataFim = Date.parse(`${fim}T00:00:00.000Z`);

    if (Number.isNaN(dataInicio) || Number.isNaN(dataFim)) {
        throw new Error("Data inválida ao calcular cobrança.");
    }

    return Math.floor((dataFim - dataInicio) / 86_400_000);
}

export function criarCobrancaService(
    repositories: CobrancaServiceRepositories = {
        cobrancas: cobrancaRepository,
        pagamentos: pagamentoRepository
    }
) {
    async function atualizarStatusVencida(cobranca: Cobranca, hoje: string) {
        if (cobranca.status !== "a_vencer") {
            return cobranca;
        }

        const calculo = calcularCobranca(cobranca, [], hoje);
        if (calculo.status !== "vencida") {
            return cobranca;
        }

        const atualizada = await repositories.cobrancas.updateCobranca(
            { status: "vencida" },
            cobranca.id
        );

        return atualizada ?? { ...cobranca, status: "vencida" as const };
    }

    return {
        async cancelarCobranca(cobrancaId: number) {
            const cobranca = await repositories.cobrancas.findbyId(cobrancaId);

            if (!cobranca) {
                // MOSTRA O NOVO ERRO
                throw new CobrancaError(
                    "COBRANCA_NAO_ENCONTRADA",
                    "Cobrança não foi encontrada."
                );
            }

            if (cobranca.status === "paga") {
                throw new CobrancaError(
                    "COBRANCA_PAGA",
                    "Cobrança paga não pode ser cancelada."
                );
            }

            if (cobranca.status === "cancelada") {
                throw new CobrancaError(
                    "COBRANCA_CANCELADA",
                    "A cobrança já está cancelada."
                );
            }

            const cobrancaAtualizada = await repositories.cobrancas.updateCobranca(
                { status: "cancelada" },
                cobrancaId
            );

            if (!cobrancaAtualizada) {
                throw new Error("Não foi possível cancelar a cobrança.");
            }

            return cobrancaAtualizada;
        },

        async registrarPagamento(cobrancaId: number, valor: number) {
            const cobranca = await repositories.cobrancas.findbyId(cobrancaId);

            // PARAMETRIZANDO OS ERROS
            if (!cobranca) {
                throw new PagamentoError(
                    "COBRANCA_NAO_ENCONTRADA",
                    "Cobrança não foi encontrada."
                );
            }

            if (cobranca.status === "paga" || cobranca.status === "cancelada") {
                throw new PagamentoError(
                    "COBRANCA_ENCERRADA",
                    "A cobrança foi encerrada."
                );
            }

            if (!Number.isFinite(valor) || valor <= 0) {
                throw new PagamentoError("VALOR_INVALIDO", "O valor deve ser maior que zero.");
            }

            const pagamentos = await repositories.pagamentos.listarPorCobranca(cobrancaId);
            const calculo = calcularCobranca(cobranca, pagamentos);

            if (valor > calculo.saldo_devedor) {
                throw new PagamentoError(
                    "VALOR_INVALIDO",
                    "O valor não pode exceder o saldo devedor."
                );
            }

            const pagamento = await repositories.pagamentos.criar({
                cobranca_id: cobrancaId,
                valor_pago: valor,
                data_pagamento: new Date().toISOString()
            });

            if (valor >= calculo.saldo_devedor) {
                const cobrancaAtualizada = await repositories.cobrancas.updateCobranca(
                    { status: "paga" },
                    cobrancaId
                );

                if (!cobrancaAtualizada) {
                    throw new Error("Não foi possível atualizar o status da cobrança.");
                }
            }

            return pagamento;
        },

        async obterDetalhe(cobrancaId: number, hoje = new Date().toISOString().slice(0, 10)) {
            const cobranca = await repositories.cobrancas.findbyId(cobrancaId);
            if (!cobranca) {
                return null;
            }

            const atualizada = await atualizarStatusVencida(cobranca, hoje);
            const pagamentos = await repositories.pagamentos.listarPorCobranca(cobrancaId);
            const calculo = calcularCobranca(atualizada, pagamentos, hoje);

            return {
                ...atualizada,
                ...calculo
            };
        },

        async listarDetalhadas(
            status?: Cobranca["status"],
            hoje = new Date().toISOString().slice(0, 10)
        ) {
            const cobrancas = await repositories.cobrancas.findall();
            const detalhadas = [];

            for (const cobranca of cobrancas) {
                const atualizada = await atualizarStatusVencida(cobranca, hoje);
                const pagamentos = await repositories.pagamentos.listarPorCobranca(cobranca.id);
                detalhadas.push({
                    ...atualizada,
                    ...calcularCobranca(atualizada, pagamentos, hoje)
                });
            }

            return status
                ? detalhadas.filter((cobranca) => cobranca.status === status)
                : detalhadas;
        }
    };
}

export const registrarPagamento = criarCobrancaService().registrarPagamento;

export function calcularCobranca(
    cobranca: Cobranca,
    pagamentos: Pagamento[],
    hoje = new Date().toISOString().slice(0, 10)
) {
    const encerrada = cobranca.status === "paga" || cobranca.status === "cancelada";
    const valorOriginal = Number(cobranca.valor_original);
    const diasAtraso = encerrada
        ? 0
        : Math.max(0, diasEntre(cobranca.vencimento, hoje));

    const status =
        cobranca.status === "a_vencer" && diasAtraso > 0
            ? "vencida"
            : cobranca.status;

    const multa =
        status === "vencida" && diasAtraso > 0
            ? centavos(valorOriginal * 0.02)
            : 0;

    const juros =
        status === "vencida" && diasAtraso > 0
            ? centavos(valorOriginal * 0.01 / 30 * diasAtraso)
            : 0;

    const valorAtual = centavos(valorOriginal + multa + juros);
    const totalPago = centavos(
        pagamentos.reduce((total, pagamento) => total + Number(pagamento.valor_pago), 0)
    );

    return {
        status,
        dias_atraso: diasAtraso,
        multa,
        juros,
        valor_atual: valorAtual,
        total_pago: totalPago,
        saldo_devedor: encerrada
            ? 0
            : Math.max(0, centavos(valorAtual - totalPago))
    };
}

