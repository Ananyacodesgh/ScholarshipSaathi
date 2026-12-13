from __future__ import annotations

from datetime import date
from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class EducationLevel(str, Enum):
    CLASS_11_12 = "class_11_12"
    DIPLOMA = "diploma"
    UG = "ug"
    PG = "pg"
    PHD = "phd"


LEVEL_RANK: dict[str, int] = {
    EducationLevel.CLASS_11_12.value: 1,
    EducationLevel.DIPLOMA.value: 2,
    EducationLevel.UG.value: 3,
    EducationLevel.PG.value: 4,
    EducationLevel.PHD.value: 5,
}


class StudentProfile(BaseModel):
    """Anonymous student eligibility profile. Never collects PII."""

    model_config = ConfigDict(extra="forbid")

    level: EducationLevel
    course: str = Field(..., min_length=2, max_length=64)
    state: str = Field(..., min_length=2, max_length=64)
    category: list[str] = Field(default_factory=list, max_length=8)
    gender: Literal["female", "male", "other", "prefer_not_to_say"] = "prefer_not_to_say"
    family_income_inr: int = Field(..., ge=0, le=100_000_000)
    percentage: float = Field(..., ge=0.0, le=100.0)
    first_gen: bool = False

    @field_validator("course", "state")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("category")
    @classmethod
    def clean_categories(cls, values: list[str]) -> list[str]:
        return [v.strip() for v in values if v and v.strip()]


class MatchCandidate(BaseModel):
    id: int
    name: str
    provider: str
    provider_type: Literal["central", "state", "private", "institution"]
    benefit_amount_inr: int
    benefit_description: str
    match_strength: Literal["high", "medium", "low"]
    reasons: list[str]
    conditions_to_verify: list[str]
    requires_sop: bool
    is_merit: bool
    is_need_based: bool
    deadline: date | None = None
    official_url: str
    last_verified_at: date


class NearMiss(BaseModel):
    id: int
    name: str
    provider: str
    provider_type: Literal["central", "state", "private", "institution"]
    benefit_amount_inr: int
    official_url: str
    blocking_rules: list[str]


class MatchResponse(BaseModel):
    total_potential_inr: int
    ai_ranked: bool
    ai_notice: str | None = None
    disclaimer: str = "Confirm eligibility, deadlines and amounts on the official portal before applying."
    matches: list[MatchCandidate]
    near_misses: list[NearMiss] = Field(default_factory=list)


class ChecklistDocument(BaseModel):
    id: int
    document_name: str
    where_to_get: str
    notes: str


class ChecklistResponse(BaseModel):
    scholarship_id: int
    name: str
    provider: str
    provider_type: str
    benefit_amount_inr: int
    benefit_description: str
    requires_sop: bool
    deadline: date | None = None
    official_url: str
    last_verified_at: date
    disclaimer: str = "Confirm eligibility, deadlines and amounts on the official portal before applying."
    documents: list[ChecklistDocument]
    application_steps: list[str]
    rejection_tips: list[str]


class SOPRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scholarship_id: int = Field(..., ge=1)
    bullets: list[str] = Field(..., min_length=3, max_length=4)
    word_limit: int = Field(default=220, ge=150, le=300)
    language: Literal["en", "hi"] = "en"

    @field_validator("bullets")
    @classmethod
    def validate_bullets(cls, values: list[str]) -> list[str]:
        cleaned = [b.strip() for b in values if b and b.strip()]
        if len(cleaned) < 3 or len(cleaned) > 4:
            raise ValueError("Please provide 3 to 4 non-empty bullet points.")
        return cleaned


class SOPResponse(BaseModel):
    scholarship_id: int
    scholarship_name: str
    language: Literal["en", "hi"]
    word_limit: int
    actual_word_count: int
    draft: str
    details_to_personalise: list[str]
    disclaimer: str = "Confirm eligibility, deadlines and amounts on the official portal before applying."


# --- Structured LLM validation models ---

class LLMRankedItem(BaseModel):
    scholarship_id: int
    match_strength: Literal["high", "medium", "low"]
    reasons: list[str] = Field(..., min_length=1, max_length=4)
    conditions_to_verify: list[str] = Field(..., min_length=1, max_length=4)


class LLMRankPayload(BaseModel):
    ranked_matches: list[LLMRankedItem]


class LLMSOPPayload(BaseModel):
    draft: str = Field(..., min_length=40)
    details_to_personalise: list[str] = Field(..., min_length=2, max_length=6)
