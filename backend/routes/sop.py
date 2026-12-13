from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.db import get_connection, get_scholarship_by_id
from backend.llm import draft_sop_with_llm
from backend.models import SOPRequest, SOPResponse

router = APIRouter(prefix="/api", tags=["sop"])


@router.post("/sop", response_model=SOPResponse)
def generate_sop(payload: SOPRequest) -> SOPResponse:
    with get_connection() as conn:
        scholarship = get_scholarship_by_id(conn, payload.scholarship_id)

    if not scholarship:
        raise HTTPException(status_code=404, detail="Scholarship not found.")

    try:
        ai_sop = draft_sop_with_llm(
            scholarship=scholarship,
            bullets=payload.bullets,
            word_limit=payload.word_limit,
            language=payload.language,
        )
    except RuntimeError as exc:
        msg = str(exc)
        status = 429 if "429" in msg or "RESOURCE_EXHAUSTED" in msg else 503
        raise HTTPException(status_code=status, detail=msg) from exc

    words = [w for w in ai_sop.draft.split() if w.strip()]
    return SOPResponse(
        scholarship_id=scholarship["id"],
        scholarship_name=scholarship["name"],
        language=payload.language,
        word_limit=payload.word_limit,
        actual_word_count=len(words),
        draft=ai_sop.draft.strip(),
        details_to_personalise=ai_sop.details_to_personalise,
    )
