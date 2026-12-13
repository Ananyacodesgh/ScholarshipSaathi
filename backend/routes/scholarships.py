from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.db import get_connection, get_scholarship_checklist, list_all_scholarships
from backend.models import ChecklistDocument, ChecklistResponse

router = APIRouter(prefix="/api/scholarships", tags=["scholarships"])


@router.get("")
def list_scholarships():
    with get_connection() as conn:
        rows = list_all_scholarships(conn)
    return {"scholarships": rows}


@router.get("/{scholarship_id}/checklist", response_model=ChecklistResponse)
def scholarship_checklist(scholarship_id: int) -> ChecklistResponse:
    with get_connection() as conn:
        data = get_scholarship_checklist(conn, scholarship_id)

    if not data:
        raise HTTPException(status_code=404, detail="Scholarship not found.")

    s = data["scholarship"]
    docs = [ChecklistDocument(**d) for d in data["documents"]]
    return ChecklistResponse(
        scholarship_id=s["id"],
        name=s["name"],
        provider=s["provider"],
        provider_type=s["provider_type"],
        benefit_amount_inr=s["benefit_amount_inr"],
        benefit_description=s["benefit_description"],
        requires_sop=bool(s["requires_sop"]),
        deadline=s["deadline"],
        official_url=s["official_url"],
        last_verified_at=s["last_verified_at"],
        documents=docs,
        application_steps=list(s.get("application_steps") or []),
        rejection_tips=data["rejection_tips"],
    )
