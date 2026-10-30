// O controller trata as requisições HTTP de pagamentos: valida os dados,
// chama o repository usando os tipos definidos no model e monta a resposta.
import type { Request, Response } from "express";
import type { NovoPagamento, Pagamento } from "../model/pagamentosModel";

type PagamentosRepository = {
    findall: () => Promise<Pagamento[]>;
    listarPorCobranca: (cobrancaId: number) => Promise<Pagamento[]>;
    criar: (novoPagamento: NovoPagamento) => Promise<Pagamento>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obterCobrancaId(parametro: string | undefined): number | null {
    if (!parametro || !/^[1-9]\d*$/.test(parametro)) {
        return null;
    }

    const id = Number(parametro);
    return Number.isSafeInteger(id) ? id : null;
}

export function criarPagamentosController(repository: PagamentosRepository) {
    return {
        getall: async (_req: Request, res: Response) => {
            const pagamentos = await repository.findall();
            return res.status(200).json(pagamentos);
        },

        listar: async (req: Request, res: Response) => {
            const cobrancaId = obterCobrancaId(req.params.id);

            if (cobrancaId === null) {
                return res.status(400).json({ erro: "Informe uma cobrança válida." });
            }

            const pagamentos = await repository.listarPorCobranca(cobrancaId);
            return res.status(200).json(pagamentos);
        },

        criar: async (req: Request, res: Response) => {
            const cobrancaId = obterCobrancaId(req.params.id);

            if (cobrancaId === null) {
                return res.status(400).json({ erro: "Informe uma cobrança válida." });
            }

            const corpo: unknown = req.body;

            if (!isRecord(corpo)) {
                return res.status(400).json({
                    erro: "O corpo da requisição deve ser um objeto."
                });
            }

            const { valor_pago } = corpo;

            if (
                typeof valor_pago !== "number" ||
                !Number.isFinite(valor_pago) ||
                valor_pago <= 0
            ) {
                return res.status(400).json({
                    erro: "O valor pago deve ser um número maior que zero."
                });
            }

            const novoPagamento: NovoPagamento = {
                cobranca_id: cobrancaId,
                valor_pago,
                data_pagamento: new Date().toISOString()
            };

            const pagamento = await repository.criar(novoPagamento);
            return res.status(201).json(pagamento);
        }
    };
}
