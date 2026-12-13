import {
  DISCLAIMER_TEXT,
  formatInr,
  type ChecklistResponse,
  type EducationLevel,
  type MatchCandidate,
  type ScholarshipSummary,
  type SOPResponse,
  type StudentProfile,
} from '../types/scholarship';

export interface ScholarshipPackageInput {
  scholarshipId: number;
  summary?: ScholarshipSummary | null;
  checklist: ChecklistResponse | null;
  checkedDocumentIds: number[];
  profile?: StudentProfile | null;
  includeProfile?: boolean;
  matchCandidate?: MatchCandidate | null;
  sopResult?: SOPResponse | null;
  sopBullets?: string[];
  sopWordLimit?: number;
  sopLanguage?: 'en' | 'hi';
  generatedAt?: Date;
}

export interface PackageDocumentItem {
  id: number;
  documentName: string;
  whereToGet: string;
  notes: string;
  checked: boolean;
}

export interface ScholarshipPackageData {
  scholarshipId: number;
  name: string;
  provider: string;
  providerTypeLabel: string;
  benefitAmountLabel: string;
  benefitDescription: string;
  deadlineLabel: string;
  requiresSop: boolean;
  officialUrl: string;
  lastVerifiedAt: string;
  generatedAtLabel: string;
  disclaimer: string;
  profileSummary: Array<{ label: string; value: string }>;
  matchSection: {
    strengthLabel: string;
    reasons: string[];
    conditionsToVerify: string[];
  } | null;
  documents: PackageDocumentItem[];
  checkedCount: number;
  totalDocumentsCount: number;
  applicationSteps: string[];
  rejectionTips: string[];
  sopSection: {
    hasDraft: boolean;
    languageLabel: string;
    wordLimit: number;
    actualWordCount: number;
    draft: string;
    detailsToPersonalise: string[];
    notesBullets: string[];
  };
}

const LEVEL_LABELS: Record<EducationLevel, string> = {
  class_11_12: 'Class 11 / 12',
  diploma: 'Diploma / ITI / Polytechnic',
  ug: "Bachelor's (UG)",
  pg: "Master's (PG)",
  phd: 'PhD / Research',
};

const COURSE_LABELS: Record<string, string> = {
  engineering: 'Engineering & Technology',
  medical: 'Medical & Health',
  science: 'Science',
  arts_commerce: 'Arts & Commerce',
  law: 'Law',
  diploma_iti: 'Diploma / ITI',
  all: 'Any Stream',
};

const GENDER_LABELS: Record<string, string> = {
  female: 'Female',
  male: 'Male',
  other: 'Other',
  prefer_not_to_say: 'Prefer not to say',
};

const PROVIDER_TYPE_LABELS: Record<string, string> = {
  central: 'Central Government',
  state: 'State Government',
  private: 'Private / CSR',
  institution: 'Institution',
};

export function formatProviderType(providerType: string): string {
  return PROVIDER_TYPE_LABELS[providerType] || providerType;
}

export function formatGeneratedDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function sanitizePdfFilename(scholarshipName: string): string {
  const slug = scholarshipName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `ScholarSaathi-${slug || 'Scholarship'}-Package.pdf`;
}

export function buildScholarshipPackage(
  input: ScholarshipPackageInput
): ScholarshipPackageData {
  const {
    scholarshipId,
    summary,
    checklist,
    checkedDocumentIds,
    profile,
    includeProfile = false,
    matchCandidate,
    sopResult,
    sopBullets = [],
    sopWordLimit = 220,
    sopLanguage = 'en',
    generatedAt = new Date(),
  } = input;

  const checkedSet = new Set(checkedDocumentIds);

  const name = checklist?.name || matchCandidate?.name || summary?.name || `Scholarship #${scholarshipId}`;
  const provider = checklist?.provider || matchCandidate?.provider || summary?.provider || 'Scholarship Provider';
  const rawProviderType =
    checklist?.provider_type || matchCandidate?.provider_type || summary?.provider_type || 'scheme';
  const benefitAmount =
    checklist?.benefit_amount_inr ?? matchCandidate?.benefit_amount_inr ?? summary?.benefit_amount_inr ?? 0;
  const benefitDescription =
    checklist?.benefit_description ||
    matchCandidate?.benefit_description ||
    `Financial support up to ${formatInr(benefitAmount)}.`;
  const deadline = checklist?.deadline ?? matchCandidate?.deadline ?? summary?.deadline ?? null;
  const requiresSop =
    checklist?.requires_sop ?? matchCandidate?.requires_sop ?? summary?.requires_sop ?? false;
  const officialUrl =
    checklist?.official_url || matchCandidate?.official_url || summary?.official_url || '';
  const lastVerifiedAt =
    checklist?.last_verified_at || matchCandidate?.last_verified_at || 'Check official portal';

  const documents: PackageDocumentItem[] = (checklist?.documents || []).map((doc) => ({
    id: doc.id,
    documentName: doc.document_name,
    whereToGet: doc.where_to_get,
    notes: doc.notes,
    checked: checkedSet.has(doc.id),
  }));

  const profileSummary: Array<{ label: string; value: string }> =
    includeProfile && profile
      ? [
          { label: 'Study Level', value: LEVEL_LABELS[profile.level] || profile.level },
          { label: 'Stream', value: COURSE_LABELS[profile.course] || profile.course },
          { label: 'State / UT', value: profile.state },
          { label: 'Last Exam Marks', value: `${profile.percentage}%` },
          { label: 'Yearly Family Income', value: formatInr(profile.family_income_inr) },
          { label: 'Gender', value: GENDER_LABELS[profile.gender] || profile.gender },
          {
            label: 'Category',
            value: profile.category.length > 0 ? profile.category.join(', ') : 'General / Open to All',
          },
          { label: 'First-Gen College', value: profile.first_gen ? 'Yes' : 'No' },
        ]
      : [];

  const matchSection = matchCandidate
    ? {
        strengthLabel:
          matchCandidate.match_strength === 'high'
            ? 'Strong Match'
            : matchCandidate.match_strength === 'low'
              ? 'Check Rules'
              : 'Good Match',
        reasons: [...matchCandidate.reasons],
        conditionsToVerify: [...matchCandidate.conditions_to_verify],
      }
    : null;

  const matchingSop =
    sopResult && sopResult.scholarship_id === scholarshipId ? sopResult : null;

  const cleanBullets = sopBullets.map((b) => b.trim()).filter(Boolean);
  const resolvedLang = matchingSop ? matchingSop.language : sopLanguage;

  return {
    scholarshipId,
    name,
    provider,
    providerTypeLabel: formatProviderType(rawProviderType),
    benefitAmountLabel: `Up to ${formatInr(benefitAmount)}`,
    benefitDescription,
    deadlineLabel: deadline ? deadline : 'Check official portal for dates',
    requiresSop,
    officialUrl,
    lastVerifiedAt,
    generatedAtLabel: formatGeneratedDate(generatedAt),
    disclaimer: checklist?.disclaimer || matchingSop?.disclaimer || DISCLAIMER_TEXT,
    profileSummary,
    matchSection,
    documents,
    checkedCount: documents.filter((d) => d.checked).length,
    totalDocumentsCount: documents.length,
    applicationSteps: [...(checklist?.application_steps || [])],
    rejectionTips: [...(checklist?.rejection_tips || [])],
    sopSection: {
      hasDraft: Boolean(matchingSop),
      languageLabel: resolvedLang === 'hi' ? 'Hindi (हिन्दी)' : 'English',
      wordLimit: matchingSop ? matchingSop.word_limit : sopWordLimit,
      actualWordCount: matchingSop ? matchingSop.actual_word_count : 0,
      draft: matchingSop ? matchingSop.draft : '',
      detailsToPersonalise: matchingSop ? [...matchingSop.details_to_personalise] : [],
      notesBullets: cleanBullets,
    },
  };
}

/**
 * Deterministic word/character wrapper for Canvas & text layout.
 * Splits paragraphs on newlines and wraps long words or URLs cleanly.
 */
export function wrapTextByWidth(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number
): string[] {
  const normalized = text.replace(/\r\n/g, '\n');
  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureWidth(candidate) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        // If a single word/URL exceeds maxWidth, break by character
        if (measureWidth(word) > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            const nextChunk = chunk + ch;
            if (measureWidth(nextChunk) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk = nextChunk;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}
