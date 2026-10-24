// Repository responsável pelo acesso aos dados de clientes no Supabase.
import { supabase } from "../configuration/supabase";
import type { Cliente, NovoCliente } from "../model/clientesModel";

// FIND ALL
export async function findall(): Promise<Cliente[]> {
    const { data, error } = await supabase
        .from("clientes")
        .select("*");

    if (error) {
        throw error;
    }

    return data as Cliente[];
}

// FIND BY ID
export async function findbyId(id: string): Promise<Cliente | null> {
    const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cliente | null;
}

// CREATE
export async function CreateCliente(novoCliente: NovoCliente): Promise<Cliente> {
    const { data, error } = await supabase
        .from("clientes")
        .insert(novoCliente)
        .select()
        .single();

    if (error) {
        throw error;
    }

    return data as Cliente;
}

//  UPDATE
export async function updateCliente(
    clienteAtualizado: Partial<NovoCliente>,
    id: string
): Promise<Cliente | null> {
    const { data, error } = await supabase
        .from("clientes")
        .update(clienteAtualizado)
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cliente | null;
}

// DELETE
export async function remove(id: string): Promise<Cliente | null> {
    
    const { data, error } = await supabase
        .from("clientes")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cliente | null;
}

// Métodos utilizados pelo controller.
export async function listar(): Promise<Cliente[]> {
    return findall();
}

export async function criar(novoCliente: NovoCliente): Promise<Cliente> {
    return CreateCliente(novoCliente);
}