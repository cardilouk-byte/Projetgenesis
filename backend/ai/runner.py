async def chat_complete(provider, messages: list[dict], model: str) -> str:
    chunks: list[str] = []
    async for chunk in provider.chat_stream(messages, model):
        chunks.append(chunk)
    return "".join(chunks)
