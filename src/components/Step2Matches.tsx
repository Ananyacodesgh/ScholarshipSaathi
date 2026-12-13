import { useEffect, useState } from 'react';
import { ExternalLink, GraduationCap } from 'lucide-react';
import {
  DISCLAIMER_TEXT,
  formatInr,
  type MatchCandidate,
  type MatchResponse,
} from '../types/scholarship';

interface Step2MatchesProps {
  loading: boolean;
  matchResult: MatchResponse | null;
  activeFilter: FilterKey;
  onChangeFilter: (f: FilterKey) => void;
  onEditProfile: () => void;
  onSelectChecklist: (scholarshipId: number) => void;
  onSelectSop: (scholarshipId: number) => void;
}

export type FilterKey = 'all' | 'govt' | 'private' | 'merit' | 'need';

const LOADING_MESSAGES = [
  'Checking central and state rules...',
  'Comparing income and marks limits...',
  'Sorting your best matches...',
];

export function Step2Matches({
  loading,
  matchResult,
  activeFilter: filter,
  onChangeFilter: setFilter,
  onEditProfile,
  onSelectChecklist,
  onSelectSop,
}: Step2MatchesProps) {
  const [loadingIdx, setLoadingIdx] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => {
      setLoadingIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [loading]);

  if (loading) {
    return (
      <div className="loading-stage" role="status" aria-live="polite">
        <div className="bouncing-cap-loader" aria-hidden="true">
          <GraduationCap size={36} />
        </div>
        <h2 className="panel-title">Checking scholarships for you...</h2>
        <p className="panel-subtitle">{LOADING_MESSAGES[loadingIdx]}</p>
      </div>
    );
  }

  if (!matchResult) {
    return (
      <div className="sub-surface" style={{ textAlign: 'center', padding: '36px 20px' }}>
        <h2 className="panel-title">Start with your details</h2>
        <p className="panel-subtitle" style={{ marginBottom: 20 }}>
          Fill out Step 1 to see which Indian scholarships fit your marks, state, and family income.
        </p>
        <button type="button" className="glass-btn glass-btn--primary" onClick={onEditProfile}>
          Go to Step 1
        </button>
      </div>
    );
  }

  const filteredMatches = matchResult.matches.filter((m) => {
    if (filter === 'govt') return m.provider_type === 'central' || m.provider_type === 'state';
    if (filter === 'private') return m.provider_type === 'private' || m.provider_type === 'institution';
    if (filter === 'merit') return m.is_merit;
    if (filter === 'need') return m.is_need_based;
    return true;
  });

  return (
    <div>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Step 2: Scholarships You Qualify For</h2>
          <p className="panel-subtitle">
            {matchResult.matches.length > 0
              ? `${matchResult.matches.length} scholarship${matchResult.matches.length > 1 ? 's' : ''} matched your details.`
              : 'No exact matches found—see the closest options below.'}
          </p>
        </div>
        <button
          type="button"
          className="glass-btn glass-btn--secondary glass-btn--sm"
          onClick={onEditProfile}
        >
          Edit Details
        </button>
      </div>

      {matchResult.ai_notice && (
        <div className="notice-banner" role="status">
          {matchResult.ai_notice}
        </div>
      )}

      {matchResult.matches.length === 0 ? (
        <div className="sub-surface">
          <h3 className="match-card-title">No exact matches found</h3>
          <p className="panel-subtitle" style={{ marginBottom: 16 }}>
            Try selecting your Category (if applicable), checking your income amount, or looking at what blocked these schemes:
          </p>
          {matchResult.near_misses.length === 0 ? (
            <p className="field-help">
              Change your study level, subject, or income in Step 1 to see more options.
            </p>
          ) : (
            <div className="matches-grid">
              {matchResult.near_misses.map((nm) => (
                <div key={nm.id} className="match-card">
                  <div className="match-card-top">
                    <div>
                      <h4 className="match-card-title">{nm.name}</h4>
                      <div className="match-card-meta">{nm.provider}</div>
                    </div>
                    <div className="benefit-badge tabular-nums">
                      {formatInr(nm.benefit_amount_inr)}
                    </div>
                  </div>
                  <div>
                    <div className="match-list-heading">Why it did not match</div>
                    <ul className="clean-list">
                      {nm.blocking_rules.map((rule, idx) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="savings-banner">
            <div>
              <div className="field-label">Total possible support</div>
              <div>
                Up to{' '}
                <span className="savings-amount tabular-nums">
                  {formatInr(matchResult.total_potential_inr)}
                </span>{' '}
                per year across matched scholarships
              </div>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Sorted by best fit
            </div>
          </div>

          <div className="matches-toolbar">
            <div className="chip-group" role="group" aria-label="Filter matched scholarships">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'govt', label: 'Government' },
                  { key: 'private', label: 'Private' },
                  { key: 'merit', label: 'Marks-based' },
                  { key: 'need', label: 'Income-based' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`chip-btn ${filter === f.key ? 'is-selected' : ''}`}
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="field-help tabular-nums">
              Showing {filteredMatches.length} of {matchResult.matches.length}
            </span>
          </div>

          {filteredMatches.length === 0 ? (
            <div className="sub-surface" style={{ textAlign: 'center' }}>
              <p>No scholarships in this filter. Switch back to &ldquo;All&rdquo; to see your matches.</p>
              <button
                type="button"
                className="glass-btn glass-btn--secondary glass-btn--sm"
                onClick={() => setFilter('all')}
              >
                Show All Matches
              </button>
            </div>
          ) : (
            <div className="matches-grid">
              {filteredMatches.map((m: MatchCandidate) => {
                const strengthInfo =
                  m.match_strength === 'high'
                    ? { cls: 'strength-chip--high', label: 'Strong Match' }
                    : m.match_strength === 'low'
                      ? { cls: 'strength-chip--low', label: 'Check Rules' }
                      : { cls: 'strength-chip--medium', label: 'Good Match' };

                return (
                  <article key={m.id} className="match-card">
                    <div className="match-card-top">
                      <div>
                        <h3 className="match-card-title">{m.name}</h3>
                        <div className="match-card-meta">
                          <span>{m.provider}</span>
                          <span aria-hidden="true"> · </span>
                          <span style={{ textTransform: 'capitalize' }}>{m.provider_type}</span>
                        </div>
                      </div>
                      <div className="benefit-badge tabular-nums">
                        Up to {formatInr(m.benefit_amount_inr)}
                      </div>
                    </div>

                    <div className="match-status-row">
                      <span className={`strength-chip ${strengthInfo.cls}`}>
                        {strengthInfo.label}
                      </span>
                      <span className="field-help tabular-nums">
                        {m.deadline ? `Deadline: ${m.deadline}` : 'Check portal for dates'}
                      </span>
                      {m.requires_sop && (
                        <span className="field-help">· Essay required</span>
                      )}
                    </div>

                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {m.benefit_description}
                    </p>

                    <div className="match-lists">
                      <div>
                        <div className="match-list-heading">Why you qualify</div>
                        <ul className="clean-list">
                          {m.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="match-list-heading">Check before applying</div>
                        <ul className="clean-list">
                          {m.conditions_to_verify.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="match-card-actions">
                      <button
                        type="button"
                        className="glass-btn glass-btn--primary glass-btn--sm"
                        onClick={() => onSelectChecklist(m.id)}
                      >
                        Documents List
                      </button>
                      <button
                        type="button"
                        className="glass-btn glass-btn--secondary glass-btn--sm"
                        onClick={() => onSelectSop(m.id)}
                      >
                        {m.requires_sop ? 'Write Required Essay' : 'Essay Helper'}
                      </button>
                      <a
                        href={m.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-btn glass-btn--secondary glass-btn--sm"
                      >
                        Official Website <ExternalLink size={14} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="portal-disclaimer" role="note">
        <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Note:</span>
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    </div>
  );
}
