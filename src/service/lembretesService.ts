// IMPORTA AS COISAS E DEFINI ALIAS 
// PARA OS REPOSITORYS
import type { TipoLembrete, NovoLembrete } from "../model/lembretesModel";
import * as cobrancaRepository from "../repository/cobrancaRepository";
import * as lembreteRepository from "../repository/lembretesRepository";

function diasEntre(inicio: string, fim: string): number {
    const inicioMs = Date.parse(`${inicio}T00:00:00.000Z`);
    const fimMs = Date.parse(`${fim}T00:00:00.000Z`);

    if (Number.isNaN(inicioMs) || Number.isNaN(fimMs)) {
        throw new Error("Data inválida ao processar lembrete.");
    }

    return Math.round((fimMs - inicioMs) / 86_400_000);
}

// EXPORTAMOS ESSA FUNÇÃO DO SERVICE PARA USAR OS REPOSITORIES VINCULADOS
type RepositoriosLembretes = {
    cobrancas: Pick<typeof cobrancaRepository, "findall" | "updateCobranca">;
    lembretes: Pick<typeof lembreteRepository, "findall" | "criar">;
};

export async function processarLembretes(
    hoje = new Date().toISOString().slice(0, 10),
    repositorios: RepositoriosLembretes = {
        cobrancas: cobrancaRepository,
        lembretes: lembreteRepository
    }
) {
    // Use repositorios.cobrancas e repositorios.lembretes aqui.
    const cobrancas = await repositorios.cobrancas.findall();
    const lembretes = await repositorios.lembretes.findall();

    const enviados: Array<Awaited<ReturnType<typeof lembreteRepository.criar>>> = [];

    for (const cobranca of cobrancas) {
        if (cobranca.status === "paga" || cobranca.status === "cancelada") {
            continue;
        }

        if (
            cobranca.status === "a_vencer" &&
            diasEntre(cobranca.vencimento, hoje) > 0
        ) {
            await repositorios.cobrancas.updateCobranca(
                { status: "vencida" },
                cobranca.id
            );
        }

        let tipo: TipoLembrete | null = null;

        // DIAS ENTRE É UMA FUNÇÃO --> ESTAMOS CHAMANDO ELA AQUI PARA COLOCAR OS VALORES
        const diasVencer = diasEntre(hoje, cobranca.vencimento);
        const diasAtraso = diasEntre(cobranca.vencimento, hoje);

        if (diasVencer === 3) {
            tipo = "D-3";
        } else if (diasVencer === 0) {
            tipo = "D0";
        } else if (diasAtraso === 5) {
            tipo = "D+5";
        }

        if (tipo === null) {
            continue;
        }

        const jaEnviado = lembretes.some(
            lembrete =>
                lembrete.cobranca_id === cobranca.id &&
                lembrete.tipo === tipo
        );

        if (jaEnviado) {
            continue;
        }

        const novoLembrete: NovoLembrete = {
            cobranca_id: cobranca.id,
            tipo,
            canal: "sistema",
            enviado_em: new Date().toISOString()
        };

        const lembreteCriado = await repositorios.lembretes.criar(novoLembrete);
        lembretes.push(lembreteCriado);
        enviados.push(lembreteCriado);
    }

    return enviados;
}