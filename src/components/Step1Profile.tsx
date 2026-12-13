import React from 'react';
import {
  CATEGORIES,
  DISCLAIMER_TEXT,
  type EducationLevel,
  type GenderOption,
  INCOME_PRESETS,
  INDIAN_STATES,
  type StudentProfile,
} from '../types/scholarship';

interface Step1ProfileProps {
  profile: StudentProfile;
  onChange: (next: StudentProfile) => void;
  onSubmit: () => void;
  errorMsg: string | null;
  levelInputRef?: React.RefObject<HTMLSelectElement | null>;
}

const GENDER_OPTIONS: Array<{ value: GenderOption; label: string }> = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export function Step1Profile({
  profile,
  onChange,
  onSubmit,
  errorMsg,
  levelInputRef,
}: Step1ProfileProps) {
  const toggleCategory = (cat: string) => {
    const exists = profile.category.includes(cat);
    const nextCats = exists
      ? profile.category.filter((c) => c !== cat)
      : [...profile.category, cat];
    onChange({ ...profile, category: nextCats });
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Step 1: Tell us about your studies</h2>
          <p className="panel-subtitle">
            Answer 7 quick questions. No name, Aadhaar, phone number, or bank details needed.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="error-banner" role="alert">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="profile-grid">
          <div className="field-group">
            <div className="floating-field">
              <label className="floating-label" htmlFor="levelInput">
                Current Class or Degree
              </label>
              <select
                ref={levelInputRef}
                id="levelInput"
                className="glass-select"
                value={profile.level}
                onChange={(e) =>
                  onChange({ ...profile, level: e.target.value as EducationLevel })
                }
              >
                <option value="class_11_12">Class 11 or Class 12</option>
                <option value="diploma">Diploma / ITI / Polytechnic</option>
                <option value="ug">Bachelor&apos;s Degree (BA, B.Sc, B.Tech, MBBS, LLB)</option>
                <option value="pg">Master&apos;s / Postgraduate (MA, M.Sc, M.Tech, MBA)</option>
                <option value="phd">PhD / Research</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <div className="floating-field">
              <label className="floating-label" htmlFor="courseInput">
                Subject or Stream
              </label>
              <select
                id="courseInput"
                className="glass-select"
                value={profile.course}
                onChange={(e) => onChange({ ...profile, course: e.target.value })}
              >
                <option value="engineering">Engineering &amp; Technology</option>
                <option value="medical">Medical &amp; Health</option>
                <option value="science">Science (B.Sc / M.Sc)</option>
                <option value="arts_commerce">Arts &amp; Commerce</option>
                <option value="law">Law</option>
                <option value="diploma_iti">Diploma / ITI</option>
                <option value="all">Other / Any Stream</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <div className="floating-field">
              <label className="floating-label" htmlFor="stateInput">
                Home State or UT
              </label>
              <select
                id="stateInput"
                className="glass-select"
                value={profile.state}
                onChange={(e) => onChange({ ...profile, state: e.target.value })}
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <div className="floating-field">
              <label className="floating-label" htmlFor="percentageInput">
                Last Exam Marks (%)
              </label>
              <input
                id="percentageInput"
                type="number"
                className="glass-input tabular-nums"
                min={0}
                max={100}
                step={0.5}
                required
                value={profile.percentage}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    onChange({
                      ...profile,
                      percentage: Math.min(100, Math.max(0, val)),
                    });
                  }
                }}
              />
            </div>
          </div>

          <div className="field-group field-group--full">
            <div className="floating-field">
              <label className="floating-label" htmlFor="incomeInput">
                Yearly Family Income (₹)
              </label>
              <input
                id="incomeInput"
                type="number"
                className="glass-input tabular-nums"
                min={0}
                step={10000}
                required
                value={profile.family_income_inr}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val) && val >= 0) {
                    onChange({ ...profile, family_income_inr: Math.round(val) });
                  }
                }}
              />
            </div>
            <div className="chip-group" role="group" aria-label="Quick annual income presets">
              {INCOME_PRESETS.map((preset) => {
                const selected = profile.family_income_inr === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    className={`chip-btn tabular-nums ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() =>
                      onChange({ ...profile, family_income_inr: preset.value })
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Gender</span>
            <div className="chip-group" role="group" aria-label="Gender selection">
              {GENDER_OPTIONS.map((opt) => {
                const selected = profile.gender === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`chip-btn ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => onChange({ ...profile, gender: opt.value })}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Category (Optional)</span>
            <div className="chip-group" role="group" aria-label="Category multi-select">
              {CATEGORIES.map((cat) => {
                const selected = profile.category.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`chip-btn ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <span className="field-help">
              Leave unselected to see scholarships open to all students.
            </span>
          </div>

          <div className="field-group field-group--full">
            <label className="toggle-switch-row" htmlFor="firstGenToggle">
              <div>
                <div className="field-label">First in your family to go to college</div>
                <div className="field-help">
                  Highlights scholarships and essay points meant for first-generation college students.
                </div>
              </div>
              <input
                id="firstGenToggle"
                type="checkbox"
                className="switch-input"
                checked={profile.first_gen}
                onChange={(e) => onChange({ ...profile, first_gen: e.target.checked })}
              />
            </label>
          </div>
        </div>

        <div className="form-footer-bar">
          <span className="field-help">
            Private: we never ask for your name, Aadhaar, phone, or bank details.
          </span>
          <button type="submit" className="glass-btn glass-btn--primary">
            See My Scholarships
          </button>
        </div>
      </form>

      <div className="portal-disclaimer" role="note">
        <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Note:</span>
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    </div>
  );
}
