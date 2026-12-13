from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Any, Iterator

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from backend.models import LEVEL_RANK, StudentProfile

_pool: ConnectionPool | None = None


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL environment variable is not set.")
    return url


def get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=get_database_url(),
            min_size=1,
            max_size=10,
            kwargs={"row_factory": dict_row},
            open=True,
        )
    return _pool


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_connection() -> Iterator[Any]:
    pool = get_pool()
    with pool.connection() as conn:
        yield conn


def compute_income_band(income_inr: int) -> str:
    if income_inr <= 100_000:
        return "0-1L"
    if income_inr <= 250_000:
        return "1L-2.5L"
    if income_inr <= 500_000:
        return "2.5L-5L"
    if income_inr <= 800_000:
        return "5L-8L"
    return "8L+"


def evaluate_row_eligibility(row: dict[str, Any], profile: StudentProfile) -> list[str]:
    """
    Pure eligibility evaluator mirroring the parameterised SQL filter.
    Returns an empty list if eligible, or a list of human-readable blocking rules.
    Used for near-miss diagnostics and unit testing alongside SQL queries.
    """
    blockers: list[str] = []
    student_rank = LEVEL_RANK[profile.level.value]
    min_rank = LEVEL_RANK[row["min_level"]]
    max_rank = LEVEL_RANK[row["max_level"]]

    if student_rank < min_rank or student_rank > max_rank:
        blockers.append(
            f"Study level ({profile.level.value.replace('_', ' ')}) is outside {row['min_level']}–{row['max_level']}."
        )

    allowed_courses = [c.lower() for c in (row.get("allowed_courses") or [])]
    if allowed_courses and profile.course.lower() != "all" and profile.course.lower() not in allowed_courses:
        blockers.append(
            f"Course '{profile.course}' not in eligible streams ({', '.join(row['allowed_courses'])})."
        )

    allowed_states = [s.lower() for s in (row.get("allowed_states") or [])]
    if allowed_states and profile.state.lower() not in allowed_states:
        blockers.append(
            f"Domicile restricted to {', '.join(row['allowed_states'])}."
        )

    allowed_categories = [c.lower() for c in (row.get("allowed_categories") or [])]
    student_categories = [c.lower() for c in profile.category]
    if allowed_categories:
        if not student_categories or not any(c in allowed_categories for c in student_categories):
            blockers.append(
                f"Reserved for category: {', '.join(row['allowed_categories'])}."
            )

    gender_rule = (row.get("gender_restriction") or "all").lower()
    if gender_rule != "all" and profile.gender.lower() != gender_rule:
        blockers.append(f"Restricted to {gender_rule} applicants.")

    max_income = row.get("max_family_income_inr")
    if max_income is not None and profile.family_income_inr > int(max_income):
        blockers.append(
            f"Family income ₹{profile.family_income_inr:,} exceeds cap of ₹{int(max_income):,}."
        )

    min_pct = float(row.get("min_percentage") or 0)
    if profile.percentage < min_pct:
        blockers.append(
            f"Requires at least {min_pct:.0f}% marks (profile has {profile.percentage:.1f}%)."
        )

    return blockers


ELIGIBLE_SQL = """
WITH ranked_scholarships AS (
    SELECT
        id,
        name,
        provider,
        provider_type,
        benefit_amount_inr,
        benefit_description,
        min_level,
        max_level,
        allowed_courses,
        allowed_states,
        allowed_categories,
        gender_restriction,
        max_family_income_inr,
        min_percentage,
        requires_sop,
        deadline,
        official_url,
        last_verified_at,
        CASE min_level
            WHEN 'class_11_12' THEN 1
            WHEN 'diploma' THEN 2
            WHEN 'ug' THEN 3
            WHEN 'pg' THEN 4
            WHEN 'phd' THEN 5
        END AS min_rank,
        CASE max_level
            WHEN 'class_11_12' THEN 1
            WHEN 'diploma' THEN 2
            WHEN 'ug' THEN 3
            WHEN 'pg' THEN 4
            WHEN 'phd' THEN 5
        END AS max_rank
    FROM scholarships
)
SELECT
    id,
    name,
    provider,
    provider_type,
    benefit_amount_inr,
    benefit_description,
    min_level,
    max_level,
    allowed_courses,
    allowed_states,
    allowed_categories,
    gender_restriction,
    max_family_income_inr,
    min_percentage,
    requires_sop,
    deadline,
    official_url,
    last_verified_at
FROM ranked_scholarships
WHERE min_rank <= %s
  AND max_rank >= %s
  AND (
        cardinality(allowed_courses) = 0
        OR %s = 'all'
        OR %s = ANY(allowed_courses)
      )
  AND (
        cardinality(allowed_states) = 0
        OR %s = ANY(allowed_states)
      )
  AND (
        cardinality(allowed_categories) = 0
        OR (cardinality(%s::text[]) > 0 AND allowed_categories && %s::text[])
      )
  AND (
        gender_restriction = 'all'
        OR gender_restriction = %s
      )
  AND (
        max_family_income_inr IS NULL
        OR %s <= max_family_income_inr
      )
  AND %s >= min_percentage
ORDER BY
    benefit_amount_inr DESC,
    deadline ASC NULLS LAST,
    id ASC;
"""


def find_eligible_scholarships(conn: Any, profile: StudentProfile) -> list[dict[str, Any]]:
    student_rank = LEVEL_RANK[profile.level.value]
    course = profile.course.lower()
    categories = profile.category
    params = (
        student_rank,
        student_rank,
        course,
        course,
        profile.state,
        categories,
        categories,
        profile.gender,
        profile.family_income_inr,
        profile.percentage,
    )
    with conn.cursor() as cur:
        cur.execute(ELIGIBLE_SQL, params)
        return list(cur.fetchall())


def find_near_misses(conn: Any, profile: StudentProfile, limit: int = 4) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, name, provider, provider_type, benefit_amount_inr,
                min_level, max_level, allowed_courses, allowed_states,
                allowed_categories, gender_restriction, max_family_income_inr,
                min_percentage, official_url
            FROM scholarships
            ORDER BY benefit_amount_inr DESC, id ASC;
            """
        )
        rows = list(cur.fetchall())

    near_misses: list[dict[str, Any]] = []
    for row in rows:
        blockers = evaluate_row_eligibility(row, profile)
        if 1 <= len(blockers) <= 2:
            near_misses.append({
                "id": row["id"],
                "name": row["name"],
                "provider": row["provider"],
                "provider_type": row["provider_type"],
                "benefit_amount_inr": row["benefit_amount_inr"],
                "official_url": row["official_url"],
                "blocking_rules": blockers,
            })
    near_misses.sort(key=lambda item: (len(item["blocking_rules"]), -item["benefit_amount_inr"]))
    return near_misses[:limit]


def get_scholarship_checklist(conn: Any, scholarship_id: int) -> dict[str, Any] | None:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, name, provider, provider_type, benefit_amount_inr,
                benefit_description, requires_sop, application_steps,
                deadline, official_url, last_verified_at
            FROM scholarships
            WHERE id = %s;
            """,
            (scholarship_id,),
        )
        scholarship = cur.fetchone()
        if not scholarship:
            return None

        cur.execute(
            """
            SELECT id, document_name, where_to_get, notes
            FROM scholarship_documents
            WHERE scholarship_id = %s
            ORDER BY id ASC;
            """,
            (scholarship_id,),
        )
        documents = list(cur.fetchall())

        cur.execute(
            """
            SELECT tip
            FROM scholarship_rejection_tips
            WHERE scholarship_id = %s
            ORDER BY id ASC;
            """,
            (scholarship_id,),
        )
        tips = [row["tip"] for row in cur.fetchall()]

    return {
        "scholarship": scholarship,
        "documents": documents,
        "rejection_tips": tips,
    }


def get_scholarship_by_id(conn: Any, scholarship_id: int) -> dict[str, Any] | None:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, name, provider, provider_type, benefit_amount_inr,
                benefit_description, requires_sop, deadline, official_url
            FROM scholarships
            WHERE id = %s;
            """,
            (scholarship_id,),
        )
        return cur.fetchone()


def list_all_scholarships(conn: Any) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, name, provider, provider_type, benefit_amount_inr,
                requires_sop, deadline, official_url
            FROM scholarships
            ORDER BY requires_sop DESC, benefit_amount_inr DESC, id ASC;
            """
        )
        return list(cur.fetchall())


def log_anonymous_search(conn: Any, profile: StudentProfile, matched_count: int) -> None:
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO search_logs (level, state, income_band, matched_count)
            VALUES (%s, %s, %s, %s);
            """,
            (
                profile.level.value,
                profile.state,
                compute_income_band(profile.family_income_inr),
                matched_count,
            ),
        )
        conn.commit()
