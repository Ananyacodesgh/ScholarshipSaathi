import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  LEVEL_RANK,
  SCHOLARSHIPS,
  type EducationLevel,
  type ScholarshipRecord,
} from './scholarshipsData.ts';

export const DISCLAIMER = 'Confirm eligibility, deadlines and amounts on the official portal before applying.';

// Lazy Gemini AI client (strictly server-side)
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.LLM_API_KEY;
  if (!apiKey || apiKey.startsWith('MY_')) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

// Basic sliding-window rate limiter on AI endpoints (20 req / min / IP)
const rateBuckets = new Map<string, number[]>();

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const recent = (rateBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 20) {
    rateBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return false;
}

export interface StudentProfileInput {
  level: EducationLevel;
  course: string;
  state: string;
  category: string[];
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say';
  family_income_inr: number;
  percentage: number;
  first_gen: boolean;
}

export function validateProfile(body: unknown): StudentProfileInput {
  if (!body || typeof body !== 'object') throw new Error('Invalid JSON payload.');
  const b = body as Record<string, unknown>;
  const forbiddenKeys = ['aadhaar', 'phone', 'mobile', 'bank', 'account_number', 'ifsc', 'name', 'full_name'];
  for (const key of Object.keys(b)) {
    if (forbiddenKeys.includes(key.toLowerCase())) {
      throw new Error(`Personal identifier '${key}' is not collected.`);
    }
  }
  const level = String(b.level || '') as EducationLevel;
  if (!(level in LEVEL_RANK)) throw new Error('Invalid study level.');
  const course = String(b.course || '').trim();
  const state = String(b.state || '').trim();
  if (!course || !state) throw new Error('Course and state are required.');
  const category = Array.isArray(b.category) ? b.category.map((c) => String(c).trim()).filter(Boolean) : [];
  const gender = String(b.gender || 'prefer_not_to_say') as StudentProfileInput['gender'];
  if (!['female', 'male', 'other', 'prefer_not_to_say'].includes(gender)) throw new Error('Invalid gender value.');
  const income = Number(b.family_income_inr);
  const pct = Number(b.percentage);
  if (!Number.isFinite(income) || income < 0) throw new Error('Invalid family income.');
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) throw new Error('Percentage must be between 0 and 100.');

  return {
    level,
    course,
    state,
    category,
    gender,
    family_income_inr: Math.round(income),
    percentage: pct,
    first_gen: Boolean(b.first_gen),
  };
}

export function evaluateEligibility(row: ScholarshipRecord, profile: StudentProfileInput): string[] {
  const blockers: string[] = [];
  const sRank = LEVEL_RANK[profile.level];
  if (sRank < LEVEL_RANK[row.min_level] || sRank > LEVEL_RANK[row.max_level]) {
    blockers.push(`Study level (${profile.level.replace('_', ' ')}) is outside ${row.min_level}–${row.max_level}.`);
  }
  if (row.allowed_courses.length > 0 && profile.course.toLowerCase() !== 'all') {
    if (!row.allowed_courses.map((c) => c.toLowerCase()).includes(profile.course.toLowerCase())) {
      blockers.push(`Course '${profile.course}' not in eligible streams (${row.allowed_courses.join(', ')}).`);
    }
  }
  if (row.allowed_states.length > 0) {
    if (!row.allowed_states.map((s) => s.toLowerCase()).includes(profile.state.toLowerCase())) {
      blockers.push(`Domicile restricted to ${row.allowed_states.join(', ')}.`);
    }
  }
  if (row.allowed_categories.length > 0) {
    const allowedCats = row.allowed_categories.map((c) => c.toLowerCase());
    const studentCats = profile.category.map((c) => c.toLowerCase());
    if (studentCats.length === 0 || !studentCats.some((c) => allowedCats.includes(c))) {
      blockers.push(`Reserved for category: ${row.allowed_categories.join(', ')}.`);
    }
  }
  if (row.gender_restriction !== 'all' && profile.gender !== row.gender_restriction) {
    blockers.push(`Restricted to ${row.gender_restriction} applicants.`);
  }
  if (row.max_family_income_inr !== null && profile.family_income_inr > row.max_family_income_inr) {
    blockers.push(
      `Family income ₹${profile.family_income_inr.toLocaleString('en-IN')} exceeds cap of ₹${row.max_family_income_inr.toLocaleString('en-IN')}.`
    );
  }
  if (profile.percentage < row.min_percentage) {
    blockers.push(`Requires at least ${row.min_percentage}% marks (profile has ${profile.percentage}%).`);
  }
  return blockers;
}

interface LLMRankedItem {
  scholarship_id: number;
  match_strength: 'high' | 'medium' | 'low';
  reasons: string[];
  conditions_to_verify: string[];
}

async function rankWithGemini(
  profile: StudentProfileInput,
  candidates: ScholarshipRecord[]
): Promise<{ ranked: LLMRankedItem[] | null; notice: string | null }> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ranked: null,
      notice: 'AI ranking unavailable (API key not configured). Showing rule-verified matches.',
    };
  }

  const candidateRows = candidates.map((c) => ({
    scholarship_id: c.id,
    name: c.name,
    provider: c.provider,
    provider_type: c.provider_type,
    benefit_amount_inr: c.benefit_amount_inr,
    benefit_description: c.benefit_description,
    allowed_courses: c.allowed_courses,
    allowed_states: c.allowed_states,
    allowed_categories: c.allowed_categories,
    gender_restriction: c.gender_restriction,
    max_family_income_inr: c.max_family_income_inr,
    min_percentage: c.min_percentage,
    requires_sop: c.requires_sop,
    deadline: c.deadline,
  }));

  const prompt = `Rank and explain these SQL-verified candidate scholarships for the student profile.
STUDENT_PROFILE: ${JSON.stringify(profile)}
CANDIDATE_ROWS: ${JSON.stringify(candidateRows)}
Return JSON matching the schema. Use ONLY facts present in CANDIDATE_ROWS.`;

  const allowedIds = new Set(candidates.map((c) => c.id));
  const model = process.env.LLM_MODEL || 'gemini-4-hydrogen';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents:
          attempt === 0 ? prompt : `${prompt}\nIMPORTANT: Previous output was malformed. Strictly follow the JSON schema.`,
        config: {
          systemInstruction:
            'You are a scholarship advisor for Indian students. Use ONLY the supplied candidate rows. NEVER invent scholarships, amounts, deadlines, or facts not in the data.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ranked_matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    scholarship_id: { type: Type.INTEGER },
                    match_strength: { type: Type.STRING },
                    reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
                    conditions_to_verify: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['scholarship_id', 'match_strength', 'reasons', 'conditions_to_verify'],
                },
              },
            },
            required: ['ranked_matches'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as { ranked_matches?: unknown[] };
      if (!Array.isArray(parsed.ranked_matches)) throw new Error('Missing ranked_matches');

      const validated: LLMRankedItem[] = [];
      for (const rawItem of parsed.ranked_matches) {
        const item = rawItem as Record<string, unknown>;
        const sid = Number(item.scholarship_id);
        if (!allowedIds.has(sid)) continue;
        const strength = ['high', 'medium', 'low'].includes(String(item.match_strength))
          ? (String(item.match_strength) as 'high' | 'medium' | 'low')
          : 'medium';
        const reasons = Array.isArray(item.reasons) ? item.reasons.map(String).slice(0, 4) : [];
        const conditions = Array.isArray(item.conditions_to_verify)
          ? item.conditions_to_verify.map(String).slice(0, 4)
          : [];
        if (reasons.length === 0 || conditions.length === 0) continue;
        validated.push({ scholarship_id: sid, match_strength: strength, reasons, conditions_to_verify: conditions });
      }
      if (validated.length === 0) throw new Error('No valid ranked rows');
      return { ranked: validated, notice: null };
    } catch (err) {
      const msg = String(err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return { ranked: null, notice: 'AI service is busy right now. Showing rule-verified matches.' };
      }
    }
  }

  return { ranked: null, notice: 'AI explanation temporarily unavailable. Showing rule-verified matches.' };
}

function buildFallbackReasons(row: ScholarshipRecord, profile: StudentProfileInput): string[] {
  const reasons = [
    `Matches your ${profile.level.replace('_', ' ').toUpperCase()} level and ${profile.percentage}% academic score.`,
  ];
  if (row.max_family_income_inr === null) {
    reasons.push('Open across all family income brackets.');
  } else {
    reasons.push(
      `Family income (₹${profile.family_income_inr.toLocaleString('en-IN')}) is within the ₹${row.max_family_income_inr.toLocaleString('en-IN')} limit.`
    );
  }
  if (row.allowed_states.length === 0) {
    reasons.push('Available across all Indian states and UTs.');
  } else {
    reasons.push(`Open to domiciled students in ${row.allowed_states.join(', ')}.`);
  }
  return reasons;
}

export interface ServiceResult<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export async function matchScholarships(rawBody: unknown): Promise<ServiceResult> {
  let profile: StudentProfileInput;
  try {
    profile = validateProfile(rawBody);
  } catch (err) {
    return { status: 400, body: { detail: (err as Error).message } };
  }

  const candidates = SCHOLARSHIPS.filter((s) => evaluateEligibility(s, profile).length === 0).sort(
    (a, b) => b.benefit_amount_inr - a.benefit_amount_inr
  );

  if (candidates.length === 0) {
    const nearMisses = SCHOLARSHIPS.map((s) => ({
      id: s.id,
      name: s.name,
      provider: s.provider,
      provider_type: s.provider_type,
      benefit_amount_inr: s.benefit_amount_inr,
      official_url: s.official_url,
      blocking_rules: evaluateEligibility(s, profile),
    }))
      .filter((item) => item.blocking_rules.length >= 1 && item.blocking_rules.length <= 2)
      .sort((a, b) => a.blocking_rules.length - b.blocking_rules.length || b.benefit_amount_inr - a.benefit_amount_inr)
      .slice(0, 4);

    return {
      status: 200,
      body: {
        total_potential_inr: 0,
        ai_ranked: false,
        ai_notice: null,
        disclaimer: DISCLAIMER,
        matches: [],
        near_misses: nearMisses,
      },
    };
  }

  const { ranked, notice } = await rankWithGemini(profile, candidates);
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<number>();
  const matches = [];

  if (ranked) {
    for (const item of ranked) {
      const row = byId.get(item.scholarship_id);
      if (!row || seen.has(row.id)) continue;
      seen.add(row.id);
      matches.push({
        id: row.id,
        name: row.name,
        provider: row.provider,
        provider_type: row.provider_type,
        benefit_amount_inr: row.benefit_amount_inr,
        benefit_description: row.benefit_description,
        match_strength: item.match_strength,
        reasons: item.reasons,
        conditions_to_verify: item.conditions_to_verify,
        requires_sop: row.requires_sop,
        is_merit: row.min_percentage >= 60,
        is_need_based: row.max_family_income_inr !== null,
        deadline: row.deadline,
        official_url: row.official_url,
        last_verified_at: row.last_verified_at,
      });
    }
  }

  for (const row of candidates) {
    if (seen.has(row.id)) continue;
    const strength =
      profile.percentage - row.min_percentage >= 5 &&
      (row.max_family_income_inr === null || profile.family_income_inr <= row.max_family_income_inr * 0.85)
        ? 'high'
        : 'medium';
    matches.push({
      id: row.id,
      name: row.name,
      provider: row.provider,
      provider_type: row.provider_type,
      benefit_amount_inr: row.benefit_amount_inr,
      benefit_description: row.benefit_description,
      match_strength: strength,
      reasons: buildFallbackReasons(row, profile),
      conditions_to_verify: [
        'Verify current academic cycle dates and income/caste certificate format on the official portal.',
        ...(row.requires_sop ? ['Requires a Statement of Purpose or personal essay during submission.'] : []),
      ],
      requires_sop: row.requires_sop,
      is_merit: row.min_percentage >= 60,
      is_need_based: row.max_family_income_inr !== null,
      deadline: row.deadline,
      official_url: row.official_url,
      last_verified_at: row.last_verified_at,
    });
  }

  const totalPotential = matches.reduce((sum, m) => sum + m.benefit_amount_inr, 0);
  return {
    status: 200,
    body: {
      total_potential_inr: totalPotential,
      ai_ranked: ranked !== null,
      ai_notice: notice,
      disclaimer: DISCLAIMER,
      matches,
      near_misses: [],
    },
  };
}

export function listScholarships(): ServiceResult {
  const list = [...SCHOLARSHIPS]
    .sort((a, b) => Number(b.requires_sop) - Number(a.requires_sop) || b.benefit_amount_inr - a.benefit_amount_inr)
    .map((s) => ({
      id: s.id,
      name: s.name,
      provider: s.provider,
      provider_type: s.provider_type,
      benefit_amount_inr: s.benefit_amount_inr,
      requires_sop: s.requires_sop,
      deadline: s.deadline,
      official_url: s.official_url,
    }));
  return { status: 200, body: { scholarships: list } };
}

export function subscribeAlerts(rawBody: unknown): ServiceResult {
  const email = String((rawBody as { email?: unknown } | null)?.email || '')
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, body: { detail: 'Please enter a valid email address.' } };
  }
  return { status: 200, body: { subscribed: true, message: 'Subscribed for monthly deadline alerts.' } };
}

export function getScholarshipChecklist(id: number): ServiceResult {
  const s = SCHOLARSHIPS.find((item) => item.id === id);
  if (!s) {
    return { status: 404, body: { detail: 'Scholarship not found.' } };
  }
  return {
    status: 200,
    body: {
      scholarship_id: s.id,
      name: s.name,
      provider: s.provider,
      provider_type: s.provider_type,
      benefit_amount_inr: s.benefit_amount_inr,
      benefit_description: s.benefit_description,
      requires_sop: s.requires_sop,
      deadline: s.deadline,
      official_url: s.official_url,
      last_verified_at: s.last_verified_at,
      disclaimer: DISCLAIMER,
      documents: s.documents,
      application_steps: s.application_steps,
      rejection_tips: s.rejection_tips,
    },
  };
}

export async function generateSopDraft(rawBody: unknown): Promise<ServiceResult> {
  const b = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const scholarshipId = Number(b?.scholarship_id);
  const bullets = Array.isArray(b?.bullets) ? b.bullets.map((x) => String(x).trim()).filter(Boolean) : [];
  const wordLimit = Math.min(300, Math.max(150, Number(b?.word_limit || 220)));
  const language = b?.language === 'hi' ? 'hi' : 'en';

  if (!Number.isInteger(scholarshipId) || scholarshipId < 1) {
    return { status: 400, body: { detail: 'Invalid scholarship_id.' } };
  }
  if (bullets.length < 3 || bullets.length > 4) {
    return { status: 400, body: { detail: 'Please provide 3 to 4 non-empty bullet points.' } };
  }

  const scholarship = SCHOLARSHIPS.find((s) => s.id === scholarshipId);
  if (!scholarship) {
    return { status: 404, body: { detail: 'Scholarship not found.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return { status: 503, body: { detail: 'GEMINI_API_KEY is not configured on the server.' } };
  }

  const langLabel = language === 'hi' ? 'Hindi (Devanagari script)' : 'English';
  const prompt = `Draft a sincere Statement of Purpose based strictly on the student's bullet points.
INPUT: ${JSON.stringify({
    scholarship_name: scholarship.name,
    provider: scholarship.provider,
    benefit_description: scholarship.benefit_description,
    target_word_limit: wordLimit,
    language: langLabel,
    student_bullets: bullets,
  })}
Return JSON with \`draft\` and \`details_to_personalise\` (3-5 short items).`;

  const model = process.env.LLM_MODEL || 'gemini-4-hydrogen';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents:
          attempt === 0
            ? prompt
            : `${prompt}\nIMPORTANT: Strictly return valid JSON with draft and details_to_personalise.`,
        config: {
          systemInstruction:
            'You help Indian students draft a sincere Statement of Purpose (SOP). Write ONLY from the student bullet points supplied. NEVER invent achievements, grades, awards, or facts.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              draft: { type: Type.STRING },
              details_to_personalise: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['draft', 'details_to_personalise'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{}').trim()) as {
        draft?: string;
        details_to_personalise?: string[];
      };
      if (!parsed.draft || parsed.draft.trim().length < 30 || !Array.isArray(parsed.details_to_personalise)) {
        throw new Error('Malformed SOP JSON');
      }
      const draft = parsed.draft.trim();
      const actualWordCount = draft.split(/\s+/).filter(Boolean).length;
      return {
        status: 200,
        body: {
          scholarship_id: scholarship.id,
          scholarship_name: scholarship.name,
          language,
          word_limit: wordLimit,
          actual_word_count: actualWordCount,
          draft,
          details_to_personalise: parsed.details_to_personalise.slice(0, 6),
          disclaimer: DISCLAIMER,
        },
      };
    } catch (err) {
      const msg = String(err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return { status: 429, body: { detail: 'AI service rate limit reached. Please try again in a minute.' } };
      }
    }
  }

  return { status: 503, body: { detail: 'Could not draft SOP right now. Please try again.' } };
}
