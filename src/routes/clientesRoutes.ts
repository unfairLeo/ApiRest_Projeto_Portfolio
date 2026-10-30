// IMPORTAR AS PENDENCIAS IMPORTANTES
import { Router } from "express";
import { criarClientesController } from "../controller/clientesController";
import * as clientesRepository from "../repository/clientesRepository";

// OBS: ROUTES ELE MANDA A REQUISIÇÃO PARA A CONTROLLER TRATAR

// DEFINIR A VARIAVEL ROUTER PARA REMETER AO EXPRESS
const router = Router();
const clientesController = criarClientesController(clientesRepository);

// REFERENCIAR O CRUD DO REPOSITORIO COM A CONTROLLER
router.get("/", clientesController.listar);
router.post("/", clientesController.criar);

export default router;