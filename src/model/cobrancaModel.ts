export type StatusCobranca =
    | "a_vencer"
    | "vencida"
    | "paga"
    | "cancelada"

export interface Cobranca {
    id: number,
    cliente_id: string,
    descricao: string,
    valor_original: number,
    vencimento: string,
    status: StatusCobranca
}

//TITULO PADRÃO PARA EXPORTAR A MODEL 
export type NovaCobranca = Omit<Cobranca, "id">