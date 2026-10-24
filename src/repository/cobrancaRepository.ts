// Repository responsável pelo acesso aos dados de cobranças no Supabase.
import { supabase } from "../configuration/supabase";
import type { Cobranca, NovaCobranca } from "../model/cobrancaModel";

// FIND ALL
export async function findall(): Promise<Cobranca[]> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("cobrancas")
        .select("*");

    if (error) {
        throw error;
    }

    return data as Cobranca[];
}

//FIND BY ID
export async function findbyId(id: number): Promise<Cobranca | null> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("cobrancas")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cobranca | null;
}

// CREATE
export async function CreateCobranca(novaCobranca: NovaCobranca): Promise<Cobranca> {
       // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA 
    const { data, error } = await supabase
        .from("cobrancas")
        .insert(novaCobranca)
        .select()
        .single();

    if (error) {
        throw error;
    }

    return data as Cobranca;
}

// UPDATE
export async function updateCobranca(
    cobrancaAtualizada: Partial<NovaCobranca>,
    id: number
): Promise<Cobranca | null> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("cobrancas")
        .update(cobrancaAtualizada)
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cobranca | null;
}

// DELETE
export async function remove(id: number): Promise<Cobranca | null> {
        // LEMBRANDO: DATA = DADOS E ERROR = ERRO
    // OBS: NO FROM NAS PROPRIEDADES DO SUPABASE É O NOME
    //  DA TABELA
    const { data, error } = await supabase
        .from("cobrancas")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data as Cobranca | null;
}

// Métodos utilizados pelo controller.
export async function listar(): Promise<Cobranca[]> {
    return findall();
}

export async function criar(novaCobranca: NovaCobranca): Promise<Cobranca> {
    return CreateCobranca(novaCobranca);
}