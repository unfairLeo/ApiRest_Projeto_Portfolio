// IMPORTAR AS PENDENCIAS IMPORTANTES
import { Router } from "express";
import { criarCobrancaController } from "../controller/cobrancaController";
import * as cobrancaRepository from "../repository/cobrancaRepository";
import * as pagamentoRepository from "../repository/pagamentoRepository";
import { criarCobrancaService } from "../service/cobrancaService";

// OBS: ROUTES ELE MANDA A REQUISIÇÃO PARA A CONTROLLER TRATAR

// DEFINIR A VARIAVEL ROUTER PARA REMETER AO EXPRESS
const router = Router();
const cobrancaService = criarCobrancaService({
    cobrancas: cobrancaRepository,
    pagamentos: pagamentoRepository
});
const cobrancaController = criarCobrancaController({
    ...cobrancaRepository,
    obterDetalhe: cobrancaService.obterDetalhe,
    listarDetalhadas: cobrancaService.listarDetalhadas,
    cancelarCobranca: cobrancaService.cancelarCobranca
});

// REFERENCIAR O CRUD DO REPOSITORIO COM A CONTROLLER
router.get("/", cobrancaController.listar);
router.patch("/:id/cancelar", cobrancaController.cancelar);
router.get("/:id", cobrancaController.obterDetalhe);
router.post("/", cobrancaController.criar);

export default router;