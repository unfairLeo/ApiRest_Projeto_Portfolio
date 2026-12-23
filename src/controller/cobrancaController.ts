// O controller trata as requisições HTTP de cobranças: valida os dados,
// chama o repository usando os tipos definidos no model e monta a resposta.

import type { Request, Response } from "express";
import type { Cobranca, NovaCobranca } from "../model/cobrancaModel";

type CobrancaRepository = {
    listar: () => Promise<Cobranca[]>;
    criar: (novaCobranca: NovaCobranca) => Promise<Cobranca>;
    obterDetalhe?: (id: number) => Promise<(Cobranca & Record<string, unknown>) | null>;
    listarDetalhadas?: (status?: Cobranca["status"]) => Promise<(Cobranca & Record<string, unknown>)[]>;
    cancelarCobranca?: (id: number) => Promise<Cobranca>;
};

type ErroCobranca = Error & {
    code: "COBRANCA_NAO_ENCONTRADA" | "COBRANCA_PAGA" | "COBRANCA_CANCELADA";
};

function isErroCobranca(error: unknown): error is ErroCobranca {
    return error instanceof Error &&
        "code" in error &&
        (
            error.code === "COBRANCA_NAO_ENCONTRADA" ||
            error.code === "COBRANCA_PAGA" ||
            error.code === "COBRANCA_CANCELADA"
        );
}

function obterCobrancaId(parametro: string | string[] | undefined): number | null {
    if (typeof parametro !== "string" || !/^[1-9]\d*$/.test(parametro)) {
        return null;
    }

    const id = Number(parametro);
    return Number.isSafeInteger(id) ? id : null;
}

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
        listar: async (req: Request, res: Response) => {
            const statusParam = req.query?.status;
            let status: Cobranca["status"] | undefined;

            if (statusParam !== undefined) {
                if (
                    typeof statusParam !== "string" ||
                    !["a_vencer", "vencida", "paga", "cancelada"].includes(statusParam)
                ) {
                    return res.status(400).json({ erro: "Informe um status válido." });
                }
                status = statusParam as Cobranca["status"];
            }

            if (repository.listarDetalhadas) {
                const cobrancas = await repository.listarDetalhadas(status);
                return res.status(200).json(cobrancas);
            }

            const cobrancas = await repository.listar();
            return res.status(200).json(
                status
                    ? cobrancas.filter((cobranca) => cobranca.status === status)
                    : cobrancas
            );
        },

        obterDetalhe: async (req: Request, res: Response) => {
            const id = obterCobrancaId(req.params.id);
            if (id === null) {
                return res.status(400).json({ erro: "Informe uma cobrança válida." });
            }

            if (!repository.obterDetalhe) {
                return res.status(404).json({ erro: "Cobrança não foi encontrada." });
            }

            const cobranca = await repository.obterDetalhe(id);
            if (!cobranca) {
                return res.status(404).json({ erro: "Cobrança não foi encontrada." });
            }

            return res.status(200).json(cobranca);
        },

        cancelar: async (req: Request, res: Response) => {
            const id = obterCobrancaId(req.params.id);
            if (id === null) {
                return res.status(400).json({ erro: "Informe uma cobrança válida." });
            }

            if (!repository.cancelarCobranca) {
                return res.status(404).json({ erro: "Cobrança não foi encontrada." });
            }

            try {
                const cobranca = await repository.cancelarCobranca(id);
                return res.status(200).json(cobranca);
            } catch (error) {
                if (!isErroCobranca(error)) {
                    throw error;
                }

                const status = error.code === "COBRANCA_NAO_ENCONTRADA"
                    ? 404
                    : 409;

                return res.status(status).json({ erro: error.message });
            }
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
