import React, { useState } from 'react';
import { Coffee } from 'lucide-react';
import { DISCLAIMER_TEXT } from '../types/scholarship';

interface FooterProps {
  onNavigateStep: (step: number) => void;
  onSelectCategory: (filter: 'all' | 'govt' | 'private' | 'merit' | 'need') => void;
  onOpenVerifyModal: () => void;
  onOpenSupportModal: () => void;
}

export function Footer({
  onNavigateStep,
  onSelectCategory,
  onOpenVerifyModal,
  onOpenSupportModal,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setStatus('error');
      setStatusMsg('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setStatusMsg('');
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Could not subscribe right now.');
      setStatus('done');
      setStatusMsg('Subscribed for monthly deadline alerts.');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setStatusMsg((err as Error).message || 'Could not subscribe right now.');
    }
  };

  return (
    <footer className="editorial-footer">
      <div className="editorial-footer-inner">
        <div className="footer-grid">
          <div>
            <div className="brand-wordmark" style={{ marginBottom: 10 }}>
              ScholarSaathi
            </div>
            <p
              style={{
                margin: '0 0 16px',
                fontSize: '0.875rem',
                color: 'var(--text-secondary)',
                maxWidth: '34ch',
              }}
            >
              Indian scholarship eligibility checks, document checklists, and simple essay help for students.
            </p>
            <button
              type="button"
              className="glass-btn glass-btn--secondary glass-btn--sm"
              onClick={onOpenSupportModal}
            >
              <Coffee size={15} />
              Share this tool
            </button>
          </div>

          <div>
            <h3 className="footer-col-title">Quick links</h3>
            <ul className="footer-link-list">
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onNavigateStep(3)}
                >
                  All scholarships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={onOpenVerifyModal}
                >
                  How we check
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onNavigateStep(1)}
                >
                  Eligibility checker
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onNavigateStep(4)}
                >
                  Essay helper
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">Categories</h3>
            <ul className="footer-link-list">
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onSelectCategory('govt')}
                >
                  Government
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onSelectCategory('private')}
                >
                  Private &amp; CSR
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onSelectCategory('merit')}
                >
                  Marks-based
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onSelectCategory('need')}
                >
                  Income-based
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">Deadline alerts</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Get a short monthly email with upcoming scholarship deadlines.
            </p>
            <form onSubmit={handleSubscribe}>
              <label htmlFor="perkAlertEmail" className="field-help" style={{ display: 'block' }}>
                Email address for monthly deadline alerts
              </label>
              <div className="footer-subscribe-row">
                <input
                  id="perkAlertEmail"
                  type="email"
                  className="footer-email-input"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  type="submit"
                  className="glass-btn glass-btn--primary glass-btn--sm"
                  disabled={status === 'submitting'}
                >
                  {status === 'submitting' ? 'Saving...' : 'Subscribe'}
                </button>
              </div>
              {statusMsg && (
                <p
                  role="status"
                  style={{
                    margin: '8px 0 0',
                    fontSize: '0.8rem',
                    color: status === 'error' ? 'var(--danger)' : 'var(--success)',
                  }}
                >
                  {statusMsg}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span>© 2026 ScholarSaathi · {DISCLAIMER_TEXT}</span>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button type="button" className="footer-link-btn" onClick={onOpenVerifyModal}>
              How we check
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="footer-link-btn" onClick={() => onNavigateStep(3)}>
              Browse all 20 scholarships
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
