import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';

interface InfoModalProps {
  mode: 'verify' | 'support' | null;
  onClose: () => void;
}

export function InfoModal({ mode, onClose }: InfoModalProps) {
  const [copied, setCopied] = useState(false);

  if (!mode) return null;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="infoModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <h2 id="infoModalTitle" className="panel-title" style={{ fontSize: '1.3rem', margin: 0 }}>
            {mode === 'verify'
              ? 'How we check scholarships'
              : 'Support ScholarSaathi'}
          </h2>
          <button
            type="button"
            className="icon-glass-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {mode === 'verify' ? (
          <div style={{ display: 'grid', gap: 12, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
            <p style={{ margin: 0 }}>
              <strong>1. Eligibility rules come first:</strong> Every search checks your study level, subject stream, state, category, gender, family income, and marks against each scholarship&apos;s published rules.
            </p>
            <p style={{ margin: 0 }}>
              <strong>2. Clear reasons, no made-up schemes:</strong> We only show scholarships stored in our verified list and explain why each one fits and what you should double-check.
            </p>
            <p style={{ margin: 0 }}>
              <strong>3. Check the official website:</strong> Income limits, marks cutoffs, and closing dates can change every academic year. Always confirm on the official portal before applying.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
            <p style={{ margin: 0 }}>
              ScholarSaathi is free for all students across India, with no account or personal details needed.
            </p>
            <p style={{ margin: 0 }}>
              If this helped you find a scholarship or prepare your documents, please share the link with classmates or college groups.
            </p>
            <div>
              <button
                type="button"
                className="glass-btn glass-btn--primary glass-btn--sm"
                onClick={handleCopyShare}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Link Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
