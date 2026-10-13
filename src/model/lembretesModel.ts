import { supabase } from "../configuration/supabase"

interface Lembrete {
    id: number,
    cobranca_id: number, //É UMA FK
    tipo: string,
    canal: string | null

}