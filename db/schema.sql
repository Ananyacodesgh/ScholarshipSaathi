-- PostgreSQL schema for ScholarSaathi (Indian Scholarship Finder & Form Helper)
-- Run with: psql "$DATABASE_URL" -f db/schema.sql

BEGIN;

CREATE TABLE IF NOT EXISTS scholarships (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL,
    provider_type TEXT NOT NULL CHECK (provider_type IN ('central', 'state', 'private', 'institution')),
    benefit_amount_inr INTEGER NOT NULL CHECK (benefit_amount_inr >= 0),
    benefit_description TEXT NOT NULL,
    min_level TEXT NOT NULL CHECK (min_level IN ('class_11_12', 'diploma', 'ug', 'pg', 'phd')),
    max_level TEXT NOT NULL CHECK (max_level IN ('class_11_12', 'diploma', 'ug', 'pg', 'phd')),
    allowed_courses TEXT[] NOT NULL DEFAULT '{}',       -- empty array = all courses eligible
    allowed_states TEXT[] NOT NULL DEFAULT '{}',        -- empty array = all states/UTs eligible
    allowed_categories TEXT[] NOT NULL DEFAULT '{}',    -- empty array = all categories eligible
    gender_restriction TEXT NOT NULL DEFAULT 'all' CHECK (gender_restriction IN ('all', 'female', 'male', 'other')),
    max_family_income_inr INTEGER NULL CHECK (max_family_income_inr IS NULL OR max_family_income_inr >= 0),
    min_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (min_percentage >= 0 AND min_percentage <= 100),
    requires_sop BOOLEAN NOT NULL DEFAULT FALSE,
    application_steps TEXT[] NOT NULL DEFAULT '{}',
    deadline DATE NULL,
    official_url TEXT NOT NULL,
    last_verified_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS scholarship_documents (
    id SERIAL PRIMARY KEY,
    scholarship_id INTEGER NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
    document_name TEXT NOT NULL,
    where_to_get TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS scholarship_rejection_tips (
    id SERIAL PRIMARY KEY,
    scholarship_id INTEGER NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
    tip TEXT NOT NULL
);

-- Anonymous aggregate search logs (zero personal identifiers)
CREATE TABLE IF NOT EXISTS search_logs (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    level TEXT NOT NULL,
    state TEXT NOT NULL,
    income_band TEXT NOT NULL,
    matched_count INTEGER NOT NULL CHECK (matched_count >= 0)
);

-- GIN indexes on array columns for fast eligibility filtering
CREATE INDEX IF NOT EXISTS idx_scholarships_allowed_courses_gin
    ON scholarships USING GIN (allowed_courses);

CREATE INDEX IF NOT EXISTS idx_scholarships_allowed_states_gin
    ON scholarships USING GIN (allowed_states);

CREATE INDEX IF NOT EXISTS idx_scholarships_allowed_categories_gin
    ON scholarships USING GIN (allowed_categories);

-- B-tree indexes on income cap and deadline
CREATE INDEX IF NOT EXISTS idx_scholarships_max_income_btree
    ON scholarships USING BTREE (max_family_income_inr);

CREATE INDEX IF NOT EXISTS idx_scholarships_deadline_btree
    ON scholarships USING BTREE (deadline);

-- Foreign key lookup indexes
CREATE INDEX IF NOT EXISTS idx_scholarship_documents_scholarship_id
    ON scholarship_documents (scholarship_id);

CREATE INDEX IF NOT EXISTS idx_scholarship_rejection_tips_scholarship_id
    ON scholarship_rejection_tips (scholarship_id);

COMMIT;
