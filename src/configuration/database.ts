// TA CONECTADO
// LEMBRANDO QUE O DOTENV ACESSSA AS VARIAVEIS DO ENV PARA PODERMOS USAR AQUI A APLICAÇÃO

import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

const connectionString = process.env.NEON_CONECTION;

if (!connectionString) {
    throw new Error("Defina NEON_CONECTION no arquivo .env.");
}

export const database = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});
