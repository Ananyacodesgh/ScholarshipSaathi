import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildScholarshipPackage,
  sanitizePdfFilename,
  wrapTextByWidth,
} from './scholarshipPackage';
import type { ChecklistResponse, MatchCandidate, SOPResponse, StudentProfile } from '../types/scholarship';

const SAMPLE_CHECKLIST: ChecklistResponse = {
  scholarship_id: 13,
  name: 'Reliance Foundation Undergraduate Scholarships',
  provider: 'Reliance Foundation',
  provider_type: 'private',
  benefit_amount_inr: 200000,
  benefit_description: 'Up to ₹2,00,000 over the duration of the undergraduate degree.',
  requires_sop: true,
  deadline: 'October 2026',
  official_url: 'https://www.scholarships.reliancefoundation.org',
  last_verified_at: '2026-09-01',
  disclaimer: 'Confirm eligibility, deadlines and amounts on the official portal before applying.',
  documents: [
    {
      id: 1,
      document_name: 'Class 12 Marksheet',
      where_to_get: 'School or DigiLocker',
      notes: 'Clear scanned PDF',
    },
    {
      id: 2,
      document_name: 'Family Income Proof',
      where_to_get: 'Tehsildar / Revenue Office',
      notes: '',
    },
  ],
  application_steps: [
    'Register on the Reliance Foundation portal.',
    'Complete the aptitude test and upload documents.',
  ],
  rejection_tips: [
    'Do not upload blurred marksheets.',
    'Complete the mandatory aptitude test before the deadline.',
  ],
};

const SAMPLE_PROFILE: StudentProfile = {
  level: 'ug',
  course: 'engineering',
  state: 'Maharashtra',
  category: ['OBC'],
  gender: 'female',
  family_income_inr: 250000,
  percentage: 86.5,
  first_gen: true,
};

const SAMPLE_MATCH: MatchCandidate = {
  id: 13,
  name: 'Reliance Foundation Undergraduate Scholarships',
  provider: 'Reliance Foundation',
  provider_type: 'private',
  benefit_amount_inr: 200000,
  benefit_description: 'Up to ₹2,00,000 over the duration of the undergraduate degree.',
  match_strength: 'high',
  reasons: ['Matches UG engineering profile', 'Family income within limit'],
  conditions_to_verify: ['Verify aptitude test window on official portal'],
  requires_sop: true,
  is_merit: true,
  is_need_based: true,
  deadline: 'October 2026',
  official_url: 'https://www.scholarships.reliancefoundation.org',
  last_verified_at: '2026-09-01',
};

const SAMPLE_SOP: SOPResponse = {
  scholarship_id: 13,
  scholarship_name: 'Reliance Foundation Undergraduate Scholarships',
  language: 'en',
  word_limit: 220,
  actual_word_count: 145,
  draft: 'I am a first-year engineering student from Maharashtra.\n\nThis support helps me focus on my studies.',
  details_to_personalise: ['Add your college name', 'Mention your branch of engineering'],
  disclaimer: 'Confirm eligibility, deadlines and amounts on the official portal before applying.',
};

test('buildScholarshipPackage assembles full package with checklist, profile, match, and SOP', () => {
  const pkg = buildScholarshipPackage({
    scholarshipId: 13,
    checklist: SAMPLE_CHECKLIST,
    checkedDocumentIds: [1],
    profile: SAMPLE_PROFILE,
    includeProfile: true,
    matchCandidate: SAMPLE_MATCH,
    sopResult: SAMPLE_SOP,
    sopBullets: ['Point 1', 'Point 2', 'Point 3', ''],
    sopWordLimit: 220,
    sopLanguage: 'en',
    generatedAt: new Date('2026-10-15T10:00:00Z'),
  });

  assert.equal(pkg.name, 'Reliance Foundation Undergraduate Scholarships');
  assert.equal(pkg.providerTypeLabel, 'Private / CSR');
  assert.equal(pkg.benefitAmountLabel, 'Up to ₹2,00,000');
  assert.equal(pkg.checkedCount, 1);
  assert.equal(pkg.totalDocumentsCount, 2);
  assert.equal(pkg.documents[0].checked, true);
  assert.equal(pkg.documents[1].checked, false);
  assert.equal(pkg.profileSummary.length, 8);
  assert.equal(pkg.profileSummary[0].value, "Bachelor's (UG)");
  assert.equal(pkg.matchSection?.strengthLabel, 'Strong Match');
  assert.equal(pkg.sopSection.hasDraft, true);
  assert.equal(pkg.sopSection.actualWordCount, 145);
  assert.equal(pkg.sopSection.detailsToPersonalise.length, 2);
  assert.equal(pkg.sopSection.notesBullets.length, 3);
});

test('buildScholarshipPackage omits profile when includeProfile is false and ignores mismatched SOP', () => {
  const pkg = buildScholarshipPackage({
    scholarshipId: 13,
    checklist: SAMPLE_CHECKLIST,
    checkedDocumentIds: [],
    profile: SAMPLE_PROFILE,
    includeProfile: false,
    sopResult: { ...SAMPLE_SOP, scholarship_id: 99 },
    sopBullets: ['Note A', '   ', 'Note B'],
    sopLanguage: 'hi',
  });

  assert.equal(pkg.profileSummary.length, 0);
  assert.equal(pkg.matchSection, null);
  assert.equal(pkg.sopSection.hasDraft, false);
  assert.equal(pkg.sopSection.languageLabel, 'Hindi (हिन्दी)');
  assert.deepEqual(pkg.sopSection.notesBullets, ['Note A', 'Note B']);
});

test('sanitizePdfFilename creates clean filesystem-safe PDF names', () => {
  assert.equal(
    sanitizePdfFilename('Post-Matric Scholarship (SC/ST) — Maharashtra!'),
    'ScholarSaathi-post-matric-scholarship-sc-st-maharashtra-Package.pdf'
  );
  assert.equal(sanitizePdfFilename('   '), 'ScholarSaathi-Scholarship-Package.pdf');
});

test('wrapTextByWidth wraps paragraphs, preserves blank lines, and breaks long URLs', () => {
  const monoMeasure = (s: string) => s.length * 10;
  const lines = wrapTextByWidth(
    'Hello world from India\n\nhttps://example.com/very/long/scholarship/url/path',
    120,
    monoMeasure
  );

  assert.equal(lines[0], 'Hello world');
  assert.equal(lines[1], 'from India');
  assert.equal(lines[2], '');
  assert.ok(lines.length >= 6);
  assert.ok(lines.every((line) => monoMeasure(line) <= 120));
});

test('wrapTextByWidth handles Devanagari Hindi text cleanly', () => {
  const monoMeasure = (s: string) => Array.from(s).length * 10;
  const lines = wrapTextByWidth(
    'मैं एक प्रथम वर्ष का छात्र हूँ और मुझे यह छात्रवृत्ति चाहिए।',
    150,
    monoMeasure
  );
  assert.ok(lines.length >= 2);
  assert.ok(lines.every((line) => Array.from(line).length <= 15));
});
