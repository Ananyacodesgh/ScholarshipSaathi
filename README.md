# ScholarSaathi — Scholarship Finder & Form Helper for Indian Students

A focused scholarship matching, document checklist, and Statement of Purpose (SOP) helper for Indian students.

**Core Guarantee:** The AI never invents scholarships. Every match is filtered first by parameterised PostgreSQL queries against hard eligibility rules (`level`, `course`, `state`, `category`, `gender`, `family_income_inr`, `percentage`). The LLM receives only those verified candidate rows to rank, explain fit, flag conditions to double-check, or draft an SOP strictly from the student's own bullet points.

> Always confirm eligibility, deadlines, and benefit amounts on the official scholarship portal before applying.

---

## Project Structure

```text
backend/
  main.py                  # FastAPI app, CORS, rate limiter, static mount, /health
  db.py                    # psycopg3 pool & parameterised PostgreSQL eligibility queries
  models.py                # Pydantic v2 request, response, and LLM validation models
  llm.py                   # Gemini API wrapper with JSON validation, 1 retry & SQL fallback
  prompts.py               # Grounded prompts for ranking and English/Hindi SOP drafting
  requirements.txt
  routes/
    match.py               # POST /api/match
    scholarships.py        # GET  /api/scholarships/{id}/checklist
    sop.py                 # POST /api/sop
db/
  schema.sql               # PostgreSQL tables + GIN & B-tree indexes
  seed.sql                 # 20 sample Indian scholarship schemes (verify before use)
frontend/
  index.html               # Vanilla HTML + pinned Three.js r169 CDN importmap
  styles.css               # Glassmorphism, light/dark CSS tokens, micro-interactions
  app.js                   # 4-step workflow (Profile -> Matches -> Checklist -> SOP Helper)
  scene.js                 # Three.js hero scene (Graduation Cap, ₹ Coins, Scroll, Sparkles)
  cursor.js                # Desktop glowing orb cursor & mobile tap ripples
  scroll.js                # Top progress bar mascot & staggered scroll reveals
tests/
  test_eligibility_filter.py
```

---

## Setup Steps (Python + PostgreSQL + Vanilla Frontend)

### 1. Create the PostgreSQL Database

```bash
createdb scholarsaathi
```

### 2. Run Schema and Seed Data

```bash
psql "postgresql://postgres:postgres@localhost:5432/scholarsaathi" -f db/schema.sql
psql "postgresql://postgres:postgres@localhost:5432/scholarsaathi" -f db/seed.sql
```

*(Note: `db/seed.sql` contains sample data for 20 well-known Indian schemes—verify cycles, amounts, and deadlines on official portals before production use.)*

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `LLM_API_KEY` (or `GEMINI_API_KEY`) — Server-side Gemini API key (never exposed to browser)

### 4. Start the FastAPI Backend

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### 5. Open the Frontend

FastAPI mounts `frontend/` directly at `http://localhost:8000/`, or you can serve `frontend/` separately and point API calls to your FastAPI host.

### 6. Run Tests

```bash
pytest -v
```

---

## Deploying to Vercel

This repository is configured for Vercel with a Vite static frontend (`dist/`) and Node.js Serverless Functions under `api/`.

1. **Import the repository in Vercel** (or run `npx vercel` from the project root). Vercel reads `vercel.json` automatically (`buildCommand: npm run build`, `outputDirectory: dist`).
2. **Configure Environment Variables** in your Vercel Project Settings -> Environment Variables:
   - `GEMINI_API_KEY` — Server-side Gemini API key used by `/api/match` and `/api/sop` (if omitted, `/api/match` still returns rule-verified matches).
   - `LLM_MODEL` *(optional)* — Defaults to `gemini-4-hydrogen`.
3. **Deploy**: Push to your connected Git branch or run `npx vercel --prod`.

