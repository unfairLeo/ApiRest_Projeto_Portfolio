import app from "./app";
import { processarLembretes } from "./service/lembretesService";

const port = Number(process.env.PORT ?? 3000);
const intervaloDiario = 24 * 60 * 60 * 1000;

async function executarJobLembretes(): Promise<void> {
    try {
        const enviados = await processarLembretes();
        console.log(`Job de lembretes concluído: ${enviados.length} lembrete(s).`);
    } catch (error) {
        console.error("Falha ao executar job de lembretes:", error);
    } finally {
        setTimeout(() => {
            void executarJobLembretes();
        }, intervaloDiario);
    }
}

app.listen(port, () => {
    console.log(`API disponível em http://localhost:${port}`);
    void executarJobLembretes();
});
