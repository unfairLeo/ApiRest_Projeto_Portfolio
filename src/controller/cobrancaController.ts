// O controller trata as requisições HTTP de cobranças: valida os dados,
// chama o repository usando os tipos definidos no model e monta a resposta.

import type { Request, Response } from "express";
import type { Cobranca, NovaCobranca } from "../model/cobrancaModel";

type CobrancaRepository = {
    listar: () => Promise<Cobranca[]>;
    criar: (novaCobranca: NovaCobranca) => Promise<Cobranca>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDateOnly(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function criarCobrancaController(repository: CobrancaRepository) {
    return {
        listar: async (_req: Request, res: Response) => {
            const cobrancas = await repository.listar();
            return res.status(200).json(cobrancas);
        },

        criar: async (req: Request, res: Response) => {
            const corpo: unknown = req.body;

            if (!isRecord(corpo)) {
                return res.status(400).json({
                    erro: "O corpo da requisição deve ser um objeto."
                });
            }

            const { cliente_id, descricao, valor_original, vencimento } = corpo;

            if (typeof cliente_id !== "string" || cliente_id.trim().length === 0) {
                return res.status(400).json({ erro: "Informe um cliente válido." });
            }

            if (typeof descricao !== "string" || descricao.trim().length === 0) {
                return res.status(400).json({ erro: "Informe uma descrição válida." });
            }

            if (
                typeof valor_original !== "number" ||
                !Number.isFinite(valor_original) ||
                valor_original <= 0
            ) {
                return res.status(400).json({
                    erro: "O valor original deve ser um número maior que zero."
                });
            }

            if (!isValidDateOnly(vencimento)) {
                return res.status(400).json({
                    erro: "O vencimento deve ser uma data válida no formato AAAA-MM-DD."
                });
            }

            const novaCobranca: NovaCobranca = {
                cliente_id: cliente_id.trim(),
                descricao: descricao.trim(),
                valor_original,
                vencimento,
                status: "a_vencer"
            };

            const cobranca = await repository.criar(novaCobranca);
            return res.status(201).json(cobranca);
        }
    };
}
