from __future__ import annotations

import json
from typing import Any

from backend.models import StudentProfile

MATCH_SYSTEM_PROMPT = """You are an advisor helping Indian students evaluate scholarship matches.
STRICT GROUNDING RULES:
1. Use ONLY the candidate scholarship rows supplied in the prompt JSON.
2. NEVER invent a new scholarship, NEVER alter benefit amounts, NEVER invent deadlines, and NEVER claim facts not present in the candidate rows.
3. For each candidate scholarship_id, assign match_strength ('high', 'medium', or 'low'), 1-3 short concrete reasons referencing the student's profile and row rules, and 1-3 practical conditions_to_verify on the official portal.
4. Return ONLY valid JSON matching the requested schema."""


def build_match_prompt(profile: StudentProfile, candidates: list[dict[str, Any]]) -> str:
    safe_candidates = [
        {
            "scholarship_id": c["id"],
            "name": c["name"],
            "provider": c["provider"],
            "provider_type": c["provider_type"],
            "benefit_amount_inr": c["benefit_amount_inr"],
            "benefit_description": c["benefit_description"],
            "allowed_courses": c["allowed_courses"],
            "allowed_states": c["allowed_states"],
            "allowed_categories": c["allowed_categories"],
            "gender_restriction": c["gender_restriction"],
            "max_family_income_inr": c["max_family_income_inr"],
            "min_percentage": float(c["min_percentage"]),
            "requires_sop": c["requires_sop"],
            "deadline": str(c["deadline"]) if c["deadline"] else None,
        }
        for c in candidates
    ]

    profile_summary = {
        "level": profile.level.value,
        "course": profile.course,
        "state": profile.state,
        "category": profile.category,
        "gender": profile.gender,
        "family_income_inr": profile.family_income_inr,
        "percentage": profile.percentage,
        "first_gen": profile.first_gen,
    }

    return (
        "Rank and explain these SQL-verified candidate scholarships for the student profile.\n"
        f"STUDENT_PROFILE: {json.dumps(profile_summary, ensure_ascii=False)}\n"
        f"CANDIDATE_ROWS: {json.dumps(safe_candidates, ensure_ascii=False)}\n"
        "Return JSON with key `ranked_matches`: a list of objects containing "
        "`scholarship_id`, `match_strength` ('high'|'medium'|'low'), `reasons` (list of strings), "
        "and `conditions_to_verify` (list of strings)."
    )


SOP_SYSTEM_PROMPT = """You help Indian students draft a sincere Statement of Purpose (SOP) for a scholarship form.
STRICT RULES:
1. Write ONLY from the bullet points the student supplied. NEVER invent achievements, awards, marks, internships, or family facts not stated by the student.
2. Keep the tone sincere, clear, grounded, and natural in a student's own voice—not overly corporate or generic.
3. Respect the requested word_limit (150-300 words) closely.
4. If language is 'hi', write natural, respectful Hindi in Devanagari script. If 'en', write clear Indian English.
5. Also return 3-5 actionable items in `details_to_personalise` showing where the student should insert specific personal facts (e.g., exact college name, semester GPA, or community example) before submitting.
6. Return ONLY valid JSON with keys `draft` and `details_to_personalise`."""


def build_sop_prompt(
    scholarship: dict[str, Any],
    bullets: list[str],
    word_limit: int,
    language: str,
) -> str:
    lang_label = "Hindi (Devanagari script)" if language == "hi" else "English"
    payload = {
        "scholarship_name": scholarship["name"],
        "provider": scholarship["provider"],
        "benefit_description": scholarship["benefit_description"],
        "target_word_limit": word_limit,
        "language": lang_label,
        "student_bullets": bullets,
    }
    return (
        "Draft a sincere SOP based strictly on the student's bullet points below.\n"
        f"INPUT: {json.dumps(payload, ensure_ascii=False)}\n"
        "Return JSON with `draft` (string) and `details_to_personalise` (array of 3-5 short strings)."
    )
