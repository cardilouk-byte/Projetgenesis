def build_messages(
    system_prompt: str,
    history: list[dict],
    user_message: str,
    max_history: int = 10,
    max_chars: int = 8000,
) -> list[dict]:
    messages = [{"role": "system", "content": system_prompt}]
    total = len(system_prompt)
    kept: list[dict] = []
    for msg in reversed(history):
        if msg["role"] not in {"user", "assistant"}:
            continue
        size = len(msg["content"])
        if total + size > max_chars or len(kept) >= max_history:
            break
        kept.append(msg)
        total += size
    for msg in reversed(kept):
        messages.append(msg)
    messages.append({"role": "user", "content": user_message})
    return messages
