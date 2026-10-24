export interface Cliente {
    id: string,
    nome: string,
    email: string,
    telefone: string | null
}

export type NovoCliente = Omit<Cliente, "id">