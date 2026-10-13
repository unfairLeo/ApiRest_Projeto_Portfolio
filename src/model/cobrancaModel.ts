import { supabase } from "../configuration/supabase"

interface Cobranca{
    id: number,
    cliente_id: number, //Esse atributo é um fk 
    descricao: string,
    valor_original: number,
    vencimento: string,  //Aqui é uma data de calendario mas nesse caso usamos string,
    status: string
}   