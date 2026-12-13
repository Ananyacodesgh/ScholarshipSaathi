import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { IncomingMessage } from 'node:http';
import {
  evaluateEligibility,
  getScholarshipChecklist,
  listScholarships,
  matchScholarships,
  subscribeAlerts,
  validateProfile,
  generateSopDraft,
} from './scholarshipService';
import { SCHOLARSHIPS } from './scholarshipsData';
import healthHandler from '../api/health';
import scholarshipsHandler from '../api/scholarships';
import checklistHandler from '../api/scholarships/[id]/checklist';
import matchHandler from '../api/match';
import alertsHandler from '../api/alerts';
import sopHandler from '../api/sop';
import type { VercelLikeRequest, VercelLikeResponse } from '../api/_lib/http';

function createMockReq(
  method: string,
  url: string,
  options?: { body?: unknown; query?: Record<string, string> }
): VercelLikeRequest {
  const emitter = new EventEmitter() as unknown as VercelLikeRequest;
  emitter.method = method;
  emitter.url = url;
  emitter.headers = { 'x-forwarded-for': '203.0.113.10' };
  emitter.socket = { remoteAddress: '127.0.0.1' } as IncomingMessage['socket'];
  if (options?.body !== undefined) {
    emitter.body = options.body;
  }
  if (options?.query) {
    emitter.query = options.query;
  }
  return emitter;
}

function createMockRes() {
  const headers = new Map<string, string>();
  let statusCode = 200;
  let jsonBody: unknown = null;
  let ended = false;

  const res: VercelLikeResponse = {
    setHeader(name: string, value: string | number | readonly string[]) {
      headers.set(name.toLowerCase(), Array.isArray(value) ? value.join(', ') : String(value));
      return this;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: unknown) {
      jsonBody = data;
      ended = true;
    },
    end(chunk?: unknown) {
      if (typeof chunk === 'string' && chunk.trim()) {
        jsonBody = JSON.parse(chunk);
      }
      ended = true;
      return this;
    },
  } as unknown as VercelLikeResponse;

  Object.defineProperty(res, 'statusCode', {
    get: () => statusCode,
    set: (v: number) => {
      statusCode = v;
    },
  });

  return {
    res,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return jsonBody as Record<string, unknown>;
    },
    get headers() {
      return headers;
    },
    get ended() {
      return ended;
    },
  };
}

test('validateProfile rejects personal identifiers and out-of-range fields', () => {
  assert.throws(
    () =>
      validateProfile({
        level: 'ug',
        course: 'Engineering',
        state: 'Maharashtra',
        category: ['General'],
        gender: 'female',
        family_income_inr: 200000,
        percentage: 85,
        first_gen: false,
        aadhaar: '1234',
      }),
    /Personal identifier/
  );

  assert.throws(
    () =>
      validateProfile({
        level: 'ug',
        course: 'Engineering',
        state: 'Maharashtra',
        category: [],
        gender: 'female',
        family_income_inr: 200000,
        percentage: 105,
        first_gen: false,
      }),
    /Percentage/
  );
});

test('matchScholarships returns rule-verified matches and near-misses cleanly', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevLlmKey = process.env.LLM_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.LLM_API_KEY;

  try {
    const eligibleRes = await matchScholarships({
      level: 'ug',
      course: 'Engineering',
      state: 'Maharashtra',
      category: ['OBC'],
      gender: 'female',
      family_income_inr: 180000,
      percentage: 82,
      first_gen: true,
    });
    assert.equal(eligibleRes.status, 200);
    const matches = eligibleRes.body.matches as Array<{ id: number; benefit_amount_inr: number }>;
    assert.ok(Array.isArray(matches) && matches.length > 0);
    assert.ok((eligibleRes.body.total_potential_inr as number) > 0);

    const noMatchRes = await matchScholarships({
      level: 'phd',
      course: 'Law',
      state: 'Goa',
      category: ['General'],
      gender: 'male',
      family_income_inr: 9000000,
      percentage: 42,
      first_gen: false,
    });
    assert.equal(noMatchRes.status, 200);
    assert.equal((noMatchRes.body.matches as unknown[]).length, 0);
    assert.ok(Array.isArray(noMatchRes.body.near_misses));
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    if (prevLlmKey !== undefined) process.env.LLM_API_KEY = prevLlmKey;
  }
});

test('evaluateEligibility checks income and percentage caps accurately', () => {
  const sample = SCHOLARSHIPS[0];
  const blockers = evaluateEligibility(sample, {
    level: sample.min_level,
    course: sample.allowed_courses[0] || 'Engineering',
    state: sample.allowed_states[0] || 'Maharashtra',
    category: sample.allowed_categories.length ? [sample.allowed_categories[0]] : ['General'],
    gender: sample.gender_restriction === 'all' ? 'female' : sample.gender_restriction,
    family_income_inr: sample.max_family_income_inr ? sample.max_family_income_inr + 50000 : 100000,
    percentage: Math.max(0, sample.min_percentage - 20),
    first_gen: false,
  });
  assert.ok(blockers.length >= 1);
});

test('checklist, scholarship list, alerts, and SOP validation return expected responses', async () => {
  const listRes = listScholarships();
  assert.equal(listRes.status, 200);
  assert.equal((listRes.body.scholarships as unknown[]).length, SCHOLARSHIPS.length);

  const okChecklist = getScholarshipChecklist(SCHOLARSHIPS[0].id);
  assert.equal(okChecklist.status, 200);
  assert.equal(okChecklist.body.scholarship_id, SCHOLARSHIPS[0].id);

  const missingChecklist = getScholarshipChecklist(999999);
  assert.equal(missingChecklist.status, 404);

  assert.equal(subscribeAlerts({ email: 'student@example.com' }).status, 200);
  assert.equal(subscribeAlerts({ email: 'not-an-email' }).status, 400);

  const sopInvalid = await generateSopDraft({
    scholarship_id: SCHOLARSHIPS[0].id,
    bullets: ['Only one bullet'],
    word_limit: 200,
    language: 'en',
  });
  assert.equal(sopInvalid.status, 400);
});

test('Vercel API handlers enforce methods and wire to shared service cleanly', async () => {
  const healthMock = createMockRes();
  healthHandler(createMockReq('GET', '/api/health'), healthMock.res);
  assert.equal(healthMock.statusCode, 200);
  assert.deepEqual(healthMock.body, { status: 'ok' });

  const badMethod = createMockRes();
  healthHandler(createMockReq('POST', '/api/health'), badMethod.res);
  assert.equal(badMethod.statusCode, 405);

  const listMock = createMockRes();
  scholarshipsHandler(createMockReq('GET', '/api/scholarships'), listMock.res);
  assert.equal(listMock.statusCode, 200);
  assert.equal((listMock.body.scholarships as unknown[]).length, SCHOLARSHIPS.length);

  const checklistMock = createMockRes();
  checklistHandler(
    createMockReq('GET', `/api/scholarships/${SCHOLARSHIPS[0].id}/checklist`, {
      query: { id: String(SCHOLARSHIPS[0].id) },
    }),
    checklistMock.res
  );
  assert.equal(checklistMock.statusCode, 200);
  assert.equal(checklistMock.body.scholarship_id, SCHOLARSHIPS[0].id);

  const alertsMock = createMockRes();
  await alertsHandler(
    createMockReq('POST', '/api/alerts', { body: { email: 'test@example.com' } }),
    alertsMock.res
  );
  assert.equal(alertsMock.statusCode, 200);
  assert.equal(alertsMock.body.subscribed, true);

  const matchMock = createMockRes();
  await matchHandler(
    createMockReq('POST', '/api/match', {
      body: {
        level: 'ug',
        course: 'Engineering',
        state: 'Karnataka',
        category: ['General'],
        gender: 'female',
        family_income_inr: 200000,
        percentage: 85,
        first_gen: false,
      },
    }),
    matchMock.res
  );
  assert.equal(matchMock.statusCode, 200);
  assert.ok(Array.isArray(matchMock.body.matches));

  const sopMock = createMockRes();
  await sopHandler(
    createMockReq('POST', '/api/sop', {
      body: { scholarship_id: 1, bullets: ['one'], language: 'en' },
    }),
    sopMock.res
  );
  assert.equal(sopMock.statusCode, 400);
});
