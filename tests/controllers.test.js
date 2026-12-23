import { processarLembretes } from "../src/service/lembretesService.ts";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { criarClientesController } from "../src/controller/clientesController.ts";
import { criarCobrancaController } from "../src/controller/cobrancaController.ts";
import { criarLembretesController } from "../src/controller/lembretesController.ts";
import { criarPagamentosController } from "../src/controller/pagamentosController.ts";
import { criarAutenticacaoGoogle } from "../src/middleware/googleAuth.ts";
import {
    criarCobrancaService,
    calcularCobranca,
    PagamentoError,
    CobrancaError
} from "../src/service/cobrancaService.ts";

function criarResposta() {
    return {
        statusCode: undefined,
        body: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

async function chamar(handler, requisicao = {}) {
    const resposta = criarResposta();
    await handler(requisicao, resposta);
    return resposta;
}

describe("controller de clientes", () => {
    it("cria cliente válido, normalizando os campos de texto", async () => {
        let enviado;
        const controller = criarClientesController({
            listar: async () => [],
            criar: async (cliente) => {
                enviado = cliente;
                return { id: "cliente-1", ...cliente };
            }
        });

        const resposta = await chamar(controller.criar, {
            body: { nome: " Ana ", email: " ana@example.com ", telefone: " 11999999999 " }
        });

        assert.equal(resposta.statusCode, 201);
        assert.deepEqual(enviado, {
            nome: "Ana",
            email: "ana@example.com",
            telefone: "11999999999"
        });
    });

    it("rejeita corpo que não seja objeto", async () => {
        const controller = criarClientesController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.criar, { body: null });

        assert.equal(resposta.statusCode, 400);
    });

    it("rejeita nome vazio, e-mail inválido e telefone que não seja texto", async () => {
        const controller = criarClientesController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        for (const body of [
            { nome: " ", email: "ana@example.com" },
            { nome: "Ana", email: "email-invalido" },
            { nome: "Ana", email: "ana@example.com", telefone: 123 }
        ]) {
            const resposta = await chamar(controller.criar, { body });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("lista clientes com status 200", async () => {
        const clientes = [{ id: "cliente-1", nome: "Ana" }];
        const controller = criarClientesController({
            listar: async () => clientes,
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar);

        assert.equal(resposta.statusCode, 200);
        assert.equal(resposta.body, clientes);
    });
});

describe("controller de cobranças", () => {
    it("cria cobrança válida com status inicial a_vencer", async () => {
        let enviada;
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async (cobranca) => {
                enviada = cobranca;
                return { id: 1, ...cobranca };
            }
        });

        const resposta = await chamar(controller.criar, {
            body: {
                cliente_id: "cliente-1",
                descricao: "Mensalidade",
                valor_original: 100,
                vencimento: "2026-12-01"
            }
        });

        assert.equal(resposta.statusCode, 201);
        assert.deepEqual(enviada, {
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "a_vencer"
        });
    });

    it("rejeita cobrança com campos obrigatórios inválidos", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        for (const body of [
            { cliente_id: "", descricao: "Mensalidade", valor_original: 100, vencimento: "2026-12-01" },
            { cliente_id: "cliente-1", descricao: " ", valor_original: 100, vencimento: "2026-12-01" },
            { cliente_id: "cliente-1", descricao: "Mensalidade", valor_original: 0, vencimento: "2026-12-01" },
            { cliente_id: "cliente-1", descricao: "Mensalidade", valor_original: 100, vencimento: "2026-02-30" }
        ]) {
            const resposta = await chamar(controller.criar, { body });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("rejeita valor não numérico e data fora do formato esperado", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });
        const base = {
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01"
        };

        for (const body of [
            { ...base, valor_original: "100" },
            { ...base, vencimento: "01/12/2026" }
        ]) {
            const resposta = await chamar(controller.criar, { body });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("lista cobranças com status 200", async () => {
        const cobrancas = [{ id: 1, descricao: "Mensalidade" }];
        const controller = criarCobrancaController({
            listar: async () => cobrancas,
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar);

        assert.equal(resposta.statusCode, 200);
        assert.equal(resposta.body, cobrancas);
    });

    it("filtra cobranças por status válido", async () => {
        const cobrancas = [
            { id: 1, status: "vencida" },
            { id: 2, status: "a_vencer" }
        ];
        const controller = criarCobrancaController({
            listar: async () => cobrancas,
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar, { query: { status: "vencida" } });

        assert.equal(resposta.statusCode, 200);
        assert.deepEqual(resposta.body, [cobrancas[0]]);
    });

    it("rejeita filtro de status inválido", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar, { query: { status: "atrasada" } });

        assert.equal(resposta.statusCode, 400);
    });

    it("retorna o detalhe calculado de uma cobrança", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            obterDetalhe: async (id) => ({
                id,
                status: "vencida",
                valor_atual: 103,
                saldo_devedor: 103
            })
        });

        const resposta = await chamar(controller.obterDetalhe, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 200);
        assert.equal(resposta.body.id, 12);
        assert.equal(resposta.body.valor_atual, 103);
    });

    it("retorna 404 quando o detalhe não encontra a cobrança", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            obterDetalhe: async () => null
        });

        const resposta = await chamar(controller.obterDetalhe, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 404);
    });

    it("cancela uma cobrança por HTTP", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            cancelarCobranca: async (id) => ({
                id,
                cliente_id: "cliente-1",
                descricao: "Mensalidade",
                valor_original: 100,
                vencimento: "2026-12-01",
                status: "cancelada"
            })
        });

        const resposta = await chamar(controller.cancelar, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 200);
        assert.equal(resposta.body.status, "cancelada");
    });

    it("rejeita cancelamento de cobrança paga por HTTP", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            cancelarCobranca: async () => {
                throw Object.assign(new Error("Cobrança paga não pode ser cancelada."), {
                    code: "COBRANCA_PAGA"
                });
            }
        });

        const resposta = await chamar(controller.cancelar, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 409);
        assert.equal(resposta.body.erro, "Cobrança paga não pode ser cancelada.");
    });

    it("retorna 404 quando o cancelamento não encontra a cobrança", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            cancelarCobranca: async () => {
                throw Object.assign(new Error("Cobrança não foi encontrada."), {
                    code: "COBRANCA_NAO_ENCONTRADA"
                });
            }
        });

        const resposta = await chamar(controller.cancelar, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 404);
        assert.equal(resposta.body.erro, "Cobrança não foi encontrada.");
    });

    it("retorna 409 quando a cobrança já está cancelada", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar"),
            cancelarCobranca: async () => {
                throw new CobrancaError(
                    "COBRANCA_CANCELADA",
                    "A cobrança já está cancelada."
                );
            }
        });

        const resposta = await chamar(controller.cancelar, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 409);
        assert.equal(resposta.body.erro, "A cobrança já está cancelada.");
    });

    it("rejeita o cancelamento sem identificador válido", async () => {
        const controller = criarCobrancaController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        for (const id of ["abc", ["12", "13"]]) {
            const resposta = await chamar(controller.cancelar, { params: { id } });
            assert.equal(resposta.statusCode, 400);
        }
    });
});

describe("controller de pagamentos", () => {
    it("rejeita identificador de cobrança inválido", async () => {
        const controller = criarPagamentosController({
            findall: async () => [],
            listarPorCobranca: async () => [],
            registrarPagamento: async () => assert.fail("não deveria criar")
        });

        for (const id of ["0", ["12", "13"]]) {
            const resposta = await chamar(controller.criar, {
                params: { id },
                body: { valor_pago: 50 }
            });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("rejeita valor de pagamento inválido", async () => {
        const controller = criarPagamentosController({
            findall: async () => [],
            listarPorCobranca: async () => [],
            registrarPagamento: async () => assert.fail("não deveria criar")
        });

        for (const valor_pago of [0, -1, "50", Number.NaN]) {
            const resposta = await chamar(controller.criar, {
                params: { id: "12" },
                body: { valor_pago }
            });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("cria pagamento válido associado à cobrança e com data ISO", async () => {
        let enviado;
        const controller = criarPagamentosController({
            findall: async () => [],
            listarPorCobranca: async () => [],
            registrarPagamento: async (cobrancaId, valor) => {
                enviado = { cobranca_id: cobrancaId, valor_pago: valor };
                return { id: 1, ...enviado, data_pagamento: "2026-11-13T00:00:00.000Z" };
            }
        });

        const resposta = await chamar(controller.criar, {
            params: { id: "12" },
            body: { valor_pago: 50 }
        });

        assert.equal(resposta.statusCode, 201);
        assert.equal(enviado.cobranca_id, 12);
        assert.equal(enviado.valor_pago, 50);
        assert.equal(Number.isNaN(Date.parse(resposta.body.data_pagamento)), false);
    });

    it("converte erros do service em respostas HTTP", async () => {
        const casos = [
            ["COBRANCA_NAO_ENCONTRADA", 404],
            ["COBRANCA_ENCERRADA", 409],
            ["VALOR_INVALIDO", 400]
        ];

        for (const [code, status] of casos) {
            const controller = criarPagamentosController({
                findall: async () => [],
                listarPorCobranca: async () => [],
                registrarPagamento: async () => {
                    throw Object.assign(new Error("Falha de pagamento"), { code });
                }
            });

            const resposta = await chamar(controller.criar, {
                params: { id: "12" },
                body: { valor_pago: 50 }
            });

            assert.equal(resposta.statusCode, status);
            assert.equal(resposta.body.erro, "Falha de pagamento");
        }
    });

    it("lista pagamentos de uma cobrança válida", async () => {
        const pagamentos = [{ id: 1, cobranca_id: 12, valor_pago: 50 }];
        let idConsultado;
        const controller = criarPagamentosController({
            findall: async () => [],
            listarPorCobranca: async (id) => {
                idConsultado = id;
                return pagamentos;
            },
            registrarPagamento: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar, { params: { id: "12" } });

        assert.equal(resposta.statusCode, 200);
        assert.equal(idConsultado, 12);
        assert.equal(resposta.body, pagamentos);
    });
});

describe("cálculo de cobranças", () => {
    it("mantém cobrança antes do vencimento em a_vencer", () => {
        const calculo = calcularCobranca({
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-10",
            status: "a_vencer"
        }, [], "2026-12-01");

        assert.equal(calculo.status, "a_vencer");
        assert.equal(calculo.dias_atraso, 0);
        assert.equal(calculo.multa, 0);
        assert.equal(calculo.juros, 0);
        assert.equal(calculo.saldo_devedor, 100);
    });

    it("calcula multa de 2% e juros proporcionais aos dias em atraso", () => {
        const calculo = calcularCobranca({
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "a_vencer"
        }, [], "2026-12-31");

        assert.equal(calculo.status, "vencida");
        assert.equal(calculo.dias_atraso, 30);
        assert.equal(calculo.multa, 2);
        assert.equal(calculo.juros, 1);
        assert.equal(calculo.valor_atual, 103);
        assert.equal(calculo.saldo_devedor, 103);
    });

    it("não cobra juros ou saldo para cobrança paga ou cancelada", () => {
        for (const status of ["paga", "cancelada"]) {
            const calculo = calcularCobranca({
                id: 12,
                cliente_id: "cliente-1",
                descricao: "Mensalidade",
                valor_original: 100,
                vencimento: "2026-11-01",
                status
            }, [], "2026-12-01");

            assert.equal(calculo.dias_atraso, 0);
            assert.equal(calculo.multa, 0);
            assert.equal(calculo.juros, 0);
            assert.equal(calculo.saldo_devedor, 0);
        }
    });

    it("reduz o saldo pelos pagamentos registrados", () => {
        const calculo = calcularCobranca({
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "vencida"
        }, [{
            id: 1,
            cobranca_id: 12,
            valor_pago: 40,
            data_pagamento: "2026-12-10T00:00:00.000Z"
        }], "2026-12-31");

        assert.equal(calculo.total_pago, 40);
        assert.equal(calculo.saldo_devedor, 63);
    });
});

describe("service de cancelamento", () => {
    function criarService(cobranca) {
        const atualizacoes = [];
        const service = criarCobrancaService({
            cobrancas: {
                findbyId: async () => cobranca,
                updateCobranca: async (campos, id) => {
                    atualizacoes.push({ campos, id });
                    return { ...cobranca, ...campos };
                }
            },
            pagamentos: {
                listarPorCobranca: async () => [],
                criar: async (pagamento) => ({ id: 1, ...pagamento })
            }
        });

        return { service, atualizacoes };
    }

    it("cancela uma cobrança em aberto", async () => {
        const cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "a_vencer"
        };
        const { service, atualizacoes } = criarService(cobranca);

        const cancelada = await service.cancelarCobranca(12);

        assert.equal(cancelada.status, "cancelada");
        assert.deepEqual(atualizacoes, [
            { campos: { status: "cancelada" }, id: 12 }
        ]);
    });

    it("rejeita o cancelamento de uma cobrança paga", async () => {
        const cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "paga"
        };
        const { service, atualizacoes } = criarService(cobranca);

        await assert.rejects(
            service.cancelarCobranca(12),
            (error) => error instanceof Error &&
                error.code === "COBRANCA_PAGA"
        );
        assert.deepEqual(atualizacoes, []);
    });

    it("rejeita o cancelamento de uma cobrança inexistente", async () => {
        const { service, atualizacoes } = criarService(null);

        await assert.rejects(
            service.cancelarCobranca(12),
            (error) => error instanceof Error &&
                error.code === "COBRANCA_NAO_ENCONTRADA"
        );
        assert.deepEqual(atualizacoes, []);
    });

    it("rejeita o cancelamento repetido de uma cobrança já cancelada", async () => {
        const cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "cancelada"
        };
        const { service, atualizacoes } = criarService(cobranca);

        await assert.rejects(
            service.cancelarCobranca(12),
            (error) => error instanceof CobrancaError &&
                error.code === "COBRANCA_CANCELADA"
        );
        assert.deepEqual(atualizacoes, []);
    });

    it("rejeita quando a cobrança não pode ser atualizada no banco", async () => {
        const cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "vencida"
        };
        const service = criarCobrancaService({
            cobrancas: {
                findbyId: async () => cobranca,
                updateCobranca: async () => null
            },
            pagamentos: {
                listarPorCobranca: async () => [],
                criar: async (pagamento) => ({ id: 1, ...pagamento })
            }
        });

        await assert.rejects(
            service.cancelarCobranca(12),
            /Não foi possível cancelar a cobrança/
        );
    });
});

describe("service de pagamentos", () => {
    function criarService({
        cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2099-01-01",
            status: "a_vencer"
        },
        pagamentos = []
    } = {}) {
        const atualizacoes = [];
        let pagamentoCriado;
        const service = criarCobrancaService({
            cobrancas: {
                findbyId: async () => cobranca,
                updateCobranca: async (campos, id) => {
                    atualizacoes.push({ campos, id });
                    return { ...cobranca, ...campos };
                }
            },
            pagamentos: {
                listarPorCobranca: async () => pagamentos,
                criar: async (pagamento) => {
                    pagamentoCriado = pagamento;
                    return { id: 1, ...pagamento };
                }
            }
        });

        return {
            service,
            atualizacoes,
            getPagamentoCriado: () => pagamentoCriado
        };
    }

    it("registra pagamento parcial sem encerrar a cobrança", async () => {
        const { service, atualizacoes, getPagamentoCriado } = criarService();

        const pagamento = await service.registrarPagamento(12, 40);

        assert.equal(pagamento.cobranca_id, 12);
        assert.equal(pagamento.valor_pago, 40);
        assert.equal(Number.isNaN(Date.parse(pagamento.data_pagamento)), false);
        assert.deepEqual(atualizacoes, []);
        assert.equal(getPagamentoCriado().valor_pago, 40);
    });

    it("marca a cobrança como paga quando o pagamento quita o saldo", async () => {
        const { service, atualizacoes } = criarService();

        await service.registrarPagamento(12, 100);

        assert.deepEqual(atualizacoes, [
            { campos: { status: "paga" }, id: 12 }
        ]);
    });

    it("rejeita pagamento acima do saldo sem gravá-lo", async () => {
        const { service, getPagamentoCriado } = criarService();

        await assert.rejects(
            service.registrarPagamento(12, 101),
            (error) => error instanceof PagamentoError && error.code === "VALOR_INVALIDO"
        );
        assert.equal(getPagamentoCriado(), undefined);
    });

    it("rejeita cobrança inexistente sem gravar pagamento", async () => {
        const { service, getPagamentoCriado } = criarService({ cobranca: null });

        await assert.rejects(
            service.registrarPagamento(12, 50),
            (error) => error instanceof PagamentoError &&
                error.code === "COBRANCA_NAO_ENCONTRADA"
        );
        assert.equal(getPagamentoCriado(), undefined);
    });

    it("rejeita cobranças pagas ou canceladas", async () => {
        for (const status of ["paga", "cancelada"]) {
            const cobranca = {
                id: 12,
                cliente_id: "cliente-1",
                descricao: "Mensalidade",
                valor_original: 100,
                vencimento: "2099-01-01",
                status
            };
            const { service, getPagamentoCriado } = criarService({ cobranca });

            await assert.rejects(
                service.registrarPagamento(12, 50),
                (error) => error instanceof PagamentoError &&
                    error.code === "COBRANCA_ENCERRADA"
            );
            assert.equal(getPagamentoCriado(), undefined);
        }
    });

    it("calcula o saldo restante antes de aceitar outro pagamento", async () => {
        const pagamentoAnterior = {
            id: 1,
            cobranca_id: 12,
            valor_pago: 40,
            data_pagamento: "2026-11-12T00:00:00.000Z"
        };
        const { service, atualizacoes } = criarService({
            pagamentos: [pagamentoAnterior]
        });

        await service.registrarPagamento(12, 60);

        assert.deepEqual(atualizacoes, [
            { campos: { status: "paga" }, id: 12 }
        ]);
    });

    it("persiste vencida e retorna o detalhe com multa e juros", async () => {
        const cobranca = {
            id: 12,
            cliente_id: "cliente-1",
            descricao: "Mensalidade",
            valor_original: 100,
            vencimento: "2026-12-01",
            status: "a_vencer"
        };
        const atualizacoes = [];
        const service = criarCobrancaService({
            cobrancas: {
                findbyId: async () => cobranca,
                updateCobranca: async (campos, id) => {
                    atualizacoes.push({ campos, id });
                    return { ...cobranca, ...campos };
                }
            },
            pagamentos: {
                listarPorCobranca: async () => [],
                criar: async (pagamento) => ({ id: 1, ...pagamento })
            }
        });

        const detalhe = await service.obterDetalhe(12, "2026-12-31");

        assert.deepEqual(atualizacoes, [
            { campos: { status: "vencida" }, id: 12 }
        ]);
        assert.equal(detalhe.status, "vencida");
        assert.equal(detalhe.multa, 2);
        assert.equal(detalhe.juros, 1);
        assert.equal(detalhe.valor_atual, 103);
    });
});

describe("controller de lembretes", () => {
    it("cria lembrete válido e usa canal nulo quando omitido", async () => {
        let enviado;
        const controller = criarLembretesController({
            listar: async () => [],
            criar: async (lembrete) => {
                enviado = lembrete;
                return { id: 1, ...lembrete };
            }
        });

        const resposta = await chamar(controller.criar, {
            body: { cobranca_id: 12, tipo: "D-3" }
        });

        assert.equal(resposta.statusCode, 201);
        assert.equal(enviado.cobranca_id, 12);
        assert.equal(enviado.tipo, "D-3");
        assert.equal(enviado.canal, null);
        assert.equal(Number.isNaN(Date.parse(enviado.enviado_em)), false);
    });

    it("rejeita cobrança, tipo e canal inválidos", async () => {
        const controller = criarLembretesController({
            listar: async () => [],
            criar: async () => assert.fail("não deveria criar")
        });

        for (const body of [
            { cobranca_id: 0, tipo: "D0" },
            { cobranca_id: 12, tipo: "D+1" },
            { cobranca_id: 12, tipo: "D0", canal: 42 }
        ]) {
            const resposta = await chamar(controller.criar, { body });
            assert.equal(resposta.statusCode, 400);
        }
    });

    it("lista lembretes com status 200", async () => {
        const lembretes = [{ id: 1, cobranca_id: 12, tipo: "D0" }];
        const controller = criarLembretesController({
            listar: async () => lembretes,
            criar: async () => assert.fail("não deveria criar")
        });

        const resposta = await chamar(controller.listar);

        assert.equal(resposta.statusCode, 200);
        assert.equal(resposta.body, lembretes);
    });
});

function criarCobrancaParaLembrete({ id = 1, status = "a_vencer", vencimento }) {
    return {
        id,
        cliente_id: "cliente-1",
        descricao: "Teste",
        valor_original: 100,
        vencimento,
        status
    };
}

function criarRepositoriosFalsos(cobrancas, lembretes = []) {
    const criados = [];
    const atualizacoes = [];

    return {
        criados,
        atualizacoes,
        repositorios: {
            cobrancas: {
                findall: async () => cobrancas,
                updateCobranca: async (campos, id) => {
                    atualizacoes.push({ campos, id });
                    return null;
                }
            },
            lembretes: {
                findall: async () => lembretes,
                criar: async (novo) => {
                    const lembrete = { id: criados.length + 1, ...novo };
                    criados.push(lembrete);
                    return lembrete;
                }
            }
        }
    };
}

describe("service de lembretes", () => {
    it("cria um lembrete D-3", async () => {
        let criado;

        const repositorios = {
            cobrancas: {
                findall: async () => [{
                    id: 1,
                    cliente_id: "cliente-1",
                    descricao: "Teste",
                    valor_original: 100,
                    vencimento: "2026-12-05",
                    status: "a_vencer"
                }],
                updateCobranca: async () => null
            },
            lembretes: {
                findall: async () => [],
                criar: async (novo) => {
                    criado = { id: 1, ...novo };
                    return criado;
                }
            }
        };

        const enviados = await processarLembretes(
            "2026-12-02",
            repositorios
        );

        assert.equal(enviados.length, 1);
        assert.equal(criado.tipo, "D-3");
    });

    it("cria um lembrete D0 no dia do vencimento", async () => {
        const { repositorios, criados } = criarRepositoriosFalsos([
            criarCobrancaParaLembrete({ vencimento: "2026-12-02" })
        ]);

        const enviados = await processarLembretes("2026-12-02", repositorios);

        assert.equal(enviados.length, 1);
        assert.equal(criados[0].tipo, "D0");
    });

    it("cria um lembrete D+5 cinco dias após o vencimento", async () => {
        const { repositorios, criados } = criarRepositoriosFalsos([
            criarCobrancaParaLembrete({
                status: "vencida",
                vencimento: "2026-11-27"
            })
        ]);

        const enviados = await processarLembretes("2026-12-02", repositorios);

        assert.equal(enviados.length, 1);
        assert.equal(criados[0].tipo, "D+5");
    });

    it("não cria lembrete para cobrança paga", async () => {
        const { repositorios, criados } = criarRepositoriosFalsos([
            criarCobrancaParaLembrete({
                status: "paga",
                vencimento: "2026-12-05"
            })
        ]);

        const enviados = await processarLembretes("2026-12-02", repositorios);

        assert.deepEqual(enviados, []);
        assert.deepEqual(criados, []);
    });

    it("não cria lembrete para cobrança cancelada", async () => {
        const { repositorios, criados } = criarRepositoriosFalsos([
            criarCobrancaParaLembrete({
                status: "cancelada",
                vencimento: "2026-12-05"
            })
        ]);

        const enviados = await processarLembretes("2026-12-02", repositorios);

        assert.deepEqual(enviados, []);
        assert.deepEqual(criados, []);
    });

    it("não duplica lembrete já existente para cobrança e tipo", async () => {
        const lembreteExistente = {
            id: 10,
            cobranca_id: 1,
            tipo: "D-3",
            canal: "sistema",
            enviado_em: "2026-11-29T00:00:00.000Z"
        };
        const { repositorios, criados } = criarRepositoriosFalsos(
            [criarCobrancaParaLembrete({ vencimento: "2026-12-05" })],
            [lembreteExistente]
        );

        const enviados = await processarLembretes("2026-12-02", repositorios);

        assert.deepEqual(enviados, []);
        assert.deepEqual(criados, []);
    });

    it("atualiza para vencida uma cobrança em aberto após o vencimento", async () => {
        const { repositorios, atualizacoes } = criarRepositoriosFalsos([
            criarCobrancaParaLembrete({ vencimento: "2026-11-27" })
        ]);

        await processarLembretes("2026-12-02", repositorios);

        assert.deepEqual(atualizacoes, [
            { campos: { status: "vencida" }, id: 1 }
        ]);
    });
});

describe("autenticação Google", () => {
    it("rejeita requisições sem token antes de chamar o verificador", async () => {
        const middleware = criarAutenticacaoGoogle(
            async () => assert.fail("não deveria validar sem token"),
            { clientId: "client-id", adminEmail: "admin@example.com" }
        );
        const resposta = criarResposta();

        await middleware({ get: () => undefined }, resposta, () => {
            assert.fail("não deveria liberar a requisição");
        });

        assert.equal(resposta.statusCode, 401);
    });

    it("libera somente o e-mail administrativo verificado", async () => {
        let identidade = { email: "admin@example.com", email_verified: true };
        const middleware = criarAutenticacaoGoogle(
            async (token, audience) => {
                assert.equal(token, "valid-token");
                assert.equal(audience, "client-id");
                return identidade;
            },
            { clientId: "client-id", adminEmail: "ADMIN@example.com" }
        );
        const requisicao = { get: () => "Bearer valid-token" };
        const resposta = criarResposta();
        let liberada = false;

        await middleware(requisicao, resposta, () => {
            liberada = true;
        });

        assert.equal(liberada, true);
        assert.deepEqual(requisicao.authUser, { email: "admin@example.com" });

        identidade = { email: "other@example.com", email_verified: true };
        const naoAutorizada = criarResposta();
        await middleware(requisicao, naoAutorizada, () => {
            assert.fail("não deveria liberar outra conta");
        });
        assert.equal(naoAutorizada.statusCode, 403);

        identidade = { email: "admin@example.com", email_verified: false };
        const naoVerificada = criarResposta();
        await middleware(requisicao, naoVerificada, () => {
            assert.fail("não deveria liberar e-mail não verificado");
        });
        assert.equal(naoVerificada.statusCode, 403);
    });
});