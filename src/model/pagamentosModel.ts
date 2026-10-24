export interface Pagamento {
    id: number,
    cobranca_id: number,
    valor_pago: number,
    data_pagamento: string
}
//TITULO PADRÃO PARA EXPORTAR A MODEL 
export type NovoPagamento = Omit<Pagamento, "id">