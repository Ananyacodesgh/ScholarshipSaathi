import React, { useState } from 'react';
import { Check, Copy, FileDown } from 'lucide-react';
import {
  DISCLAIMER_TEXT,
  formatInr,
  type ScholarshipSummary,
  type SOPResponse,
} from '../types/scholarship';

interface Step4SopHelperProps {
  scholarships: ScholarshipSummary[];
  selectedId: number;
  bullets: string[];
  wordLimit: number;
  language: 'en' | 'hi';
  loading: boolean;
  errorMsg: string | null;
  sopResult: SOPResponse | null;
  exportingPdf: boolean;
  pdfExported: boolean;
  pdfError: string | null;
  onChangeScholarship: (id: number) => void;
  onChangeBullets: (bullets: string[]) => void;
  onChangeWordLimit: (limit: number) => void;
  onChangeLanguage: (lang: 'en' | 'hi') => void;
  onDraftSop: () => void;
  onBackToChecklist: () => void;
  onExportPdf: () => void;
}

const BULLET_PLACEHOLDERS = [
  'e.g., I am a 1st-year B.Tech student interested in renewable microgrids for rural towns.',
  'e.g., My father runs a small tailoring shop; this fee support reduces our family loan burden.',
  'e.g., I helped tutor Class 10 students in my neighbourhood in Mathematics after school.',
  'Optional 4th point: e.g., After graduating, I plan to work on affordable clean-energy systems.',
];

export function Step4SopHelper({
  scholarships,
  selectedId,
  bullets,
  wordLimit,
  language,
  loading,
  errorMsg,
  sopResult,
  exportingPdf,
  pdfExported,
  pdfError,
  onChangeScholarship,
  onChangeBullets,
  onChangeWordLimit,
  onChangeLanguage,
  onDraftSop,
  onBackToChecklist,
  onExportPdf,
}: Step4SopHelperProps) {
  const [copied, setCopied] = useState(false);

  const selectedScheme = scholarships.find((s) => s.id === selectedId);
  const actualWords = sopResult ? sopResult.actual_word_count : 0;
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, actualWords / Math.max(1, wordLimit));
  const dashOffset = circumference * (1 - ratio);

  const handleBulletInput = (idx: number, val: string) => {
    const next = [...bullets];
    next[idx] = val;
    onChangeBullets(next);
  };

  const handleCopyDraft = async () => {
    if (!sopResult) return;
    try {
      await navigator.clipboard.writeText(sopResult.draft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onDraftSop();
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Step 4: Essay &amp; Statement of Purpose Helper</h2>
          <p className="panel-subtitle">
            Writing a draft for:{' '}
            <strong>{selectedScheme?.name || 'Selected Scholarship'}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="glass-btn glass-btn--secondary glass-btn--sm"
            onClick={onBackToChecklist}
          >
            View Checklist
          </button>
          <button
            type="button"
            className={`glass-btn glass-btn--secondary glass-btn--sm ${pdfExported ? 'copy-success-bounce' : ''}`}
            onClick={onExportPdf}
            disabled={exportingPdf || !selectedId}
            title="Export complete scholarship summary, checklist, steps, and SOP as PDF"
          >
            {pdfExported ? <Check size={16} /> : <FileDown size={16} />}
            {exportingPdf ? 'Exporting...' : pdfExported ? 'PDF Saved!' : 'Export PDF'}
          </button>
        </div>
      </div>

      {scholarships.length > 0 && (
        <div className="floating-field" style={{ marginBottom: 20 }}>
          <label className="floating-label" htmlFor="sopSchemeSelect">
            Scholarship You Are Applying To
          </label>
          <select
            id="sopSchemeSelect"
            className="glass-select"
            value={selectedId}
            onChange={(e) => onChangeScholarship(Number(e.target.value))}
          >
            {scholarships.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {formatInr(s.benefit_amount_inr)}
                {s.requires_sop ? ' (Essay Required)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {(errorMsg || pdfError) && (
        <div className="error-banner" role="alert">
          {errorMsg || pdfError}
        </div>
      )}

      <div className="sop-layout">
        <form className="sub-surface" onSubmit={handleSubmit}>
          <h3 className="match-card-title">Write 3–4 Short Points About Yourself</h3>
          <p className="field-help" style={{ marginBottom: 14 }}>
            We only use what you write below—nothing is made up.
          </p>

          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="floating-field" style={{ marginBottom: 12 }}>
              <label className="floating-label" htmlFor={`sopBullet${idx}`}>
                {idx < 3 ? `Point ${idx + 1} (Required)` : 'Point 4 (Optional)'}
              </label>
              <textarea
                id={`sopBullet${idx}`}
                className="glass-textarea"
                placeholder={BULLET_PLACEHOLDERS[idx]}
                required={idx < 3}
                value={bullets[idx] || ''}
                onChange={(e) => handleBulletInput(idx, e.target.value)}
              />
            </div>
          ))}

          <div style={{ margin: '14px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="field-label" htmlFor="wordLimitSlider">
                Length
              </label>
              <span className="tabular-nums field-label">{wordLimit} words</span>
            </div>
            <input
              id="wordLimitSlider"
              type="range"
              min={150}
              max={300}
              step={10}
              value={wordLimit}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
              onChange={(e) => onChangeWordLimit(Number(e.target.value))}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginTop: 14,
            }}
          >
            <div className="chip-group" role="group" aria-label="Essay Language">
              <button
                type="button"
                className={`chip-btn ${language === 'en' ? 'is-selected' : ''}`}
                aria-pressed={language === 'en'}
                onClick={() => onChangeLanguage('en')}
              >
                English
              </button>
              <button
                type="button"
                className={`chip-btn ${language === 'hi' ? 'is-selected' : ''}`}
                aria-pressed={language === 'hi'}
                onClick={() => onChangeLanguage('hi')}
              >
                हिन्दी (Hindi)
              </button>
            </div>

            <button
              type="submit"
              className="glass-btn glass-btn--primary"
              disabled={loading}
            >
              {loading ? 'Writing...' : sopResult ? 'Write Again' : 'Write Draft'}
            </button>
          </div>
        </form>

        <div className="sub-surface">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <h3 className="match-card-title">Your Essay Draft</h3>
            <div className="word-ring-wrap">
              <svg className="word-ring-svg" viewBox="0 0 36 36" aria-hidden="true">
                <circle className="word-ring-bg" cx="18" cy="18" r={radius} />
                <circle
                  className="word-ring-fill"
                  cx="18"
                  cy="18"
                  r={radius}
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="tabular-nums field-help">
                {actualWords}/{wordLimit}w
              </span>
            </div>
          </div>

          <div className="sop-output-box">
            {loading
              ? 'Writing a clear draft from your notes...'
              : sopResult
                ? sopResult.draft
                : 'Add 3–4 short points on the left and click "Write Draft".'}
          </div>

          {sopResult && (
            <>
              <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`glass-btn glass-btn--secondary glass-btn--sm ${copied ? 'copy-success-bounce' : ''}`}
                  onClick={handleCopyDraft}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Copied!' : 'Copy Essay'}
                </button>
                <button
                  type="button"
                  className={`glass-btn glass-btn--secondary glass-btn--sm ${pdfExported ? 'copy-success-bounce' : ''}`}
                  onClick={onExportPdf}
                  disabled={exportingPdf}
                >
                  {pdfExported ? <Check size={15} /> : <FileDown size={15} />}
                  {exportingPdf ? 'Exporting...' : pdfExported ? 'PDF Saved!' : 'Download Package PDF'}
                </button>
              </div>

              <h4
                className="match-card-title"
                style={{ marginTop: 18, fontSize: '0.95rem' }}
              >
                Details to fill in yourself before submitting
              </h4>
              <ul className="clean-list" style={{ marginTop: 6 }}>
                {sopResult.details_to_personalise.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="portal-disclaimer" role="note">
        <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Note:</span>
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    </div>
  );
}
