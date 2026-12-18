// RETIREI O SUPABASE POR CONTA QUE O SUPABASE POSSUI LIMITE
import { database } from "../configuration/database";
import type { NovoPagamento, Pagamento } from "../model/pagamentosModel";

export async function findall(): Promise<Pagamento[]> {
    const { rows } = await database.query<Pagamento>("SELECT * FROM pagamentos");
    return rows;
}

export async function findbyId(id: number): Promise<Pagamento | null> {
    const { rows } = await database.query<Pagamento>(
        "SELECT * FROM pagamentos WHERE id = $1",
        [id]
    );
    return rows[0] ?? null;
}

export async function CreatePagamento(pay: NovoPagamento): Promise<Pagamento> {
    const { rows } = await database.query<Pagamento>(
        `INSERT INTO pagamentos (cobranca_id, valor_pago, data_pagamento)
         VALUES ($1, $2, $3) RETURNING *`,
        [pay.cobranca_id, pay.valor_pago, pay.data_pagamento]
    );
    return rows[0];
}

export async function updatePagamento(
    pagamento: Partial<NovoPagamento>,
    id: number
): Promise<Pagamento | null> {
    const campos = Object.entries(pagamento);
    if (campos.length === 0) return findbyId(id);
    const sets = campos.map(([campo], index) => `${campo} = $${index + 1}`);
    const valores = campos.map(([, valor]) => valor);
    valores.push(id);
    const { rows } = await database.query<Pagamento>(
        `UPDATE pagamentos SET ${sets.join(", ")} WHERE id = $${valores.length} RETURNING *`,
        valores
    );
    return rows[0] ?? null;
}

export async function listarPorCobranca(cobrancaId: number): Promise<Pagamento[]> {
    const { rows } = await database.query<Pagamento>(
        "SELECT * FROM pagamentos WHERE cobranca_id = $1",
        [cobrancaId]
    );
    return rows;
}

export async function remove(id: number): Promise<Pagamento | null> {
    const { rows } = await database.query<Pagamento>(
        "DELETE FROM pagamentos WHERE id = $1 RETURNING *",
        [id]
    );
    return rows[0] ?? null;
}

export async function criar(novoPagamento: NovoPagamento): Promise<Pagamento> {
    return CreatePagamento(novoPagamento);
}
