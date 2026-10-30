// IMPORTAR AS PENDENCIAS IMPORTANTES
import { Router } from "express";
import { criarCobrancaController } from "../controller/cobrancaController";
import * as cobrancaRepository from "../repository/cobrancaRepository";

// OBS: ROUTES ELE MANDA A REQUISIÇÃO PARA A CONTROLLER TRATAR

// DEFINIR A VARIAVEL ROUTER PARA REMETER AO EXPRESS
const router = Router();
const cobrancaController = criarCobrancaController(cobrancaRepository);

// REFERENCIAR O CRUD DO REPOSITORIO COM A CONTROLLER
router.get("/", cobrancaController.listar);
router.post("/", cobrancaController.criar);

export default router;