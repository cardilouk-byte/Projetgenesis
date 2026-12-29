import logging
from typing import AsyncIterator

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..ai.context import build_messages
from ..ai.prompts import ARCHITECT_SYSTEM_PROMPT, CHAT_SYSTEM_PROMPT, REQUIREMENTS_SYSTEM_PROMPT
from ..ai.providers import (
    DEFAULT_OLLAMA_URL,
    OllamaProvider,
    ProviderError,
    provider_from_settings,
)
from ..ai.settings import get_settings
from ..database.connection import get_db
from ..database.models import AISettings

log = logging.getLogger("genesis.ai")
router = APIRouter(prefix="/api/ai")


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []


class IdeaRequest(BaseModel):
    idea: str


class AIConfigOut(BaseModel):
    provider: str
    base_url: str
    model: str
    has_api_key: bool


class AIConfigIn(BaseModel):
    provider: str | None = None
    base_url: str | None = None
    model: str | None = None
    api_key: str | None = None


def config_out(settings: AISettings) -> AIConfigOut:
    return AIConfigOut(
        provider=settings.provider,
        base_url=settings.base_url,
        model=settings.model,
        has_api_key=bool(settings.api_key),
    )


async def resolve_model(provider, settings: AISettings) -> str:
    if settings.model:
        return settings.model
    models = await provider.list_models()
    if not models:
        raise HTTPException(
            status_code=400, detail="Aucun modèle disponible sur le provider configuré"
        )
    return models[0]


async def prepare_chat(
    user_message: str, system_prompt: str, history: list[ChatMessage], db: Session
) -> StreamingResponse:
    if not user_message.strip():
        raise HTTPException(status_code=422, detail="Message vide")
    settings = get_settings(db)
    provider = provider_from_settings(settings)
    try:
        model = await resolve_model(provider, settings)
    except ProviderError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e
    messages = build_messages(system_prompt, [m.model_dump() for m in history], user_message)

    async def generator() -> AsyncIterator[str]:
        try:
            async for chunk in provider.chat_stream(messages, model):
                yield chunk
        except Exception as e:
            log.warning("Erreur en cours de stream IA : %s", e)
            yield f"\n\n[Erreur IA : {e}]"

    return StreamingResponse(generator(), media_type="text/plain; charset=utf-8")


@router.get("/config")
def read_config(db: Session = Depends(get_db)):
    return config_out(get_settings(db))


@router.put("/config")
def update_config(data: AIConfigIn, db: Session = Depends(get_db)):
    settings = get_settings(db)
    if data.provider is not None:
        if data.provider not in {"ollama", "openai_compatible"}:
            raise HTTPException(status_code=422, detail="Provider inconnu")
        settings.provider = data.provider
    if data.base_url is not None:
        settings.base_url = data.base_url.strip()
    if data.model is not None:
        settings.model = data.model.strip()
    if data.api_key:
        settings.api_key = data.api_key
    db.commit()
    db.refresh(settings)
    return config_out(settings)


@router.get("/providers")
async def providers_status(db: Session = Depends(get_db)):
    settings = get_settings(db)
    local_models: list[str] | None = None
    local_error: str | None = None
    try:
        local_models = await OllamaProvider(DEFAULT_OLLAMA_URL).list_models()
    except ProviderError as e:
        local_error = str(e)

    if settings.provider == "ollama" and settings.base_url.rstrip("/") == DEFAULT_OLLAMA_URL:
        active_models, active_error = local_models, local_error
    else:
        try:
            active_models = await provider_from_settings(settings).list_models()
            active_error = None
        except ProviderError as e:
            active_models, active_error = None, str(e)

    return {
        "settings": config_out(settings),
        "ollama_local": {
            "url": DEFAULT_OLLAMA_URL,
            "detected": local_models is not None,
            "models": local_models or [],
            "error": local_error,
        },
        "active": {
            "provider": settings.provider,
            "reachable": active_error is None,
            "models": active_models or [],
            "error": active_error,
            "model_configured": settings.model,
        },
    }


@router.post("/test")
async def test_connection(db: Session = Depends(get_db)):
    settings = get_settings(db)
    try:
        models = await provider_from_settings(settings).list_models()
    except ProviderError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e
    return {"ok": True, "models": models}


@router.post("/chat")
async def chat(data: ChatRequest, db: Session = Depends(get_db)):
    return await prepare_chat(data.message, CHAT_SYSTEM_PROMPT, data.history, db)


@router.post("/architect/analyze")
async def analyze(data: IdeaRequest, db: Session = Depends(get_db)):
    return await prepare_chat(data.idea, ARCHITECT_SYSTEM_PROMPT, [], db)


@router.post("/requirements/generate")
async def generate_requirements(data: IdeaRequest, db: Session = Depends(get_db)):
    return await prepare_chat(data.idea, REQUIREMENTS_SYSTEM_PROMPT, [], db)
