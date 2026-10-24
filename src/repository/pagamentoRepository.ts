// NO REPOSITORY NÓS FAREMOS UM CRUD E
// FAREMOS BUSCA GERAL E BUSCA POR ID
// OBS: *FIZ GRANDE PARTE NA MÃO ARQUIVO REFERENCIA PARA CONSULTAS*

// importando o supabase e a model
import { supabase } from "../configuration/supabase";
import type { NovoPagamento, Pagamento } from "../model/pagamentosModel";

// EXPORTANDO UMA FUNÇÃO ASSINCRONA E LEMBRANDO QUE
// ASSINCRONO = SINTAXE NÃO IMPORTA E RODA TUDO AO MESMO TEMPO
export async function findall(): Promise<Pagamento[]>{

    // DATA  = DADODS    E  ERROR = ERRO 
 const {data, error} = await supabase.from("pagamentos").select("*");

    // NOS REPOSITORIOS SEMPRE PARAMETRIZAMOS O NOSSO
    // ERRO

    if(error){
        throw error;
    }
    // estamos definindo aqui um ALIAS da tabela
    return data as Pagamento[];
}

// BUSCA POR ID
export async function findbyId(id:number): Promise<Pagamento | null>{
     const {data, error} = await supabase.from("pagamentos")
     .select('*')
     .eq("id", id).maybeSingle();

    //  TODO PADDÃO DE REPOSITORY PARAMETRIZAMOS
    // O ERRO DECLARADO JUNTAMENTE COM OS DADOS
    if(error){
        throw error;
    }

    // | NESSE CASO É IGUAL A OU
    return data as Pagamento | null;
}

//CREATE PAYMENT
export async function CreatePagamento(pay: NovoPagamento): Promise<Pagamento>{
    // DEFINIR DADOS E ERROS
    const {data, error} = await supabase
    .from("pagamentos").insert(pay)
    .select().single();

    //PARAMETRIZAR O ERRO
    if(error){
        throw error;
    }

    return data as Pagamento;
}

// UPDATE
export async function updatePagamento(upay: Partial<NovoPagamento>, id: number): Promise<Pagamento | null>{
    // DATA = DADOS E ERROR = ERRO
    const {data, error} = await supabase
    .from("pagamentos").update(upay)
    .eq("id",id).select().maybeSingle();

    if(error){
        throw error;
    }

    return data as Pagamento | null;
}

export async function listarPorCobranca(cobrancaId: number): Promise<Pagamento[]>{
    const {data, error} = await supabase
    .from("pagamentos").select("*")
    .eq("cobranca_id", cobrancaId);

    if(error){
        throw error;
    }

    return data as Pagamento[];
}

// REMOVE
// OBS: A TIPAGEM ':', SÓ FUNCIONA VIA TS
export async function remove(id:string){
    // DATA = DADOS E ERROR = ERRO

    // AQUI NO FROM ENTRA O NOME DA TABELA DO BANCO
    const {data, error} = await supabase.from("pagamentos")
    .delete().eq('id', id).select();


    // PARAMETRIZAR O ERRO
    if(error){
        throw error;
    }
    // DEFINIR UM ALIAS(APELIDO PARA TABELA)
    return data as Payments | null;
}

export async function criar(novoPagamento: NovoPagamento): Promise<Pagamento>{
    return CreatePagamento(novoPagamento);
}