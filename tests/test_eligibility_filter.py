from __future__ import annotations

from backend.db import compute_income_band, evaluate_row_eligibility
from backend.models import EducationLevel, StudentProfile


def _sample_row(**overrides):
    base = {
        "id": 1,
        "name": "Sample Scheme",
        "min_level": "ug",
        "max_level": "pg",
        "allowed_courses": [],
        "allowed_states": [],
        "allowed_categories": [],
        "gender_restriction": "all",
        "max_family_income_inr": 450000,
        "min_percentage": 60.0,
    }
    base.update(overrides)
    return base


def _sample_profile(**overrides):
    base = {
        "level": EducationLevel.UG,
        "course": "engineering",
        "state": "Maharashtra",
        "category": ["OBC"],
        "gender": "female",
        "family_income_inr": 300000,
        "percentage": 78.5,
        "first_gen": True,
    }
    base.update(overrides)
    return StudentProfile(**base)


def test_income_above_limit_excludes_scheme():
    row = _sample_row(max_family_income_inr=250000)
    profile = _sample_profile(family_income_inr=320000)
    blockers = evaluate_row_eligibility(row, profile)
    assert len(blockers) == 1
    assert "exceeds cap" in blockers[0]


def test_empty_category_list_allows_all_categories():
    row = _sample_row(allowed_categories=[])
    profile_with_empty_cat = _sample_profile(category=[])
    profile_with_general = _sample_profile(category=["General"])
    assert evaluate_row_eligibility(row, profile_with_empty_cat) == []
    assert evaluate_row_eligibility(row, profile_with_general) == []


def test_restricted_category_blocks_unlisted_or_empty_student_category():
    row = _sample_row(allowed_categories=["SC", "ST"])
    assert len(evaluate_row_eligibility(row, _sample_profile(category=["OBC"]))) == 1
    assert len(evaluate_row_eligibility(row, _sample_profile(category=[]))) == 1
    assert evaluate_row_eligibility(row, _sample_profile(category=["SC"])) == []


def test_empty_state_allows_all_states_and_restricted_state_filters():
    pan_india_row = _sample_row(allowed_states=[])
    wb_row = _sample_row(allowed_states=["West Bengal"])
    mh_profile = _sample_profile(state="Maharashtra")
    wb_profile = _sample_profile(state="West Bengal")

    assert evaluate_row_eligibility(pan_india_row, mh_profile) == []
    assert len(evaluate_row_eligibility(wb_row, mh_profile)) == 1
    assert evaluate_row_eligibility(wb_row, wb_profile) == []


def test_gender_percentage_and_level_bounds():
    pragati = _sample_row(
        min_level="diploma",
        max_level="ug",
        allowed_courses=["engineering", "diploma_iti"],
        gender_restriction="female",
        min_percentage=50.0,
    )
    assert evaluate_row_eligibility(pragati, _sample_profile(gender="female", level=EducationLevel.UG)) == []
    assert len(evaluate_row_eligibility(pragati, _sample_profile(gender="male", level=EducationLevel.UG))) == 1
    assert len(evaluate_row_eligibility(pragati, _sample_profile(gender="female", level=EducationLevel.PG))) == 1
    assert len(evaluate_row_eligibility(pragati, _sample_profile(gender="female", percentage=45.0))) == 1


def test_income_bands_contain_no_pii():
    assert compute_income_band(95000) == "0-1L"
    assert compute_income_band(250000) == "1L-2.5L"
    assert compute_income_band(450000) == "2.5L-5L"
    assert compute_income_band(800000) == "5L-8L"
    assert compute_income_band(1200000) == "8L+"
