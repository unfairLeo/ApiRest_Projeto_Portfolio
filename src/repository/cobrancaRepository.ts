// RETIREI O SUPABASE POR CONTA QUE O SUPABASE POSSUI LIMITE
import { database } from "../configuration/database";
import type { Cobranca, NovaCobranca } from "../model/cobrancaModel";

export async function findall(): Promise<Cobranca[]> {
    const { rows } = await database.query<Cobranca>(
        "SELECT *, vencimento::text AS vencimento FROM cobrancas"
    );
    return rows;
}

export async function findbyId(id: number): Promise<Cobranca | null> {
    const { rows } = await database.query<Cobranca>(
        "SELECT *, vencimento::text AS vencimento FROM cobrancas WHERE id = $1",
        [id]
    );
    return rows[0] ?? null;
}

export async function CreateCobranca(novaCobranca: NovaCobranca): Promise<Cobranca> {
    const { rows } = await database.query<Cobranca>(
        `INSERT INTO cobrancas (cliente_id, descricao, valor_original, vencimento, status)
         VALUES ($1, $2, $3, $4, $5) RETURNING *, vencimento::text AS vencimento`,
        [novaCobranca.cliente_id, novaCobranca.descricao, novaCobranca.valor_original, novaCobranca.vencimento, novaCobranca.status]
    );
    return rows[0];
}

export async function updateCobranca(
    atualizada: Partial<NovaCobranca>,
    id: number
): Promise<Cobranca | null> {
    const campos = Object.entries(atualizada);
    if (campos.length === 0) return findbyId(id);
    const sets = campos.map(([campo], index) => `${campo} = $${index + 1}`);
    const valores = campos.map(([, valor]) => valor);
    valores.push(id);
    const { rows } = await database.query<Cobranca>(
        `UPDATE cobrancas SET ${sets.join(", ")} WHERE id = $${valores.length} RETURNING *, vencimento::text AS vencimento`,
        valores
    );
    return rows[0] ?? null;
}

export async function remove(id: number): Promise<Cobranca | null> {
    const { rows } = await database.query<Cobranca>(
        "DELETE FROM cobrancas WHERE id = $1 RETURNING *, vencimento::text AS vencimento",
        [id]
    );
    return rows[0] ?? null;
}

export async function listar(): Promise<Cobranca[]> {
    return findall();
}

export async function criar(novaCobranca: NovaCobranca): Promise<Cobranca> {
    return CreateCobranca(novaCobranca);
}
