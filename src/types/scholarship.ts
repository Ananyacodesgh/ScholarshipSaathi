export type EducationLevel = 'class_11_12' | 'diploma' | 'ug' | 'pg' | 'phd';
export type GenderOption = 'female' | 'male' | 'other' | 'prefer_not_to_say';
export type ProviderType = 'central' | 'state' | 'private' | 'institution';
export type MatchStrength = 'high' | 'medium' | 'low';

export interface StudentProfile {
  level: EducationLevel;
  course: string;
  state: string;
  category: string[];
  gender: GenderOption;
  family_income_inr: number;
  percentage: number;
  first_gen: boolean;
}

export interface ScholarshipSummary {
  id: number;
  name: string;
  provider: string;
  provider_type: ProviderType;
  benefit_amount_inr: number;
  requires_sop: boolean;
  deadline: string | null;
  official_url: string;
}

export interface MatchCandidate {
  id: number;
  name: string;
  provider: string;
  provider_type: ProviderType;
  benefit_amount_inr: number;
  benefit_description: string;
  match_strength: MatchStrength;
  reasons: string[];
  conditions_to_verify: string[];
  requires_sop: boolean;
  is_merit: boolean;
  is_need_based: boolean;
  deadline: string | null;
  official_url: string;
  last_verified_at: string;
}

export interface NearMiss {
  id: number;
  name: string;
  provider: string;
  provider_type: ProviderType;
  benefit_amount_inr: number;
  official_url: string;
  blocking_rules: string[];
}

export interface MatchResponse {
  total_potential_inr: number;
  ai_ranked: boolean;
  ai_notice: string | null;
  disclaimer: string;
  matches: MatchCandidate[];
  near_misses: NearMiss[];
}

export interface ChecklistDocument {
  id: number;
  document_name: string;
  where_to_get: string;
  notes: string;
}

export interface ChecklistResponse {
  scholarship_id: number;
  name: string;
  provider: string;
  provider_type: string;
  benefit_amount_inr: number;
  benefit_description: string;
  requires_sop: boolean;
  deadline: string | null;
  official_url: string;
  last_verified_at: string;
  disclaimer: string;
  documents: ChecklistDocument[];
  application_steps: string[];
  rejection_tips: string[];
}

export interface SOPResponse {
  scholarship_id: number;
  scholarship_name: string;
  language: 'en' | 'hi';
  word_limit: number;
  actual_word_count: number;
  draft: string;
  details_to_personalise: string[];
  disclaimer: string;
}

export const DISCLAIMER_TEXT =
  'Confirm eligibility, deadlines and amounts on the official portal before applying.';

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman & Nicobar Islands',
  'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu',
  'Lakshadweep',
];

export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority'];

export const INCOME_PRESETS = [
  { label: 'Up to ₹1 Lakh', value: 100000 },
  { label: '₹2.5 Lakh', value: 250000 },
  { label: '₹4.5 Lakh', value: 450000 },
  { label: '₹6 Lakh', value: 600000 },
  { label: '₹8 Lakh', value: 800000 },
  { label: '₹12 Lakh+', value: 1200000 },
];

export function formatInr(amount: number): string {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}
