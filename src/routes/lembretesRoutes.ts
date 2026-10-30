// IMPORTAR AS PENDENCIAS IMPORTANTES
import { Router } from "express";
import { criarLembretesController } from "../controller/lembretesController";
import * as lembretesRepository from "../repository/lembretesRepository";

// OBS: ROUTES ELE MANDA A REQUISIÇÃO PARA A CONTROLLER TRATAR

// DEFINIR A VARIAVEL ROUTER PARA REMETER AO EXPRESS
const router = Router();
const lembretesController = criarLembretesController(lembretesRepository);

// REFERENCIAR O CRUD DO REPOSITORIO COM A CONTROLLER
router.get("/", lembretesController.listar);
router.post("/", lembretesController.criar);

export default router;
