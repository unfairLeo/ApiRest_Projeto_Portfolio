import express from "express";
import clientesRoutes from "./routes/clientesRoutes";
import cobrancaRoutes from "./routes/cobrancaRoutes";
import lembretesRoutes from "./routes/lembretesRoutes";
import pagamentoRoutes from "./routes/pagamentoRoutes";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
    res.status(200).json({
        mensagem: "API está no ar.",
        health: "/health",
        rotas: ["/clientes", "/cobrancas", "/lembretes", "/pagamentos"]
    });
});

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

app.use("/clientes", clientesRoutes);
app.use("/cobrancas", cobrancaRoutes);
app.use("/lembretes", lembretesRoutes);
app.use("/pagamentos", pagamentoRoutes);

export default app;
