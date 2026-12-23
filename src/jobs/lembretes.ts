import { database } from "../configuration/database";
import { processarLembretes } from "../service/lembretesService";

async function executar(): Promise<void> {
    try {
        const enviados = await processarLembretes();
        console.log(`Job de lembretes concluído: ${enviados.length} lembrete(s).`);
    } catch (error) {
        console.error("Falha ao executar o job de lembretes:", error);
        process.exitCode = 1;
    } finally {
        await database.end();
    }
}

void executar();
