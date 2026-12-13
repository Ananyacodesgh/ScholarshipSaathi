from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException

from backend.db import (
    find_eligible_scholarships,
    find_near_misses,
    get_connection,
    log_anonymous_search,
)
from backend.llm import rank_candidates_with_llm
from backend.models import MatchCandidate, MatchResponse, NearMiss, StudentProfile

router = APIRouter(prefix="/api", tags=["match"])


def _sql_fallback_reason(row: dict[str, Any], profile: StudentProfile) -> list[str]:
    reasons = [
        f"Matches your {profile.level.value.replace('_', ' ').upper()} level and {profile.percentage:.0f}% academic score."
    ]
    if row["max_family_income_inr"] is None:
        reasons.append("Open across all family income brackets.")
    else:
        reasons.append(
            f"Family income (₹{profile.family_income_inr:,}) is within the ₹{int(row['max_family_income_inr']):,} ceiling."
        )
    if not row["allowed_states"]:
        reasons.append("Available across all Indian states and UTs.")
    else:
        reasons.append(f"Open to domiciled students in {', '.join(row['allowed_states'])}.")
    return reasons


def _default_conditions(row: dict[str, Any]) -> list[str]:
    conditions = ["Verify current academic cycle dates and income/caste certificate format on the official portal."]
    if row["requires_sop"]:
        conditions.append("Requires a Statement of Purpose or personal essay during submission.")
    return conditions


@router.post("/match", response_model=MatchResponse)
def match_scholarships(profile: StudentProfile) -> MatchResponse:
    try:
        with get_connection() as conn:
            candidates = find_eligible_scholarships(conn, profile)
            near_misses_raw = find_near_misses(conn, profile) if not candidates else []
            try:
                log_anonymous_search(conn, profile, len(candidates))
            except Exception:
                # Logging search metrics must never break matching
                pass
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database query error: {exc}") from exc

    if not candidates:
        return MatchResponse(
            total_potential_inr=0,
            ai_ranked=False,
            ai_notice=None,
            matches=[],
            near_misses=[NearMiss(**item) for item in near_misses_raw],
        )

    llm_result, ai_notice = rank_candidates_with_llm(profile, candidates)
    by_id = {int(row["id"]): row for row in candidates}
    ordered_matches: list[MatchCandidate] = []

    if llm_result is not None:
        seen_ids: set[int] = set()
        for item in llm_result.ranked_matches:
            row = by_id.get(item.scholarship_id)
            if not row or item.scholarship_id in seen_ids:
                continue
            seen_ids.add(item.scholarship_id)
            ordered_matches.append(
                MatchCandidate(
                    id=row["id"],
                    name=row["name"],
                    provider=row["provider"],
                    provider_type=row["provider_type"],
                    benefit_amount_inr=row["benefit_amount_inr"],
                    benefit_description=row["benefit_description"],
                    match_strength=item.match_strength,
                    reasons=item.reasons,
                    conditions_to_verify=item.conditions_to_verify,
                    requires_sop=bool(row["requires_sop"]),
                    is_merit=float(row["min_percentage"]) >= 60.0,
                    is_need_based=row["max_family_income_inr"] is not None,
                    deadline=row["deadline"],
                    official_url=row["official_url"],
                    last_verified_at=row["last_verified_at"],
                )
            )
        # Append any remaining SQL candidates omitted by LLM
        for row in candidates:
            if row["id"] not in seen_ids:
                ordered_matches.append(
                    MatchCandidate(
                        id=row["id"],
                        name=row["name"],
                        provider=row["provider"],
                        provider_type=row["provider_type"],
                        benefit_amount_inr=row["benefit_amount_inr"],
                        benefit_description=row["benefit_description"],
                        match_strength="medium",
                        reasons=_sql_fallback_reason(row, profile),
                        conditions_to_verify=_default_conditions(row),
                        requires_sop=bool(row["requires_sop"]),
                        is_merit=float(row["min_percentage"]) >= 60.0,
                        is_need_based=row["max_family_income_inr"] is not None,
                        deadline=row["deadline"],
                        official_url=row["official_url"],
                        last_verified_at=row["last_verified_at"],
                    )
                )
    else:
        for row in candidates:
            strength = "high" if (
                float(row["min_percentage"]) <= profile.percentage - 5
                and (row["max_family_income_inr"] is None or profile.family_income_inr <= int(row["max_family_income_inr"]) * 0.85)
            ) else "medium"
            ordered_matches.append(
                MatchCandidate(
                    id=row["id"],
                    name=row["name"],
                    provider=row["provider"],
                    provider_type=row["provider_type"],
                    benefit_amount_inr=row["benefit_amount_inr"],
                    benefit_description=row["benefit_description"],
                    match_strength=strength,
                    reasons=_sql_fallback_reason(row, profile),
                    conditions_to_verify=_default_conditions(row),
                    requires_sop=bool(row["requires_sop"]),
                    is_merit=float(row["min_percentage"]) >= 60.0,
                    is_need_based=row["max_family_income_inr"] is not None,
                    deadline=row["deadline"],
                    official_url=row["official_url"],
                    last_verified_at=row["last_verified_at"],
                )
            )

    total_inr = sum(m.benefit_amount_inr for m in ordered_matches)
    return MatchResponse(
        total_potential_inr=total_inr,
        ai_ranked=llm_result is not None,
        ai_notice=ai_notice,
        matches=ordered_matches,
    )
