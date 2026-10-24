// O controller trata as requisições HTTP de clientes: valida os dados,
// chama o repository usando os tipos definidos no model e monta a resposta.

import type { Request, Response } from "express";
import type { Cliente, NovoCliente } from "../model/clientesModel";

type ClientesRepository = {
    listar: () => Promise<Cliente[]>;
    criar: (novoCliente: NovoCliente) => Promise<Cliente>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function criarClientesController(repository: ClientesRepository) {
    return {
        listar: async (_req: Request, res: Response) => {
            const clientes = await repository.listar();
            res.status(200).json(clientes);
        },

        criar: async (req: Request, res: Response) => {
            const corpo: unknown = req.body;

            if (!isRecord(corpo)) {
                return res.status(400).json({ erro: "O corpo da requisição deve ser um objeto." });
            }

            const { nome, email, telefone } = corpo;

            if (typeof nome !== "string" || nome.trim().length === 0) {
                return res.status(400).json({ erro: "Informe um nome válido." });
            }

            if (
                typeof email !== "string" ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
            ) {
                return res.status(400).json({ erro: "Informe um e-mail válido." });
            }

            if (
                telefone !== undefined &&
                telefone !== null &&
                typeof telefone !== "string"
            ) {
                return res.status(400).json({ erro: "O telefone deve ser texto ou nulo." });
            }

            const novoCliente: NovoCliente = {
                nome: nome.trim(),
                email: email.trim(),
                telefone: typeof telefone === "string" ? telefone.trim() || null : null
            };

            const cliente = await repository.criar(novoCliente);
            return res.status(201).json(cliente);
        }
    };
}
