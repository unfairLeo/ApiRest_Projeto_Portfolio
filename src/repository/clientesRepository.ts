import { database } from "../configuration/database";
import type { Cliente, NovoCliente } from "../model/clientesModel";

export async function findall(): Promise<Cliente[]> {
    const { rows } = await database.query<Cliente>("SELECT * FROM clientes");
    return rows;
}

export async function findbyId(id: string): Promise<Cliente | null> {
    const { rows } = await database.query<Cliente>(
        "SELECT * FROM clientes WHERE id = $1",
        [id]
    );
    return rows[0] ?? null;
}

export async function CreateCliente(novoCliente: NovoCliente): Promise<Cliente> {
    const { rows } = await database.query<Cliente>(
        `INSERT INTO clientes (nome, email, telefone)
         VALUES ($1, $2, $3) RETURNING *`,
        [novoCliente.nome, novoCliente.email, novoCliente.telefone]
    );
    return rows[0];
}

export async function updateCliente(
    clienteAtualizado: Partial<NovoCliente>,
    id: string
): Promise<Cliente | null> {
    const campos = Object.entries(clienteAtualizado);
    if (campos.length === 0) return findbyId(id);
    const sets = campos.map(([campo], index) => `${campo} = $${index + 1}`);
    const valores = campos.map(([, valor]) => valor);
    valores.push(id);
    const { rows } = await database.query<Cliente>(
        `UPDATE clientes SET ${sets.join(", ")} WHERE id = $${valores.length} RETURNING *`,
        valores
    );
    return rows[0] ?? null;
}

export async function remove(id: string): Promise<Cliente | null> {
    const { rows } = await database.query<Cliente>(
        "DELETE FROM clientes WHERE id = $1 RETURNING *",
        [id]
    );
    return rows[0] ?? null;
}

export async function listar(): Promise<Cliente[]> {
    return findall();
}

export async function criar(novoCliente: NovoCliente): Promise<Cliente> {
    return CreateCliente(novoCliente);
}
