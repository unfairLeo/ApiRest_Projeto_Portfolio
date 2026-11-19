// ROUTES DEFINEM A URL E O METODO HTTP
// OBSERVAÇÃO: SÃO ELES QUE MANDAM A REQUISIÇÃO PARA A CONTROLLER VALIDAR

// IMPORTANDO AS ROTAS DO EXPRESS E A COTROLLER
import { Router } from "express";
import { criarPagamentosController } from "../controller/pagamentosController";
import * as pagamentoRepository from "../repository/pagamentoRepository";
import { registrarPagamento } from "../service/cobrancaService";

// CRIAR UMA VARIAVEL PARA O ROUTER DO EXPRESS
// O ROUTER VAI SERVIR PARA MANDARMOS A REQUISIÇÃO
// PARA A CONTROLLER
const router = Router();
const pagamentoController = criarPagamentosController({
    ...pagamentoRepository,
    registrarPagamento
});

// DEFININDO AS ROTAS DISPONIVEIS NO CONTROLLER
router.get("/", pagamentoController.getall);
router.get("/cobranca/:id", pagamentoController.listar);
router.post("/cobranca/:id", pagamentoController.criar);

export default router;