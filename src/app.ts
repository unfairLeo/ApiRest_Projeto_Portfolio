import express from "express";
import cors from "cors";
import clientesRoutes from "./routes/clientesRoutes";
import cobrancaRoutes from "./routes/cobrancaRoutes";
import lembretesRoutes from "./routes/lembretesRoutes";
import pagamentoRoutes from "./routes/pagamentoRoutes";
import { criarAutenticacaoGoogle } from "./middleware/googleAuth";

const app = express();

app.use(cors({
    origin: [
        /^http:\/\/localhost(?::\d+)?$/,
        /^http:\/\/127\.0\.0\.1(?::\d+)?$/,
        ...(process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : [])
    ]
}));
app.use(express.json());

if (process.env.NODE_ENV !== "production") {
    app.use(express.static("public"));
}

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

app.get("/auth/config", (_req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
        res.status(503).json({ erro: "Login Google ainda não está configurado." });
        return;
    }

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ clientId });
});

app.get("/auth/session", criarAutenticacaoGoogle(), (req, res) => {
    res.status(200).json({ email: req.authUser?.email });
});

app.use(criarAutenticacaoGoogle());

app.post("/lucreza/chat", async (req, res) => {
    const agentUrl = process.env.LUCREZA_API_URL?.replace(/\/+$/, "");
    const agentToken = process.env.LUCREZA_API_TOKEN;
    const pergunta = req.body?.pergunta;

    if (!agentUrl || !agentToken) {
        res.status(503).json({ erro: "A conexão segura com a Lucreza ainda não está configurada." });
        return;
    }
    if (typeof pergunta !== "string" || pergunta.trim().length < 2 || pergunta.length > 1000) {
        res.status(400).json({ erro: "Informe uma pergunta entre 2 e 1000 caracteres." });
        return;
    }

    try {
        const response = await fetch(`${agentUrl}/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${agentToken}`
            },
            body: JSON.stringify({ pergunta }),
            signal: AbortSignal.timeout(25_000)
        });
        const body: unknown = await response.json();
        res.status(response.status).json(body);
    } catch (error) {
        console.error(
            "Falha ao encaminhar pergunta para a Lucreza:",
            error instanceof Error ? error.name : "erro desconhecido"
        );
        res.status(502).json({ erro: "Não foi possível conectar à Lucreza." });
    }
});

app.use("/clientes", clientesRoutes);
app.use("/cobrancas", cobrancaRoutes);
app.use("/lembretes", lembretesRoutes);
app.use("/pagamentos", pagamentoRoutes);

export default app;
