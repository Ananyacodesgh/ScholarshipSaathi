from __future__ import annotations

import os
from typing import Any

from google import genai
from google.genai import types
from pydantic import ValidationError

from backend.models import LLMRankPayload, LLMSOPPayload, StudentProfile
from backend.prompts import (
    MATCH_SYSTEM_PROMPT,
    SOP_SYSTEM_PROMPT,
    build_match_prompt,
    build_sop_prompt,
)

DEFAULT_MODEL = os.getenv("LLM_MODEL", "gemini-4-hydrogen")


def _get_client() -> genai.Client | None:
    api_key = os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY")
    if not api_key or api_key.startswith("MY_"):
        return None
    return genai.Client(api_key=api_key)


def rank_candidates_with_llm(
    profile: StudentProfile,
    candidates: list[dict[str, Any]],
) -> tuple[LLMRankPayload | None, str | None]:
    """
    Ranks SQL-filtered candidates using Gemini structured JSON.
    Retries once on malformed output, then falls back cleanly to SQL order.
    """
    if not candidates:
        return None, None

    client = _get_client()
    if client is None:
        return None, "AI ranking unavailable (LLM_API_KEY not configured). Showing SQL-verified matches."

    prompt = build_match_prompt(profile, candidates)
    allowed_ids = {int(c["id"]) for c in candidates}

    last_error: str | None = None
    for attempt in range(2):
        try:
            response = client.models.generate_content(
                model=DEFAULT_MODEL,
                contents=prompt if attempt == 0 else (
                    prompt + "\nIMPORTANT: Previous output was malformed JSON. Output valid JSON strictly matching the schema."
                ),
                config=types.GenerateContentConfig(
                    system_instruction=MATCH_SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=LLMRankPayload,
                ),
            )
            raw = (response.text or "").strip()
            parsed = LLMRankPayload.model_validate_json(raw)
            # Filter out any hallucinated IDs just in case
            filtered_items = [item for item in parsed.ranked_matches if item.scholarship_id in allowed_ids]
            if not filtered_items:
                raise ValueError("LLM returned no valid candidate IDs")
            return LLMRankPayload(ranked_matches=filtered_items), None
        except (ValidationError, ValueError, Exception) as exc:
            last_error = str(exc)
            if "429" in last_error or "RESOURCE_EXHAUSTED" in last_error:
                return None, "AI service is busy right now. Showing SQL-verified matches."
            continue

    return None, f"AI explanation temporarily unavailable. Showing SQL-verified matches."


def draft_sop_with_llm(
    scholarship: dict[str, Any],
    bullets: list[str],
    word_limit: int,
    language: str,
) -> LLMSOPPayload:
    client = _get_client()
    if client is None:
        raise RuntimeError("LLM_API_KEY is not configured on the server.")

    prompt = build_sop_prompt(scholarship, bullets, word_limit, language)
    last_exc: Exception | None = None

    for attempt in range(2):
        try:
            response = client.models.generate_content(
                model=DEFAULT_MODEL,
                contents=prompt if attempt == 0 else (
                    prompt + "\nIMPORTANT: Return strict valid JSON with keys `draft` and `details_to_personalise`."
                ),
                config=types.GenerateContentConfig(
                    system_instruction=SOP_SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=LLMSOPPayload,
                ),
            )
            raw = (response.text or "").strip()
            return LLMSOPPayload.model_validate_json(raw)
        except Exception as exc:
            last_exc = exc
            continue

    raise RuntimeError(f"Could not generate SOP right now: {last_exc}")
