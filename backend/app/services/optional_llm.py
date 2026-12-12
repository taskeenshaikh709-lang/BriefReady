"""
Provider-Independent Optional LLM Service.

BriefReady's core NLP/ML engine runs 100% locally without any API key.
When OPTIONAL_LLM_PROVIDER and OPTIONAL_LLM_API_KEY are configured, this
service provides optional conversational reasoning enhancement with strict
timeouts, safe error handling, token-usage tracking, and automatic fallback.
"""

from __future__ import annotations

import os
from typing import Any

import httpx


def is_optional_llm_configured() -> bool:
    provider = os.environ.get("OPTIONAL_LLM_PROVIDER", "").strip().lower()
    api_key = os.environ.get("OPTIONAL_LLM_API_KEY", "").strip()
    return bool(provider and api_key and provider in {"openai", "gemini", "openai_compatible"})


def get_llm_status() -> dict[str, Any]:
    provider = os.environ.get("OPTIONAL_LLM_PROVIDER", "").strip().lower()
    configured = is_optional_llm_configured()
    return {
        "configured": configured,
        "provider": provider if configured else "local_only",
        "mode": "hybrid_llm" if configured else "local_ml_nlp",
    }


def call_optional_llm(
    system_prompt: str,
    messages: list[dict[str, str]],
    max_tokens: int = 700,
) -> dict[str, Any] | None:
    """
    Call the configured optional LLM provider and return a normalized schema:
    { "text": str, "provider": str, "model": str, "usage": dict }
    Returns None if unconfigured, timed out, rate-limited, or errored.
    """
    if not is_optional_llm_configured():
        return None

    provider = os.environ.get("OPTIONAL_LLM_PROVIDER", "").strip().lower()
    api_key = os.environ.get("OPTIONAL_LLM_API_KEY", "").strip()
    timeout = int(os.environ.get("OPTIONAL_LLM_TIMEOUT", "25"))

    # Truncate history safely to keep token usage bounded
    bounded_messages = messages[-8:]

    try:
        if provider in {"openai", "openai_compatible"}:
            base_url = os.environ.get(
                "OPTIONAL_LLM_BASE_URL", "https://api.openai.com/v1"
            ).rstrip("/")
            model = os.environ.get("OPTIONAL_LLM_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
            payload = {
                "model": model,
                "messages": [{"role": "system", "content": system_prompt}, *bounded_messages],
                "max_tokens": max_tokens,
                "temperature": 0.3,
            }
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content", "")
                .strip()
            )
            if not text:
                return None
            return {
                "text": text,
                "provider": provider,
                "model": model,
                "usage": data.get("usage", {}),
            }

        if provider == "gemini":
            model = os.environ.get("OPTIONAL_LLM_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            contents = [
                {
                    "role": "user" if m["role"] == "user" else "model",
                    "parts": [{"text": m["content"][:4000]}],
                }
                for m in bounded_messages
            ]
            payload = {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": contents,
                "generationConfig": {"maxOutputTokens": max_tokens, "temperature": 0.3},
            }
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(
                    url,
                    headers={
                        "x-goog-api-key": api_key,
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
            if resp.status_code != 200:
                return None
            data = resp.json()
            parts = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [])
            )
            text = "".join(p.get("text", "") for p in parts).strip()
            if not text:
                return None
            return {
                "text": text,
                "provider": "gemini",
                "model": model,
                "usage": data.get("usageMetadata", {}),
            }
    except Exception:
        return None

    return None
