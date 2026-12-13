import { useCallback, useEffect, useRef, useState } from 'react';
import { CuteCursorAndScroll } from './components/CuteCursorAndScroll';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSceneCanvas } from './components/HeroSceneCanvas';
import { InfoModal } from './components/InfoModal';
import { ScholarshipMarquee } from './components/ScholarshipMarquee';
import { Step1Profile } from './components/Step1Profile';
import { Step2Matches, type FilterKey } from './components/Step2Matches';
import { Step3Checklist } from './components/Step3Checklist';
import { Step4SopHelper } from './components/Step4SopHelper';
import {
  DISCLAIMER_TEXT,
  type ChecklistResponse,
  type MatchResponse,
  type ScholarshipSummary,
  type SOPResponse,
  type StudentProfile,
} from './types/scholarship';
import { buildScholarshipPackage } from './utils/scholarshipPackage';
import { exportScholarshipPackagePdf } from './utils/pdfExport';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('scholarsaathi_theme_v2');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [step, setStep] = useState<number>(1);
  const [modalMode, setModalMode] = useState<'verify' | 'support' | null>(null);

  const [profile, setProfile] = useState<StudentProfile>({
    level: 'ug',
    course: 'engineering',
    state: 'Maharashtra',
    category: [],
    gender: 'female',
    family_income_inr: 250000,
    percentage: 78,
    first_gen: false,
  });

  const [scholarships, setScholarships] = useState<ScholarshipSummary[]>([]);
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<number>(13);

  const [matchResult, setMatchResult] = useState<MatchResponse | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [checklistData, setChecklistData] = useState<ChecklistResponse | null>(null);
  const [checkedDocsByScholarship, setCheckedDocsByScholarship] = useState<Record<number, number[]>>({});
  const [loadingChecklist, setLoadingChecklist] = useState(false);
  const [checklistError, setChecklistError] = useState<string | null>(null);

  const [sopBullets, setSopBullets] = useState<string[]>(['', '', '', '']);
  const [sopWordLimit, setSopWordLimit] = useState<number>(220);
  const [sopLanguage, setSopLanguage] = useState<'en' | 'hi'>('en');
  const [sopByScholarship, setSopByScholarship] = useState<Record<number, SOPResponse>>({});
  const [loadingSop, setLoadingSop] = useState(false);
  const [sopError, setSopError] = useState<string | null>(null);

  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfExported, setPdfExported] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const stepperWrapRef = useRef<HTMLDivElement>(null);
  const stepperDotRef = useRef<HTMLDivElement>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const levelInputRef = useRef<HTMLSelectElement>(null);

  const currentCheckedIds = checkedDocsByScholarship[selectedScholarshipId] || [];
  const currentSopResult = sopByScholarship[selectedScholarshipId] || null;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('scholarsaathi_theme_v2', theme);
  }, [theme]);

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalUrl;
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/scholarships')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load catalog'))))
      .then((data: { scholarships?: ScholarshipSummary[] }) => {
        if (!active || !Array.isArray(data.scholarships) || data.scholarships.length === 0) return;
        setScholarships(data.scholarships);
        setSelectedScholarshipId((prev) =>
          data.scholarships!.some((s) => s.id === prev) ? prev : data.scholarships![0].id
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadChecklist = useCallback(async (id: number): Promise<ChecklistResponse | null> => {
    setLoadingChecklist(true);
    setChecklistError(null);
    try {
      const res = await fetch(`/api/scholarships/${id}/checklist`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Could not load checklist.');
      const typed = data as ChecklistResponse;
      setChecklistData(typed);
      return typed;
    } catch (err) {
      setChecklistError((err as Error).message || 'Failed to load checklist.');
      return null;
    } finally {
      setLoadingChecklist(false);
    }
  }, []);

  useEffect(() => {
    if ((step === 3 || step === 4) && (!checklistData || checklistData.scholarship_id !== selectedScholarshipId)) {
      loadChecklist(selectedScholarshipId);
    }
  }, [step, selectedScholarshipId, checklistData, loadChecklist]);

  const positionStepperDot = useCallback(() => {
    const wrap = stepperWrapRef.current;
    const dot = stepperDotRef.current;
    if (!wrap || !dot) return;
    const activeTab = wrap.querySelector<HTMLButtonElement>(`.step-tab[data-step="${step}"]`);
    if (!activeTab) return;
    const wrapRect = wrap.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    const offsetX = tabRect.left - wrapRect.left + tabRect.width / 2 - 17;
    dot.style.transform = `translate3d(${Math.max(8, offsetX)}px, 0, 0)`;
  }, [step]);

  useEffect(() => {
    positionStepperDot();
    window.addEventListener('resize', positionStepperDot);
    return () => window.removeEventListener('resize', positionStepperDot);
  }, [positionStepperDot]);

  const scrollToJourney = useCallback(() => {
    journeyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleNavigateStep = useCallback(
    (targetStep: number) => {
      setStep(targetStep);
      scrollToJourney();
    },
    [scrollToJourney]
  );

  const handleStartFree = useCallback(() => {
    setStep(1);
    scrollToJourney();
    window.setTimeout(() => {
      levelInputRef.current?.focus({ preventScroll: true });
    }, 320);
  }, [scrollToJourney]);

  const handleSubmitProfile = async () => {
    setLoadingMatch(true);
    setMatchError(null);
    setActiveFilter('all');
    setStep(2);

    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Could not match scholarships right now.');
      const typed = data as MatchResponse;
      setMatchResult(typed);
      if (typed.matches.length > 0) {
        const sopMatch = typed.matches.find((m) => m.requires_sop) || typed.matches[0];
        setSelectedScholarshipId(sopMatch.id);
      }
    } catch (err) {
      setMatchError((err as Error).message || 'Network error while matching scholarships.');
      setStep(1);
    } finally {
      setLoadingMatch(false);
    }
  };

  const handleSelectChecklist = (id: number) => {
    setSelectedScholarshipId(id);
    setPdfError(null);
    setStep(3);
    scrollToJourney();
  };

  const handleSelectSop = (id: number) => {
    setSelectedScholarshipId(id);
    setSopError(null);
    setPdfError(null);
    setStep(4);
    scrollToJourney();
  };

  const handleToggleChecklistDoc = useCallback(
    (docId: number) => {
      setCheckedDocsByScholarship((prev) => {
        const existing = prev[selectedScholarshipId] || [];
        const next = existing.includes(docId)
          ? existing.filter((id) => id !== docId)
          : [...existing, docId];
        return { ...prev, [selectedScholarshipId]: next };
      });
    },
    [selectedScholarshipId]
  );

  const handleSelectFooterCategory = (filter: FilterKey) => {
    setActiveFilter(filter);
    if (matchResult) {
      setStep(2);
      scrollToJourney();
    } else {
      // Jump to Checklist directory or filter-relevant scheme when no search run yet
      const target =
        filter === 'govt' ? 1 : filter === 'private' ? 13 : filter === 'merit' ? 3 : 4;
      setSelectedScholarshipId(target);
      setStep(3);
      scrollToJourney();
    }
  };

  const handleDraftSop = async () => {
    const validBullets = sopBullets.map((b) => b.trim()).filter(Boolean);
    if (validBullets.length < 3) {
      setSopError('Please fill at least 3 bullet points so we do not invent anything about you.');
      return;
    }

    setLoadingSop(true);
    setSopError(null);
    try {
      const res = await fetch('/api/sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scholarship_id: selectedScholarshipId,
          bullets: validBullets.slice(0, 4),
          word_limit: sopWordLimit,
          language: sopLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Could not draft SOP right now.');
      const typed = data as SOPResponse;
      setSopByScholarship((prev) => ({ ...prev, [selectedScholarshipId]: typed }));
    } catch (err) {
      setSopError((err as Error).message || 'Error generating SOP draft.');
    } finally {
      setLoadingSop(false);
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setPdfError(null);
    setPdfExported(false);

    try {
      let activeChecklist =
        checklistData && checklistData.scholarship_id === selectedScholarshipId
          ? checklistData
          : null;

      if (!activeChecklist) {
        activeChecklist = await loadChecklist(selectedScholarshipId);
      }

      const summary = scholarships.find((s) => s.id === selectedScholarshipId) || null;
      if (!activeChecklist && !summary) {
        throw new Error('Could not load scholarship details to export.');
      }

      const matchedCandidate =
        matchResult?.matches.find((m) => m.id === selectedScholarshipId) || null;

      const pkg = buildScholarshipPackage({
        scholarshipId: selectedScholarshipId,
        summary,
        checklist: activeChecklist,
        checkedDocumentIds: currentCheckedIds,
        profile,
        includeProfile: matchResult !== null,
        matchCandidate: matchedCandidate,
        sopResult: currentSopResult,
        sopBullets,
        sopWordLimit,
        sopLanguage,
      });

      await exportScholarshipPackagePdf(pkg);
      setPdfExported(true);
      window.setTimeout(() => setPdfExported(false), 2400);
    } catch (err) {
      setPdfError((err as Error).message || 'Could not create PDF summary right now.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleScrollProgress = useCallback((p: number) => {
    setScrollProgress(p);
  }, []);

  return (
    <>
      <CuteCursorAndScroll onScrollProgress={handleScrollProgress} />
      <HeroSceneCanvas theme={theme} scrollProgress={scrollProgress} />

      <Header
        currentStep={step}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNavigateStep={handleNavigateStep}
        onStartFree={handleStartFree}
      />

      <main className="app-shell">
        <section id="heroSection" className="hero-section">
          <div className="hero-card">
            <h1 className="hero-headline">
              Find scholarships you&apos;re{' '}
              <span className="hero-highlight">
                actually eligible
                <svg
                  className="hero-highlight-underline"
                  viewBox="0 0 300 18"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="heroBrushGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="52%" stopColor="#F97316" />
                      <stop offset="100%" stopColor="#EC4899" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M4 13 C 75 4, 195 3, 296 11"
                    stroke="url(#heroBrushGrad)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              for.
            </h1>
            <p className="hero-subhead">
              Free and private. Check what you qualify for, see the papers you need, and draft an essay in minutes.
            </p>
            <div className="hero-cta-row">
              <button
                type="button"
                className="glass-btn glass-btn--primary"
                onClick={handleStartFree}
              >
                Check Eligibility
              </button>
              <button
                type="button"
                className="glass-btn glass-btn--secondary"
                onClick={() => handleNavigateStep(4)}
              >
                Write Essay
              </button>
            </div>
            <p className="hero-trust-note">{DISCLAIMER_TEXT}</p>
          </div>
        </section>

        <ScholarshipMarquee onSelectScholarship={handleSelectChecklist} />

        <section
          ref={journeyRef}
          id="journeySection"
          className="journey-section"
          aria-label="Four-step scholarship helper"
        >
          <div ref={stepperWrapRef} className="stepper-wrap">
            <div ref={stepperDotRef} className="stepper-glow-dot" aria-hidden="true" />
            {[
              { num: 1, label: 'Profile' },
              { num: 2, label: 'Matches' },
              { num: 3, label: 'Checklist' },
              { num: 4, label: 'Essay Helper' },
            ].map((item) => (
              <button
                key={item.num}
                type="button"
                data-step={item.num}
                className={`step-tab ${step === item.num ? 'is-active' : ''}`}
                aria-current={step === item.num ? 'step' : undefined}
                onClick={() => setStep(item.num)}
              >
                <span className="step-num">{item.num}</span>
                <span className="step-label">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="journey-stage">
            <div key={step} className="journey-panel">
              {step === 1 && (
                <Step1Profile
                  profile={profile}
                  onChange={setProfile}
                  onSubmit={handleSubmitProfile}
                  errorMsg={matchError}
                  levelInputRef={levelInputRef}
                />
              )}

              {step === 2 && (
                <Step2Matches
                  loading={loadingMatch}
                  matchResult={matchResult}
                  activeFilter={activeFilter}
                  onChangeFilter={setActiveFilter}
                  onEditProfile={() => setStep(1)}
                  onSelectChecklist={handleSelectChecklist}
                  onSelectSop={handleSelectSop}
                />
              )}

              {step === 3 && (
                <Step3Checklist
                  scholarships={scholarships}
                  selectedId={selectedScholarshipId}
                  checklistData={checklistData}
                  checkedIds={currentCheckedIds}
                  loading={loadingChecklist}
                  errorMsg={checklistError}
                  exportingPdf={exportingPdf}
                  pdfExported={pdfExported}
                  pdfError={pdfError}
                  hasSopDraft={Boolean(currentSopResult)}
                  onToggleDoc={handleToggleChecklistDoc}
                  onChangeScholarship={(id) => {
                    setSelectedScholarshipId(id);
                    setPdfError(null);
                  }}
                  onBackToMatches={() => setStep(matchResult ? 2 : 1)}
                  onOpenSopHelper={(id) => {
                    setSelectedScholarshipId(id);
                    setStep(4);
                  }}
                  onExportPdf={handleExportPdf}
                />
              )}

              {step === 4 && (
                <Step4SopHelper
                  scholarships={scholarships}
                  selectedId={selectedScholarshipId}
                  bullets={sopBullets}
                  wordLimit={sopWordLimit}
                  language={sopLanguage}
                  loading={loadingSop}
                  errorMsg={sopError}
                  sopResult={currentSopResult}
                  exportingPdf={exportingPdf}
                  pdfExported={pdfExported}
                  pdfError={pdfError}
                  onChangeScholarship={(id) => {
                    setSelectedScholarshipId(id);
                    setSopError(null);
                    setPdfError(null);
                  }}
                  onChangeBullets={setSopBullets}
                  onChangeWordLimit={setSopWordLimit}
                  onChangeLanguage={setSopLanguage}
                  onDraftSop={handleDraftSop}
                  onBackToChecklist={() => setStep(3)}
                  onExportPdf={handleExportPdf}
                />
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer
        onNavigateStep={handleNavigateStep}
        onSelectCategory={handleSelectFooterCategory}
        onOpenVerifyModal={() => setModalMode('verify')}
        onOpenSupportModal={() => setModalMode('support')}
      />

      <InfoModal mode={modalMode} onClose={() => setModalMode(null)} />
    </>
  );
}
