import json
import logging
import os
import secrets
import threading
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from groq import APIConnectionError, APIStatusError, AuthenticationError, RateLimitError
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
FAQ_PATH = Path(__file__).resolve().parent / "faq.json"
load_dotenv(ROOT / ".env")
logger = logging.getLogger("lucreza")

app = FastAPI(title="Lucreza - Assistente Cobra")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

faq_lock = threading.Lock()


class Pergunta(BaseModel):
    pergunta: str = Field(min_length=2, max_length=1000)


def carregar_faq() -> list[dict[str, str]]:
    with faq_lock:
        return json.loads(FAQ_PATH.read_text(encoding="utf-8"))


def salvar_nova_pergunta(pergunta: str, resposta: str) -> None:
    normalizada = " ".join(pergunta.casefold().split())
    with faq_lock:
        faqs: list[dict[str, str]] = json.loads(FAQ_PATH.read_text(encoding="utf-8"))
        if any(" ".join(item["pergunta"].casefold().split()) == normalizada for item in faqs):
            return
        faqs.append({"pergunta": pergunta, "resposta": resposta})
        temporario = FAQ_PATH.with_suffix(".tmp")
        temporario.write_text(
            json.dumps(faqs, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        temporario.replace(FAQ_PATH)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/chat")
def responder(
    payload: Pergunta,
    authorization: str | None = Header(default=None),
) -> dict[str, str]:
    expected_token = os.getenv("LUCREZA_API_TOKEN")
    scheme, _, supplied_token = (authorization or "").partition(" ")
    if not expected_token:
        raise HTTPException(
            status_code=503,
            detail="Configure LUCREZA_API_TOKEN no serviço da Lucreza.",
        )
    if (
        scheme.lower() != "bearer"
        or not supplied_token
        or not secrets.compare_digest(supplied_token, expected_token)
    ):
        raise HTTPException(status_code=401, detail="Autenticação necessária.")

    api_key = os.getenv("GROQ_LLM")
    if not api_key:
        raise HTTPException(status_code=503, detail="Configure GROQ_LLM no .env do backend.")

    try:
        faqs = carregar_faq()
    except (OSError, json.JSONDecodeError):
        logger.exception("Falha ao carregar o FAQ da Lucreza.")
        raise HTTPException(
            status_code=500,
            detail="Não foi possível carregar a base de perguntas da Lucreza.",
        ) from None

    try:
        model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
        groq_client = Groq(api_key=api_key, timeout=20.0, max_retries=0)
        result = groq_client.chat.completions.create(
            model=model,
            temperature=0.1,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Você é Lucreza, assistente da plataforma Cobra. Entenda e "
                        "aceite mensagens em linguagem natural, inclusive saudações "
                        "curtas como 'oi', e perguntas formuladas de modo informal ou "
                        "técnico. Responda em português, de forma breve, cordial e útil. "
                        "Para saudações e conversa social simples, responda naturalmente "
                        "e convide a pessoa a perguntar sobre a plataforma; não diga que "
                        "não encontrou uma resposta e não trate a saudação como pergunta "
                        "da FAQ. Para dúvidas sobre a Cobra, compare semanticamente com "
                        "as referências e use somente fatos nelas presentes. Se a dúvida "
                        "for sobre a plataforma e não houver informação suficiente, diga "
                        "que não encontrou essa informação e não invente. Marque "
                        '"baseada_na_referencia" como true somente quando a resposta '
                        "estiver apoiada nas referências. Marque "
                        '"pergunta_ja_existe" como true somente quando houver uma '
                        "pergunta semanticamente equivalente na FAQ. Retorne somente "
                        'JSON com "resposta", "baseada_na_referencia" (boolean), '
                        '"pergunta_ja_existe" (boolean) e sem markdown.'
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"Referências disponíveis:\n{json.dumps(faqs, ensure_ascii=False)}"
                        f"\n\nPergunta do usuário: {payload.pergunta}"
                    ),
                },
            ],
            response_format={"type": "json_object"},
        )
        content = result.choices[0].message.content or "{}"
        answer: dict[str, Any] = json.loads(content)
        reply = str(answer.get("resposta", "")).strip()
        if not reply:
            raise ValueError("A resposta do modelo veio vazia.")
        if (
            answer.get("baseada_na_referencia") is True
            and answer.get("pergunta_ja_existe") is False
        ):
            salvar_nova_pergunta(payload.pergunta.strip(), reply)
        return {"resposta": reply}
    except AuthenticationError:
        logger.exception("Groq rejeitou a autenticação da Lucreza.")
        raise HTTPException(
            status_code=502,
            detail="A autenticação com o serviço de IA falhou. Verifique a configuração da chave.",
        ) from None
    except RateLimitError:
        logger.exception("Limite de requisições da Groq atingido.")
        raise HTTPException(
            status_code=503,
            detail="O serviço de IA está temporariamente limitado. Tente novamente mais tarde.",
        ) from None
    except APIConnectionError:
        logger.exception("Não foi possível conectar à API da Groq.")
        raise HTTPException(
            status_code=502,
            detail="Não foi possível conectar ao serviço de IA.",
        ) from None
    except APIStatusError as error:
        logger.error(
            "Groq retornou HTTP %s (%s) para o modelo %s.",
            error.status_code,
            type(error).__name__,
            model,
        )
        if error.status_code == 404:
            raise HTTPException(
                status_code=502,
                detail=f"O modelo Groq '{model}' não foi encontrado ou não está disponível para esta chave. Configure GROQ_MODEL com um modelo ativo.",
            ) from None
        raise HTTPException(
            status_code=502,
            detail="O serviço de IA rejeitou a solicitação. Verifique o modelo e a configuração.",
        ) from None
    except Exception as error:
        logger.exception("Falha inesperada no processamento da resposta da Lucreza (%s).", type(error).__name__)
        raise HTTPException(
            status_code=502,
            detail="Não foi possível processar a resposta do serviço de IA.",
        ) from None
