import { useState } from 'react';
import { Check, Copy, ExternalLink, FileDown, GraduationCap } from 'lucide-react';
import {
  DISCLAIMER_TEXT,
  formatInr,
  type ChecklistResponse,
  type ScholarshipSummary,
} from '../types/scholarship';

interface Step3ChecklistProps {
  scholarships: ScholarshipSummary[];
  selectedId: number;
  checklistData: ChecklistResponse | null;
  checkedIds: number[];
  loading: boolean;
  errorMsg: string | null;
  exportingPdf: boolean;
  pdfExported: boolean;
  pdfError: string | null;
  hasSopDraft: boolean;
  onToggleDoc: (docId: number) => void;
  onChangeScholarship: (id: number) => void;
  onBackToMatches: () => void;
  onOpenSopHelper: (id: number) => void;
  onExportPdf: () => void;
}

export function Step3Checklist({
  scholarships,
  selectedId,
  checklistData,
  checkedIds,
  loading,
  errorMsg,
  exportingPdf,
  pdfExported,
  pdfError,
  hasSopDraft,
  onToggleDoc,
  onChangeScholarship,
  onBackToMatches,
  onOpenSopHelper,
  onExportPdf,
}: Step3ChecklistProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!checklistData) return;
    const lines = [
      `${checklistData.name} (${checklistData.provider})`,
      `Portal: ${checklistData.official_url}`,
      '',
      'DOCUMENTS:',
      ...checklistData.documents.map(
        (d) =>
          `- [${checkedIds.includes(d.id) ? 'x' : ' '}] ${d.document_name} (From: ${d.where_to_get})${d.notes ? ` — ${d.notes}` : ''}`
      ),
      '',
      'STEPS:',
      ...checklistData.application_steps.map((s, i) => `${i + 1}. ${s}`),
      '',
      'AVOID REJECTION:',
      ...checklistData.rejection_tips.map((t) => `! ${t}`),
      '',
      DISCLAIMER_TEXT,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Step 3: Document Checklist</h2>
          <p className="panel-subtitle">
            {checklistData
              ? `${checklistData.provider} · Up to ${formatInr(checklistData.benefit_amount_inr)}`
              : 'Pick any scholarship below to see required papers, steps, and mistakes to avoid.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="glass-btn glass-btn--secondary glass-btn--sm"
            onClick={onBackToMatches}
          >
            Back to Matches
          </button>
          <button
            type="button"
            className={`glass-btn glass-btn--secondary glass-btn--sm ${copied ? 'copy-success-bounce' : ''}`}
            onClick={handleCopy}
            disabled={!checklistData}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied!' : 'Copy List'}
          </button>
          <button
            type="button"
            className={`glass-btn glass-btn--secondary glass-btn--sm ${pdfExported ? 'copy-success-bounce' : ''}`}
            onClick={onExportPdf}
            disabled={!checklistData || loading || exportingPdf}
            title={
              hasSopDraft
                ? 'Export checklist, steps, tips, and your SOP draft as a PDF'
                : 'Export complete scholarship checklist package as a PDF'
            }
          >
            {pdfExported ? <Check size={16} /> : <FileDown size={16} />}
            {exportingPdf ? 'Exporting...' : pdfExported ? 'PDF Saved!' : 'Export PDF'}
          </button>
          <button
            type="button"
            className="glass-btn glass-btn--primary glass-btn--sm"
            onClick={() => onOpenSopHelper(selectedId)}
          >
            {checklistData?.requires_sop ? 'Write Required Essay' : 'Open Essay Helper'}
          </button>
        </div>
      </div>

      {scholarships.length > 0 && (
        <div className="floating-field" style={{ marginBottom: 20 }}>
          <label className="floating-label" htmlFor="checklistSchemeSelect">
            Choose a Scholarship
          </label>
          <select
            id="checklistSchemeSelect"
            className="glass-select"
            value={selectedId}
            onChange={(e) => {
              onChangeScholarship(Number(e.target.value));
            }}
          >
            {scholarships.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatInr(s.benefit_amount_inr)})
              </option>
            ))}
          </select>
        </div>
      )}

      {pdfError && (
        <div className="error-banner" role="alert">
          {pdfError}
        </div>
      )}

      {loading && (
        <div className="loading-stage" role="status">
          <div className="bouncing-cap-loader" aria-hidden="true">
            <GraduationCap size={34} />
          </div>
          <p className="panel-subtitle">Loading documents and application steps...</p>
        </div>
      )}

      {!loading && errorMsg && (
        <div className="error-banner" role="alert">
          {errorMsg}
        </div>
      )}

      {!loading && checklistData && (
        <div className="checklist-layout">
          <div className="sub-surface">
            <h3 className="match-card-title">Papers to Keep Ready</h3>
            <p className="field-help" style={{ marginBottom: 12 }}>
              Tick items off as you collect them.
            </p>

            {checklistData.documents.map((doc) => (
              <label key={doc.id} className="doc-item" htmlFor={`doc-${doc.id}`}>
                <input
                  id={`doc-${doc.id}`}
                  type="checkbox"
                  className="doc-check"
                  checked={checkedIds.includes(doc.id)}
                  onChange={() => onToggleDoc(doc.id)}
                />
                <div>
                  <div style={{ fontWeight: 600 }}>{doc.document_name}</div>
                  <div className="field-help">Where to get: {doc.where_to_get}</div>
                  {doc.notes && <div className="field-help">{doc.notes}</div>}
                </div>
              </label>
            ))}

            {checklistData.application_steps.length > 0 && (
              <>
                <h3 className="match-card-title" style={{ marginTop: 20 }}>
                  How to Apply
                </h3>
                <ol className="clean-list" style={{ marginTop: 8 }}>
                  {checklistData.application_steps.map((stepText, idx) => (
                    <li key={idx}>{stepText}</li>
                  ))}
                </ol>
              </>
            )}
          </div>

          <div className="sub-surface">
            <h3 className="match-card-title">Common Mistakes That Cause Rejection</h3>
            <p className="field-help" style={{ marginBottom: 12 }}>
              Check these carefully before submitting your form:
            </p>

            {checklistData.rejection_tips.map((tip, idx) => (
              <div key={idx} className="tip-box">
                {tip}
              </div>
            ))}

            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a
                href={checklistData.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn glass-btn--secondary"
              >
                Open Official Website <ExternalLink size={15} />
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="portal-disclaimer" role="note">
        <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Note:</span>
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    </div>
  );
}
