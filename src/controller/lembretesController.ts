// O controller trata as requisições HTTP de lembretes: valida os dados,
// chama o repository usando os tipos definidos no model e monta a resposta.
import type { Request, Response } from "express";
import type { Lembrete, NovoLembrete, TipoLembrete } from "../model/lembretesModel";

type LembretesRepository = {
    listar: () => Promise<Lembrete[]>;
    criar: (novoLembrete: NovoLembrete) => Promise<Lembrete>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTipoLembrete(value: unknown): value is TipoLembrete {
    return value === "D-3" || value === "D0" || value === "D+5";
}

export function criarLembretesController(repository: LembretesRepository) {
    return {
        listar: async (_req: Request, res: Response) => {
            const lembretes = await repository.listar();
            return res.status(200).json(lembretes);
        },

        criar: async (req: Request, res: Response) => {
            const corpo: unknown = req.body;

            if (!isRecord(corpo)) {
                return res.status(400).json({
                    erro: "O corpo da requisição deve ser um objeto."
                });
            }

            const { cobranca_id, tipo, canal } = corpo;

            if (
                typeof cobranca_id !== "number" ||
                !Number.isSafeInteger(cobranca_id) ||
                cobranca_id <= 0
            ) {
                return res.status(400).json({ erro: "Informe uma cobrança válida." });
            }

            if (!isTipoLembrete(tipo)) {
                return res.status(400).json({
                    erro: "O tipo deve ser D-3, D0 ou D+5."
                });
            }

            if (canal !== undefined && canal !== null && typeof canal !== "string") {
                return res.status(400).json({ erro: "O canal deve ser texto ou nulo." });
            }

            const novoLembrete: NovoLembrete = {
                cobranca_id,
                tipo,
                canal: typeof canal === "string" ? canal.trim() || null : null,
                enviado_em: new Date().toISOString()
            };

            const lembrete = await repository.criar(novoLembrete);
            return res.status(201).json(lembrete);
        }
    };
}
