// Repository responsável pelo acesso aos dados de lembretes no Supabase.
import { supabase } from "../configuration/supabase";
import type { Lembrete, NovoLembrete } from "../model/lembretesModel";

// FIND ALL
export async function findall(): Promise<Lembrete[]> {
    const { data, error } = await supabase
        .from("lembretes")
        .select("*");

    if (error) {
        throw error;
    }

    return data as Lembrete[];
}

// FIND BY ID.
export async function findbyId(id: number): Promise<Lembrete | null> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("lembretes")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Lembrete | null;
}

// CREATE
export async function CreateLembrete(novoLembrete: NovoLembrete): Promise<Lembrete> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("lembretes")
        .insert(novoLembrete)
        .select()
        .single();

    if (error) {
        throw error;
    }

    return data as Lembrete;
}

// UPDATE
export async function updateLembrete(
    lembreteAtualizado: Partial<NovoLembrete>,
    id: number
): Promise<Lembrete | null> {
    // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("lembretes")
        .update(lembreteAtualizado)
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Lembrete | null;
}

// REMOVE
export async function remove(id: number): Promise<Lembrete | null> {
    // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("lembretes")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Lembrete | null;
}

// Métodos utilizados pelo controller.
export async function listar(): Promise<Lembrete[]> {
    return findall();
}

export async function criar(novoLembrete: NovoLembrete): Promise<Lembrete> {
    return CreateLembrete(novoLembrete);
}