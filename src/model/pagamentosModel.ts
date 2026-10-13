import { supabase } from "../configuration/supabase"

interface Pagamentos{
    //SÓ REFORMULANDO QUE AQUI VAMOS REFERENCIAR O TIPO DE DADO DA COLUNA AO FORMMATO DE CODIGO
    id: number,
    cobranca_id: number //ELE É UMA FK
    valor_pago: number,
    data_pagamento: string
}