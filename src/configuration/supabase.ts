// RELEMBRANDO QUE:
// DOTENV É ALGO QUE USAMOS PARA ACESSAR A VARIAVEL DO ENV
import { createClient } from '@supabase/supabase-js'
import dotenv from "dotenv";

dotenv.config();

const supaBaseUrl = process.env.SUPABASE_URL;
const supaBaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if(!supaBaseUrl || !supaBaseSecretKey){
    throw error; 
}

// CRIAR A CONEXÃO COM UM BANCO
export const supabase = createClient(supaBaseUrl, supaBaseSecretKey);