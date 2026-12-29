import json
from typing import AsyncIterator

import httpx

from ..database.models import AISettings

DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434"


class ProviderError(Exception):
    pass


class OllamaProvider:
    name = "ollama"

    def __init__(self, base_url: str = DEFAULT_OLLAMA_URL):
        self.base_url = base_url.rstrip("/")

    async def list_models(self) -> list[str]:
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                res.raise_for_status()
                data = res.json()
                return [m["name"] for m in data.get("models", [])]
        except (httpx.HTTPError, ValueError, KeyError) as e:
            raise ProviderError(f"Ollama injoignable sur {self.base_url} : {e}") from e

    async def chat_stream(self, messages: list[dict], model: str) -> AsyncIterator[str]:
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(180, connect=5)) as client:
                async with client.stream(
                    "POST",
                    f"{self.base_url}/api/chat",
                    json={"model": model, "messages": messages, "stream": True},
                ) as res:
                    res.raise_for_status()
                    async for line in res.aiter_lines():
                        if not line:
                            continue
                        data = json.loads(line)
                        if data.get("done"):
                            break
                        content = data.get("message", {}).get("content")
                        if content:
                            yield content
        except (httpx.HTTPError, ValueError, KeyError) as e:
            raise ProviderError(f"Erreur Ollama : {e}") from e


class OpenAICompatibleProvider:
    name = "openai_compatible"

    def __init__(self, base_url: str, api_key: str | None = None):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key

    def _headers(self) -> dict:
        return {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}

    async def list_models(self) -> list[str]:
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                res = await client.get(f"{self.base_url}/v1/models", headers=self._headers())
                res.raise_for_status()
                data = res.json()
                return [m["id"] for m in data.get("data", [])]
        except (httpx.HTTPError, ValueError, KeyError) as e:
            raise ProviderError(f"Provider injoignable sur {self.base_url} : {e}") from e

    async def chat_stream(self, messages: list[dict], model: str) -> AsyncIterator[str]:
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(180, connect=5)) as client:
                async with client.stream(
                    "POST",
                    f"{self.base_url}/v1/chat/completions",
                    headers=self._headers(),
                    json={"model": model, "messages": messages, "stream": True},
                ) as res:
                    res.raise_for_status()
                    async for line in res.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        payload = line[5:].strip()
                        if payload == "[DONE]":
                            break
                        if not payload:
                            continue
                        data = json.loads(payload)
                        content = data["choices"][0]["delta"].get("content")
                        if content:
                            yield content
        except (httpx.HTTPError, ValueError, KeyError, IndexError) as e:
            raise ProviderError(f"Erreur provider OpenAI-compatible : {e}") from e


def provider_from_settings(settings: AISettings) -> OllamaProvider | OpenAICompatibleProvider:
    if settings.provider == "openai_compatible":
        return OpenAICompatibleProvider(settings.base_url, settings.api_key or None)
    return OllamaProvider(settings.base_url)
