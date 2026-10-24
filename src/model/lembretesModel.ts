export type TipoLembrete = "D-3" | "D0" | "D+5"

export interface Lembrete {
    id: number,
    cobranca_id: number,
    tipo: TipoLembrete,
    canal: string | null,
    enviado_em: string
}
//TITULO PADRÃO PARA EXPORTAR A MODEL 
export type NovoLembrete = Omit<Lembrete, "id">