import type { NextFunction, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";

type GoogleIdentity = {
    email?: string;
    email_verified?: boolean;
};

type TokenVerifier = (
    token: string,
    audience: string
) => Promise<GoogleIdentity | undefined>;

type AuthSettings = {
    clientId?: string;
    adminEmail?: string;
};

declare global {
    namespace Express {
        interface Request {
            authUser?: { email: string };
        }
    }
}

const googleClient = new OAuth2Client();

const verificarTokenGoogle: TokenVerifier = async (token, audience) => {
    const ticket = await googleClient.verifyIdToken({ idToken: token, audience });
    return ticket.getPayload();
};

export function criarAutenticacaoGoogle(
    verificarToken: TokenVerifier = verificarTokenGoogle,
    settings: AuthSettings = {}
) {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        const clientId = settings.clientId ?? process.env.GOOGLE_CLIENT_ID;
        const adminEmail = (settings.adminEmail ?? process.env.ADMIN_EMAIL)?.trim().toLowerCase();

        if (!clientId || !adminEmail) {
            console.error("Autenticação Google sem GOOGLE_CLIENT_ID ou ADMIN_EMAIL.");
            res.status(503).json({ erro: "Login ainda não está configurado." });
            return;
        }

        const authorization = req.get("authorization") ?? "";
        const match = /^Bearer\s+(.+)$/i.exec(authorization);
        if (!match) {
            res.status(401).json({ erro: "Autenticação necessária." });
            return;
        }

        try {
            const identity = await verificarToken(match[1], clientId);
            if (
                !identity?.email ||
                identity.email_verified !== true ||
                identity.email.toLowerCase() !== adminEmail
            ) {
                res.status(403).json({ erro: "Conta Google sem acesso autorizado." });
                return;
            }

            req.authUser = { email: identity.email };
            next();
        } catch (error) {
            console.warn(
                "Falha na validação do token Google:",
                error instanceof Error ? error.name : "erro desconhecido"
            );
            res.status(401).json({ erro: "Token Google inválido ou expirado." });
        }
    };
}
