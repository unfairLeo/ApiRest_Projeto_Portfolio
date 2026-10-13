import { supabase } from "../configuration/supabase"

// RELEMBRANDO QUE NA MODEL VAMOS FAZER DE ACORDO COM A QUANTAS TABELAS TEMOS NO BANCO

// AQUI EM INTERFACE DEFINIMOS OS TIPOS DE DADOS DO BANCO EM CODIGO DE ACORDO COM AS COLUNAS DE CADA TABELA
interface cliente{
    id: string,
    nome: string,
    email: string,
    telefone: string | null;
}