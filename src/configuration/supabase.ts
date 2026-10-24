// RELEMBRANDO QUE:
// DOTENV É ALGO QUE USAMOS PARA ACESSAR A VARIAVEL DO ENV
import { createClient } from '@supabase/supabase-js'
import dotenv from "dotenv";

dotenv.config();

const supaBaseUrl = process.env.SUPABASE_URL;
const supaBaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if(!supaBaseUrl || !supaBaseSecretKey){
    throw new Error("Defina SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.");
}

// CRIAR A CONEXÃO COM UM BANCO
export const supabase = createClient(supaBaseUrl, supaBaseSecretKey);