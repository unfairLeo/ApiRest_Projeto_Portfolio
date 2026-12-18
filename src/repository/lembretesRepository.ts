// RETIREI O SUPABASE POR CONTA QUE O SUPABASE POSSUI LIMITE
import { database } from "../configuration/database";
import type { Lembrete, NovoLembrete } from "../model/lembretesModel";

export async function findall(): Promise<Lembrete[]> {
    const { rows } = await database.query<Lembrete>("SELECT * FROM lembretes");
    return rows;
}

export async function findbyId(id: number): Promise<Lembrete | null> {
    const { rows } = await database.query<Lembrete>(
        "SELECT * FROM lembretes WHERE id = $1",
        [id]
    );
    return rows[0] ?? null;
}

export async function CreateLembrete(novoLembrete: NovoLembrete): Promise<Lembrete> {
    const { rows } = await database.query<Lembrete>(
        `INSERT INTO lembretes (cobranca_id, tipo, canal, enviado_em)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [novoLembrete.cobranca_id, novoLembrete.tipo, novoLembrete.canal, novoLembrete.enviado_em]
    );
    return rows[0];
}

export async function updateLembrete(
    atualizado: Partial<NovoLembrete>,
    id: number
): Promise<Lembrete | null> {
    const campos = Object.entries(atualizado);
    if (campos.length === 0) return findbyId(id);
    const sets = campos.map(([campo], index) => `${campo} = $${index + 1}`);
    const valores = campos.map(([, valor]) => valor);
    valores.push(id);
    const { rows } = await database.query<Lembrete>(
        `UPDATE lembretes SET ${sets.join(", ")} WHERE id = $${valores.length} RETURNING *`,
        valores
    );
    return rows[0] ?? null;
}

export async function remove(id: number): Promise<Lembrete | null> {
    const { rows } = await database.query<Lembrete>(
        "DELETE FROM lembretes WHERE id = $1 RETURNING *",
        [id]
    );
    return rows[0] ?? null;
}

export async function listar(): Promise<Lembrete[]> {
    return findall();
}

export async function criar(novoLembrete: NovoLembrete): Promise<Lembrete> {
    return CreateLembrete(novoLembrete);
}
