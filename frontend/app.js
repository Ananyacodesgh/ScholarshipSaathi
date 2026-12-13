// ScholarSaathi — Four-step interactive workflow in vanilla JS

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Andaman & Nicobar Islands', 'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu', 'Lakshadweep'
];

const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority'];

const INCOME_PRESETS = [
  { label: 'Up to ₹1 Lakh', value: 100000 },
  { label: '₹2.5 Lakh', value: 250000 },
  { label: '₹4.5 Lakh', value: 450000 },
  { label: '₹6 Lakh', value: 600000 },
  { label: '₹8 Lakh', value: 800000 },
  { label: '₹12 Lakh+', value: 1200000 },
];

const LOADING_MESSAGES = [
  'Checking central and state eligibility rules...',
  'Reading the fine print...',
  'Comparing income ceilings and mark thresholds...',
  'Organising your best-fit scholarships...',
];

const DISCLAIMER_TEXT = 'Confirm eligibility, deadlines and amounts on the official portal before applying.';

const state = {
  step: 1,
  theme: 'dark',
  profile: {
    level: 'ug',
    course: 'engineering',
    state: 'Maharashtra',
    category: [],
    gender: 'female',
    family_income_inr: 250000,
    percentage: 78,
    first_gen: false,
  },
  matchResult: null,
  activeFilter: 'all',
  selectedScholarshipId: null,
  checklistData: null,
  checkedDocs: new Set(),
  sop: {
    bullets: ['', '', '', ''],
    wordLimit: 220,
    language: 'en',
    result: null,
  },
  loadingMatch: false,
  loadingChecklist: false,
  loadingSop: false,
  errorMsg: null,
};

let sceneController = null;

export function bootstrapApp(sceneCtrl) {
  sceneController = sceneCtrl;
  initTheme();
  initHeaderAndStepper();
  renderCurrentStep(false);
}

// --- Theme Management ---
function initTheme() {
  const saved = localStorage.getItem('scholarsaathi_theme');
  const initial = saved === 'light' ? 'light' : 'dark';
  applyTheme(initial);

  const toggleBtn = document.getElementById('themeToggleBtn');
  toggleBtn?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('scholarsaathi_theme', theme);
  const label = document.getElementById('themeToggleLabel');
  if (label) {
    label.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  const sunIcon = document.getElementById('iconSun');
  const moonIcon = document.getElementById('iconMoon');
  if (sunIcon && moonIcon) {
    sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
    moonIcon.style.display = theme === 'light' ? 'block' : 'none';
  }
  sceneController?.setTheme?.(theme);
}

// --- Stepper & Navigation ---
function initHeaderAndStepper() {
  document.querySelectorAll('[data-go-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetStep = Number(btn.getAttribute('data-go-step'));
      goToStep(targetStep);
    });
  });

  document.getElementById('heroStartBtn')?.addEventListener('click', () => {
    document.getElementById('journeySection')?.scrollIntoView({ behavior: 'smooth' });
    goToStep(1);
  });

  window.addEventListener('resize', positionStepperDot);
  positionStepperDot();
}

function positionStepperDot() {
  const dot = document.getElementById('stepperGlowDot');
  const activeTab = document.querySelector(`.step-tab[data-go-step="${state.step}"]`);
  const wrap = document.getElementById('stepperWrap');
  if (!dot || !activeTab || !wrap) return;

  const wrapRect = wrap.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();
  const offsetX = tabRect.left - wrapRect.left + tabRect.width / 2 - 14;
  dot.style.transform = `translate3d(${Math.max(8, offsetX)}px, 0, 0)`;
}

function updateStepperTabs() {
  document.querySelectorAll('.step-tab').forEach((tab) => {
    const stepNum = Number(tab.getAttribute('data-go-step'));
    const isActive = stepNum === state.step;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-current', isActive ? 'step' : 'false');

    if (stepNum === 2) tab.disabled = !state.matchResult && !state.loadingMatch;
    if (stepNum === 3) tab.disabled = !state.selectedScholarshipId;
    if (stepNum === 4) tab.disabled = !state.selectedScholarshipId;
  });
  positionStepperDot();
}

function goToStep(nextStep) {
  if (nextStep < 1 || nextStep > 4) return;
  if (nextStep === 2 && !state.matchResult && !state.loadingMatch) return;
  if ((nextStep === 3 || nextStep === 4) && !state.selectedScholarshipId) return;

  const panel = document.getElementById('journeyPanel');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  state.errorMsg = null;

  if (!panel || reducedMotion || nextStep === state.step) {
    state.step = nextStep;
    renderCurrentStep(false);
    return;
  }

  panel.classList.add('is-transitioning-out');
  window.setTimeout(() => {
    panel.classList.remove('is-transitioning-out');
    state.step = nextStep;
    renderCurrentStep(true);
  }, 190);
}

// --- Safe DOM Helpers ---
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className') node.className = val;
    else if (key === 'textContent') node.textContent = val;
    else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (val !== undefined && val !== null && val !== false) {
      node.setAttribute(key, String(val));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function formatInr(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function createDisclaimerBanner() {
  return el('div', { className: 'portal-disclaimer', role: 'note' }, [
    el('span', { textContent: 'Info:', style: 'font-weight:700; color: var(--accent-lavender);' }),
    el('span', { textContent: DISCLAIMER_TEXT }),
  ]);
}

function renderCurrentStep(animateIn) {
  updateStepperTabs();
  const panel = document.getElementById('journeyPanel');
  if (!panel) return;

  panel.innerHTML = '';
  if (animateIn) {
    panel.classList.remove('is-transitioning-in');
    void panel.offsetWidth;
    panel.classList.add('is-transitioning-in');
  }

  if (state.step === 1) renderStep1Profile(panel);
  else if (state.step === 2) renderStep2Matches(panel);
  else if (state.step === 3) renderStep3Checklist(panel);
  else if (state.step === 4) renderStep4SopHelper(panel);
}

// ============================================================================
// STEP 1: STUDENT PROFILE FORM
// ============================================================================
function renderStep1Profile(panel) {
  panel.appendChild(
    el('div', { className: 'panel-header' }, [
      el('div', {}, [
        el('h2', { className: 'panel-title', textContent: 'Step 1: Your Academic & Eligibility Profile' }),
        el('p', {
          className: 'panel-subtitle',
          textContent: 'Answer 7 quick questions. No name, Aadhaar, phone number, or bank details required.',
        }),
      ]),
    ])
  );

  if (state.errorMsg) {
    panel.appendChild(el('div', { className: 'error-banner', role: 'alert', textContent: state.errorMsg }));
  }

  const form = el('form', {
    id: 'profileForm',
    onSubmit: async (e) => {
      e.preventDefault();
      await submitProfileMatch();
    },
  });

  const grid = el('div', { className: 'profile-grid' });

  // Education Level
  const levelSelect = el(
    'select',
    {
      id: 'levelInput',
      className: 'glass-select',
      onChange: (e) => { state.profile.level = e.target.value; },
    },
    [
      el('option', { value: 'class_11_12', textContent: 'Class 11 / Class 12' }),
      el('option', { value: 'diploma', textContent: 'Diploma / ITI / Polytechnic' }),
      el('option', { value: 'ug', textContent: 'Undergraduate (BA, B.Sc, B.Tech, MBBS, LLB)' }),
      el('option', { value: 'pg', textContent: 'Postgraduate (MA, M.Sc, M.Tech, MBA)' }),
      el('option', { value: 'phd', textContent: 'PhD / Doctoral Research' }),
    ]
  );
  levelSelect.value = state.profile.level;
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('div', { className: 'floating-field' }, [
        el('label', { className: 'floating-label', for: 'levelInput', textContent: 'Current Study Level' }),
        levelSelect,
      ]),
    ])
  );

  // Course / Stream
  const courseSelect = el(
    'select',
    {
      id: 'courseInput',
      className: 'glass-select',
      onChange: (e) => { state.profile.course = e.target.value; },
    },
    [
      el('option', { value: 'engineering', textContent: 'Engineering & Technology' }),
      el('option', { value: 'medical', textContent: 'Medical & Allied Health' }),
      el('option', { value: 'science', textContent: 'Basic & Natural Sciences (B.Sc/M.Sc)' }),
      el('option', { value: 'arts_commerce', textContent: 'Arts, Humanities & Commerce' }),
      el('option', { value: 'law', textContent: 'Law & Policy' }),
      el('option', { value: 'diploma_iti', textContent: 'Diploma / ITI / Vocational' }),
      el('option', { value: 'all', textContent: 'Other / General Stream' }),
    ]
  );
  courseSelect.value = state.profile.course;
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('div', { className: 'floating-field' }, [
        el('label', { className: 'floating-label', for: 'courseInput', textContent: 'Course or Stream' }),
        courseSelect,
      ]),
    ])
  );

  // Domicile State
  const stateSelect = el(
    'select',
    {
      id: 'stateInput',
      className: 'glass-select',
      onChange: (e) => { state.profile.state = e.target.value; },
    },
    INDIAN_STATES.map((st) => el('option', { value: st, textContent: st }))
  );
  stateSelect.value = state.profile.state;
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('div', { className: 'floating-field' }, [
        el('label', { className: 'floating-label', for: 'stateInput', textContent: 'Home / Domicile State or UT' }),
        stateSelect,
      ]),
    ])
  );

  // Last Exam Percentage
  const pctInput = el('input', {
    id: 'percentageInput',
    className: 'glass-input tabular-nums',
    type: 'number',
    min: '0',
    max: '100',
    step: '0.5',
    required: 'true',
    value: String(state.profile.percentage),
    onInput: (e) => {
      const val = Number(e.target.value);
      if (!Number.isNaN(val)) state.profile.percentage = Math.min(100, Math.max(0, val));
    },
  });
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('div', { className: 'floating-field' }, [
        el('label', { className: 'floating-label', for: 'percentageInput', textContent: 'Last Exam Score (%)' }),
        pctInput,
      ]),
    ])
  );

  // Annual Family Income (₹) with quick presets
  const incomeInput = el('input', {
    id: 'incomeInput',
    className: 'glass-input tabular-nums',
    type: 'number',
    min: '0',
    step: '10000',
    required: 'true',
    value: String(state.profile.family_income_inr),
    onInput: (e) => {
      const val = Number(e.target.value);
      if (!Number.isNaN(val) && val >= 0) state.profile.family_income_inr = Math.round(val);
    },
  });
  const incomePresetChips = el(
    'div',
    { className: 'chip-group', role: 'group', 'aria-label': 'Quick annual family income presets' },
    INCOME_PRESETS.map((preset) =>
      el('button', {
        type: 'button',
        className: `chip-btn tabular-nums ${state.profile.family_income_inr === preset.value ? 'is-selected' : ''}`,
        'aria-pressed': state.profile.family_income_inr === preset.value ? 'true' : 'false',
        textContent: preset.label,
        onClick: () => {
          state.profile.family_income_inr = preset.value;
          incomeInput.value = String(preset.value);
          renderCurrentStep(false);
        },
      })
    )
  );
  grid.appendChild(
    el('div', { className: 'field-group field-group--full' }, [
      el('div', { className: 'floating-field' }, [
        el('label', { className: 'floating-label', for: 'incomeInput', textContent: 'Annual Family Income (in ₹)' }),
        incomeInput,
      ]),
      incomePresetChips,
    ])
  );

  // Gender
  const genderOptions = [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
    { value: 'other', label: 'Other' },
    { value: 'prefer_not_to_say', label: 'Prefer not to say' },
  ];
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('span', { className: 'field-label', textContent: 'Gender' }),
      el(
        'div',
        { className: 'chip-group', role: 'group', 'aria-label': 'Gender selection' },
        genderOptions.map((opt) =>
          el('button', {
            type: 'button',
            className: `chip-btn ${state.profile.gender === opt.value ? 'is-selected' : ''}`,
            'aria-pressed': state.profile.gender === opt.value ? 'true' : 'false',
            textContent: opt.label,
            onClick: () => {
              state.profile.gender = opt.value;
              renderCurrentStep(false);
            },
          })
        )
      ),
    ])
  );

  // Category (multi-select, optional)
  grid.appendChild(
    el('div', { className: 'field-group' }, [
      el('span', { className: 'field-label', textContent: 'Category (Optional, multi-select)' }),
      el(
        'div',
        { className: 'chip-group', role: 'group', 'aria-label': 'Category multi-select' },
        CATEGORIES.map((cat) => {
          const active = state.profile.category.includes(cat);
          return el('button', {
            type: 'button',
            className: `chip-btn ${active ? 'is-selected' : ''}`,
            'aria-pressed': active ? 'true' : 'false',
            textContent: cat,
            onClick: () => {
              if (active) {
                state.profile.category = state.profile.category.filter((c) => c !== cat);
              } else {
                state.profile.category = [...state.profile.category, cat];
              }
              renderCurrentStep(false);
            },
          });
        })
      ),
      el('span', {
        className: 'field-help',
        textContent: 'Leave unselected to see schemes open to all categories.',
      }),
    ])
  );

  // First-generation learner toggle
  const firstGenCheck = el('input', {
    id: 'firstGenToggle',
    type: 'checkbox',
    className: 'switch-input',
    checked: state.profile.first_gen ? 'checked' : undefined,
    onChange: (e) => { state.profile.first_gen = e.target.checked; },
  });
  firstGenCheck.checked = state.profile.first_gen;

  grid.appendChild(
    el('div', { className: 'field-group field-group--full' }, [
      el('label', { className: 'toggle-switch-row', for: 'firstGenToggle' }, [
        el('div', {}, [
          el('div', { className: 'field-label', textContent: 'First-generation college learner' }),
          el('div', {
            className: 'field-help',
            textContent: 'Helps our AI highlight scholarships and SOP angles that value first-gen students.',
          }),
        ]),
        firstGenCheck,
      ]),
    ])
  );

  form.appendChild(grid);

  form.appendChild(
    el('div', { className: 'form-footer-bar' }, [
      el('span', {
        className: 'field-help',
        textContent: '100% private: zero Aadhaar, phone, or bank fields.',
      }),
      el('button', {
        type: 'submit',
        className: 'glass-btn glass-btn--primary',
        textContent: 'Find Eligible Scholarships',
      }),
    ])
  );

  panel.appendChild(form);
  panel.appendChild(createDisclaimerBanner());
}

async function submitProfileMatch() {
  state.loadingMatch = true;
  state.errorMsg = null;
  state.step = 2;
  renderCurrentStep(true);

  let msgIdx = 0;
  const loaderText = () => document.getElementById('loadingMessageText');
  const msgTimer = window.setInterval(() => {
    msgIdx = (msgIdx + 1) % LOADING_MESSAGES.length;
    const node = loaderText();
    if (node) node.textContent = LOADING_MESSAGES[msgIdx];
  }, 1500);

  try {
    const res = await fetch('/api/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.profile),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Could not match scholarships right now.');
    }
    state.matchResult = data;
    state.activeFilter = 'all';
    state.loadingMatch = false;
    renderCurrentStep(true);
    if (data.matches && data.matches.length > 0) {
      launchConfettiBurst();
    }
  } catch (err) {
    state.loadingMatch = false;
    state.errorMsg = err.message || 'Network error while matching scholarships.';
    state.step = 1;
    renderCurrentStep(false);
  } finally {
    clearInterval(msgTimer);
  }
}

// ============================================================================
// STEP 2: MATCHES
// ============================================================================
function renderStep2Matches(panel) {
  if (state.loadingMatch) {
    panel.appendChild(
      el('div', { className: 'loading-stage', role: 'status', 'aria-live': 'polite' }, [
        el('div', { className: 'bouncing-cap-loader', 'aria-hidden': 'true' }, [
          createCapSvg(36),
        ]),
        el('h2', { className: 'panel-title', textContent: 'Matching your profile...' }),
        el('p', {
          id: 'loadingMessageText',
          className: 'panel-subtitle',
          textContent: LOADING_MESSAGES[0],
        }),
      ])
    );
    return;
  }

  const result = state.matchResult;
  if (!result) {
    goToStep(1);
    return;
  }

  panel.appendChild(
    el('div', { className: 'panel-header' }, [
      el('div', {}, [
        el('h2', { className: 'panel-title', textContent: 'Step 2: Your Eligible Scholarships' }),
        el('p', {
          className: 'panel-subtitle',
          textContent: result.matches.length
            ? `${result.matches.length} scheme${result.matches.length > 1 ? 's' : ''} passed your hard eligibility rules.`
            : 'No exact full matches found for this profile—check the near-misses below.',
        }),
      ]),
      el('button', {
        type: 'button',
        className: 'glass-btn glass-btn--secondary glass-btn--sm',
        textContent: 'Edit Profile',
        onClick: () => goToStep(1),
      }),
    ])
  );

  if (result.ai_notice) {
    panel.appendChild(el('div', { className: 'notice-banner', role: 'status', textContent: result.ai_notice }));
  }

  // Empty state with Near-Misses
  if (!result.matches.length) {
    renderEmptyAndNearMisses(panel, result.near_misses || []);
    panel.appendChild(createDisclaimerBanner());
    return;
  }

  // Savings Banner with count-up + coin shower
  const amountEl = el('div', {
    className: 'savings-amount tabular-nums',
    id: 'savingsCountEl',
    textContent: formatInr(0),
  });
  const coinLayer = el('div', { className: 'coin-shower-layer', 'aria-hidden': 'true' });
  const banner = el('div', { className: 'savings-banner' }, [
    coinLayer,
    el('div', { style: 'position:relative; z-index:1;' }, [
      el('div', { className: 'field-label', textContent: 'Estimated Annual Potential' }),
      el('div', {}, [
        el('span', { textContent: 'You may qualify for up to ' }),
        amountEl,
        el('span', { textContent: ' in scholarships' }),
      ]),
    ]),
    el('div', { style: 'position:relative; z-index:1; font-size:0.85rem; color: var(--text-secondary);' }, [
      el('span', { textContent: result.ai_ranked ? 'AI-ranked by fit' : 'Rule-verified matches' }),
    ]),
  ]);
  panel.appendChild(banner);
  animateCountUp(amountEl, result.total_potential_inr);
  spawnCoinShower(coinLayer);

  // Filter Chips
  const filters = [
    { key: 'all', label: 'All' },
    { key: 'govt', label: 'Govt' },
    { key: 'private', label: 'Private' },
    { key: 'merit', label: 'Merit' },
    { key: 'need', label: 'Need-based' },
  ];

  const filtered = result.matches.filter((m) => {
    if (state.activeFilter === 'govt') return m.provider_type === 'central' || m.provider_type === 'state';
    if (state.activeFilter === 'private') return m.provider_type === 'private' || m.provider_type === 'institution';
    if (state.activeFilter === 'merit') return m.is_merit;
    if (state.activeFilter === 'need') return m.is_need_based;
    return true;
  });

  panel.appendChild(
    el('div', { className: 'matches-toolbar' }, [
      el(
        'div',
        { className: 'chip-group', role: 'group', 'aria-label': 'Filter matched scholarships' },
        filters.map((f) =>
          el('button', {
            type: 'button',
            className: `chip-btn ${state.activeFilter === f.key ? 'is-selected' : ''}`,
            'aria-pressed': state.activeFilter === f.key ? 'true' : 'false',
            textContent: f.label,
            onClick: () => {
              state.activeFilter = f.key;
              renderCurrentStep(false);
            },
          })
        )
      ),
      el('span', {
        className: 'field-help tabular-nums',
        textContent: `Showing ${filtered.length} of ${result.matches.length}`,
      }),
    ])
  );

  if (!filtered.length) {
    panel.appendChild(
      el('div', { className: 'sub-surface', style: 'text-align:center;' }, [
        el('p', { textContent: 'No scholarships in this filter tab. Try switching back to "All".' }),
        el('button', {
          type: 'button',
          className: 'glass-btn glass-btn--secondary glass-btn--sm',
          textContent: 'Show All Matches',
          onClick: () => {
            state.activeFilter = 'all';
            renderCurrentStep(false);
          },
        }),
      ])
    );
    panel.appendChild(createDisclaimerBanner());
    return;
  }

  const grid = el('div', { className: 'matches-grid' });
  filtered.forEach((m) => {
    const strengthMap = {
      high: { cls: 'strength-chip--high', label: 'High Match' },
      medium: { cls: 'strength-chip--medium', label: 'Good Match' },
      low: { cls: 'strength-chip--low', label: 'Possible Match' },
    };
    const st = strengthMap[m.match_strength] || strengthMap.medium;
    const deadlineLabel = m.deadline ? `Deadline: ${m.deadline}` : 'Rolling / Check portal';

    const card = el('article', { className: 'match-card' }, [
      el('div', { className: 'match-card-top' }, [
        el('div', {}, [
          el('h3', { className: 'match-card-title', textContent: m.name }),
          el('div', { className: 'match-card-meta' }, [
            el('span', { textContent: m.provider }),
            el('span', { textContent: ' · ', 'aria-hidden': 'true' }),
            el('span', { textContent: m.provider_type.toUpperCase() }),
          ]),
        ]),
        el('div', {
          className: 'benefit-badge tabular-nums',
          textContent: `Up to ${formatInr(m.benefit_amount_inr)}`,
        }),
      ]),
      el('div', { className: 'match-status-row' }, [
        el('span', { className: `strength-chip ${st.cls}`, textContent: st.label }),
        el('span', { className: 'field-help tabular-nums', textContent: deadlineLabel }),
        m.requires_sop
          ? el('span', { className: 'field-help', textContent: '· SOP required' })
          : null,
      ]),
      el('p', { style: 'margin:0; font-size:0.875rem; color: var(--text-secondary);', textContent: m.benefit_description }),
      el('div', { className: 'match-lists' }, [
        el('div', {}, [
          el('div', { className: 'match-list-heading', textContent: 'Why you match' }),
          el('ul', { className: 'clean-list' }, m.reasons.map((r) => el('li', { textContent: r }))),
        ]),
        el('div', {}, [
          el('div', { className: 'match-list-heading', textContent: 'Double-check before applying' }),
          el('ul', { className: 'clean-list' }, m.conditions_to_verify.map((c) => el('li', { textContent: c }))),
        ]),
      ]),
      el('div', { className: 'match-card-actions' }, [
        el('button', {
          type: 'button',
          className: 'glass-btn glass-btn--primary glass-btn--sm',
          textContent: 'View Checklist',
          onClick: () => openChecklist(m.id),
        }),
        el('a', {
          href: m.official_url,
          target: '_blank',
          rel: 'noopener noreferrer',
          className: 'glass-btn glass-btn--secondary glass-btn--sm',
          textContent: 'Official Portal',
        }),
      ]),
    ]);

    attachCardTilt(card);
    grid.appendChild(card);
  });

  panel.appendChild(grid);
  panel.appendChild(createDisclaimerBanner());
}

function renderEmptyAndNearMisses(panel, nearMisses) {
  const wrap = el('div', { className: 'sub-surface' }, [
    el('h3', { className: 'match-card-title', textContent: 'No exact matches passed all filters yet' }),
    el('p', {
      className: 'panel-subtitle',
      style: 'margin-bottom: 16px;',
      textContent: 'Try selecting your Category (if applicable), checking your income figure, or reviewing these near-miss schemes and the exact rule blocking each one:',
    }),
  ]);

  if (!nearMisses.length) {
    wrap.appendChild(el('p', { className: 'field-help', textContent: 'Adjust your study level, stream, or income in Step 1 to broaden results.' }));
  } else {
    const list = el('div', { className: 'matches-grid' });
    nearMisses.forEach((nm) => {
      list.appendChild(
        el('div', { className: 'match-card' }, [
          el('div', { className: 'match-card-top' }, [
            el('div', {}, [
              el('h4', { className: 'match-card-title', textContent: nm.name }),
              el('div', { className: 'match-card-meta', textContent: nm.provider }),
            ]),
            el('div', { className: 'benefit-badge tabular-nums', textContent: formatInr(nm.benefit_amount_inr) }),
          ]),
          el('div', {}, [
            el('div', { className: 'match-list-heading', textContent: 'Blocked by rule' }),
            el('ul', { className: 'clean-list' }, nm.blocking_rules.map((b) => el('li', { textContent: b }))),
          ]),
        ])
      );
    });
    wrap.appendChild(list);
  }
  panel.appendChild(wrap);
}

// ============================================================================
// STEP 3: DOCUMENT CHECKLIST
// ============================================================================
async function openChecklist(scholarshipId) {
  state.selectedScholarshipId = scholarshipId;
  state.checkedDocs = new Set();
  state.loadingChecklist = true;
  state.step = 3;
  renderCurrentStep(true);

  try {
    const res = await fetch(`/api/scholarships/${scholarshipId}/checklist`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Could not load checklist.');
    state.checklistData = data;
  } catch (err) {
    state.errorMsg = err.message || 'Failed to fetch checklist.';
  } finally {
    state.loadingChecklist = false;
    renderCurrentStep(false);
  }
}

function renderStep3Checklist(panel) {
  if (state.loadingChecklist) {
    panel.appendChild(
      el('div', { className: 'loading-stage', role: 'status' }, [
        el('div', { className: 'bouncing-cap-loader', 'aria-hidden': 'true' }, [createCapSvg(34)]),
        el('p', { className: 'panel-subtitle', textContent: 'Loading documents and rejection tips...' }),
      ])
    );
    return;
  }

  if (state.errorMsg || !state.checklistData) {
    panel.appendChild(el('div', { className: 'error-banner', textContent: state.errorMsg || 'Select a scholarship first.' }));
    panel.appendChild(
      el('button', {
        type: 'button',
        className: 'glass-btn glass-btn--secondary',
        textContent: 'Back to Matches',
        onClick: () => goToStep(2),
      })
    );
    return;
  }

  const data = state.checklistData;
  panel.appendChild(
    el('div', { className: 'panel-header' }, [
      el('div', {}, [
        el('h2', { className: 'panel-title', textContent: data.name }),
        el('p', {
          className: 'panel-subtitle',
          textContent: `${data.provider} · Up to ${formatInr(data.benefit_amount_inr)}`,
        }),
      ]),
      el('div', { style: 'display:flex; gap:10px; flex-wrap:wrap;' }, [
        el('button', {
          type: 'button',
          className: 'glass-btn glass-btn--secondary glass-btn--sm',
          textContent: 'Back to Matches',
          onClick: () => goToStep(2),
        }),
        el('button', {
          type: 'button',
          id: 'copyChecklistBtn',
          className: 'glass-btn glass-btn--secondary glass-btn--sm',
          textContent: 'Copy Checklist',
          onClick: () => copyChecklistToClipboard(data),
        }),
        el('button', {
          type: 'button',
          className: 'glass-btn glass-btn--primary glass-btn--sm',
          textContent: data.requires_sop ? 'Draft Required SOP' : 'Open Form Helper (SOP)',
          onClick: () => goToStep(4),
        }),
      ]),
    ])
  );

  const layout = el('div', { className: 'checklist-layout' });

  // Left: Documents + Application Steps
  const docsCard = el('div', { className: 'sub-surface' }, [
    el('h3', { className: 'match-card-title', textContent: 'Documents to Gather' }),
    el('p', { className: 'field-help', style: 'margin-bottom: 12px;', textContent: 'Tick items off locally as you prepare them.' }),
  ]);

  data.documents.forEach((doc) => {
    const chk = el('input', {
      type: 'checkbox',
      className: 'doc-check',
      id: `doc-${doc.id}`,
      onChange: (e) => {
        if (e.target.checked) state.checkedDocs.add(doc.id);
        else state.checkedDocs.delete(doc.id);
      },
    });
    chk.checked = state.checkedDocs.has(doc.id);

    docsCard.appendChild(
      el('label', { className: 'doc-item', for: `doc-${doc.id}` }, [
        chk,
        el('div', {}, [
          el('div', { style: 'font-weight:600;', textContent: doc.document_name }),
          el('div', { className: 'field-help', textContent: `Where to get: ${doc.where_to_get}` }),
          doc.notes ? el('div', { className: 'field-help', textContent: doc.notes }) : null,
        ]),
      ])
    );
  });

  if (data.application_steps && data.application_steps.length) {
    docsCard.appendChild(el('h3', { className: 'match-card-title', style: 'margin-top:20px;', textContent: 'Application Steps' }));
    docsCard.appendChild(
      el(
        'ol',
        { className: 'clean-list', style: 'margin-top:8px;' },
        data.application_steps.map((stepText) => el('li', { textContent: stepText }))
      )
    );
  }

  // Right: Rejection Tips + Official Link
  const tipsCard = el('div', { className: 'sub-surface' }, [
    el('h3', { className: 'match-card-title', textContent: 'What Could Get You Rejected' }),
    el('p', { className: 'field-help', style: 'margin-bottom: 12px;', textContent: 'Avoid these common scrutiny mistakes:' }),
    ...data.rejection_tips.map((tip) => el('div', { className: 'tip-box', textContent: tip })),
    el('div', { style: 'margin-top: 18px; display:flex; flex-direction:column; gap:10px;' }, [
      el('a', {
        href: data.official_url,
        target: '_blank',
        rel: 'noopener noreferrer',
        className: 'glass-btn glass-btn--secondary',
        textContent: 'Open Official Application Portal',
      }),
    ]),
  ]);

  layout.append(docsCard, tipsCard);
  panel.appendChild(layout);
  panel.appendChild(createDisclaimerBanner());
}

async function copyChecklistToClipboard(data) {
  const lines = [
    `${data.name} (${data.provider})`,
    `Portal: ${data.official_url}`,
    '',
    'DOCUMENTS:',
    ...data.documents.map((d) => `- [ ] ${d.document_name} (From: ${d.where_to_get})${d.notes ? ` — ${d.notes}` : ''}`),
    '',
    'STEPS:',
    ...(data.application_steps || []).map((s, i) => `${i + 1}. ${s}`),
    '',
    'AVOID REJECTION:',
    ...data.rejection_tips.map((t) => `! ${t}`),
    '',
    DISCLAIMER_TEXT,
  ];
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    const btn = document.getElementById('copyChecklistBtn');
    if (btn) {
      btn.textContent = '✓ Copied!';
      btn.classList.add('copy-success-bounce');
      window.setTimeout(() => {
        btn.textContent = 'Copy Checklist';
        btn.classList.remove('copy-success-bounce');
      }, 1800);
    }
  } catch {
    // Silent fallback if clipboard blocked
  }
}

// ============================================================================
// STEP 4: SOP / FORM HELPER
// ============================================================================
function renderStep4SopHelper(panel) {
  const scholarshipName = state.checklistData?.name || 'Selected Scholarship';

  panel.appendChild(
    el('div', { className: 'panel-header' }, [
      el('div', {}, [
        el('h2', { className: 'panel-title', textContent: 'Step 4: SOP & Essay Form Helper' }),
        el('p', {
          className: 'panel-subtitle',
          textContent: `Drafting in your honest voice for: ${scholarshipName}`,
        }),
      ]),
      el('button', {
        type: 'button',
        className: 'glass-btn glass-btn--secondary glass-btn--sm',
        textContent: 'Back to Checklist',
        onClick: () => goToStep(3),
      }),
    ])
  );

  if (state.errorMsg) {
    panel.appendChild(el('div', { className: 'error-banner', role: 'alert', textContent: state.errorMsg }));
  }

  const layout = el('div', { className: 'sop-layout' });

  // Left: Bullet Points + Word Limit + Language Toggle
  const bulletPlaceholders = [
    'e.g., I am a 1st-year B.Tech student interested in renewable microgrids for rural towns.',
    'e.g., My father runs a small tailoring shop; this fee support reduces our family loan burden.',
    'e.g., I helped tutor Class 10 students in my neighbourhood in Mathematics after school.',
    'Optional 4th point: e.g., After graduating, I plan to work on affordable clean-energy systems.',
  ];

  const formCol = el('form', {
    className: 'sub-surface',
    onSubmit: async (e) => {
      e.preventDefault();
      await submitSopDraft();
    },
  });

  formCol.appendChild(el('h3', { className: 'match-card-title', textContent: 'Your 3–4 Real Bullet Points' }));
  formCol.appendChild(
    el('p', {
      className: 'field-help',
      style: 'margin-bottom: 14px;',
      textContent: 'The AI uses ONLY what you write here—zero invented grades or achievements.',
    })
  );

  for (let i = 0; i < 4; i++) {
    const input = el('textarea', {
      id: `sopBullet${i}`,
      className: 'glass-textarea',
      placeholder: bulletPlaceholders[i],
      required: i < 3 ? 'true' : undefined,
      onInput: (e) => { state.sop.bullets[i] = e.target.value; },
    });
    input.value = state.sop.bullets[i];

    formCol.appendChild(
      el('div', { className: 'floating-field', style: 'margin-bottom: 12px;' }, [
        el('label', {
          className: 'floating-label',
          for: `sopBullet${i}`,
          textContent: i < 3 ? `Point ${i + 1} (Required)` : 'Point 4 (Optional)',
        }),
        input,
      ])
    );
  }

  // Word Limit Control + Language Toggle
  const wordSlider = el('input', {
    id: 'wordLimitSlider',
    type: 'range',
    min: '150',
    max: '300',
    step: '10',
    value: String(state.sop.wordLimit),
    style: 'width: 100%; accent-color: var(--accent); cursor: pointer;',
    onInput: (e) => {
      state.sop.wordLimit = Number(e.target.value);
      const lbl = document.getElementById('wordLimitLabel');
      if (lbl) lbl.textContent = `${state.sop.wordLimit} words`;
      updateWordRing();
    },
  });

  formCol.appendChild(
    el('div', { style: 'margin: 14px 0;' }, [
      el('div', { style: 'display:flex; justify-content:space-between; margin-bottom:6px;' }, [
        el('label', { className: 'field-label', for: 'wordLimitSlider', textContent: 'Word Limit' }),
        el('span', { id: 'wordLimitLabel', className: 'tabular-nums field-label', textContent: `${state.sop.wordLimit} words` }),
      ]),
      wordSlider,
    ])
  );

  // Language Toggle
  formCol.appendChild(
    el('div', { style: 'display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-top: 14px;' }, [
      el('div', { className: 'chip-group', role: 'group', 'aria-label': 'SOP Language' }, [
        el('button', {
          type: 'button',
          className: `chip-btn ${state.sop.language === 'en' ? 'is-selected' : ''}`,
          'aria-pressed': state.sop.language === 'en' ? 'true' : 'false',
          textContent: 'English',
          onClick: () => { state.sop.language = 'en'; renderCurrentStep(false); },
        }),
        el('button', {
          type: 'button',
          className: `chip-btn ${state.sop.language === 'hi' ? 'is-selected' : ''}`,
          'aria-pressed': state.sop.language === 'hi' ? 'true' : 'false',
          textContent: 'हिन्दी (Hindi)',
          onClick: () => { state.sop.language = 'hi'; renderCurrentStep(false); },
        }),
      ]),
      el('button', {
        type: 'submit',
        className: 'glass-btn glass-btn--primary',
        disabled: state.loadingSop ? 'true' : undefined,
        textContent: state.loadingSop ? 'Drafting...' : state.sop.result ? 'Regenerate Draft' : 'Draft My SOP',
      }),
    ])
  );

  // Right: Generated SOP + Word Counter Ring + Details to Personalise
  const outCol = el('div', { className: 'sub-surface' });
  const sopResult = state.sop.result;
  const actualWords = sopResult ? sopResult.actual_word_count : 0;

  outCol.appendChild(
    el('div', { style: 'display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px;' }, [
      el('h3', { className: 'match-card-title', textContent: 'Your Draft Statement' }),
      el('div', { className: 'word-ring-wrap' }, [
        createWordCounterRing(actualWords, state.sop.wordLimit),
        el('span', {
          id: 'wordRingText',
          className: 'tabular-nums field-help',
          textContent: `${actualWords}/${state.sop.wordLimit}w`,
        }),
      ]),
    ])
  );

  const sopBox = el('div', {
    className: 'sop-output-box',
    textContent: state.loadingSop
      ? 'Crafting a sincere draft from your bullet points...'
      : sopResult
        ? sopResult.draft
        : 'Enter 3–4 honest bullet points on the left and click "Draft My SOP".',
  });
  outCol.appendChild(sopBox);

  if (sopResult) {
    outCol.appendChild(
      el('div', { style: 'margin-top: 12px; display:flex; gap:10px; flex-wrap:wrap;' }, [
        el('button', {
          type: 'button',
          id: 'copySopBtn',
          className: 'glass-btn glass-btn--secondary glass-btn--sm',
          textContent: 'Copy Draft',
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(sopResult.draft);
              const btn = document.getElementById('copySopBtn');
              if (btn) {
                btn.textContent = '✓ Copied!';
                btn.classList.add('copy-success-bounce');
                window.setTimeout(() => {
                  btn.textContent = 'Copy Draft';
                  btn.classList.remove('copy-success-bounce');
                }, 1600);
              }
            } catch {}
          },
        }),
      ])
    );

    outCol.appendChild(el('h4', { className: 'match-card-title', style: 'margin-top:18px; font-size:0.95rem;', textContent: 'Make it more personal before submitting' }));
    outCol.appendChild(
      el(
        'ul',
        { className: 'clean-list', style: 'margin-top:6px;' },
        sopResult.details_to_personalise.map((d) => el('li', { textContent: d }))
      )
    );
  }

  layout.append(formCol, outCol);
  panel.appendChild(layout);
  panel.appendChild(createDisclaimerBanner());
}

async function submitSopDraft() {
  const validBullets = state.sop.bullets.map((b) => b.trim()).filter(Boolean);
  if (validBullets.length < 3) {
    state.errorMsg = 'Please fill at least 3 bullet points so we do not invent anything about you.';
    renderCurrentStep(false);
    return;
  }

  state.loadingSop = true;
  state.errorMsg = null;
  renderCurrentStep(false);

  try {
    const res = await fetch('/api/sop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scholarship_id: state.selectedScholarshipId,
        bullets: validBullets.slice(0, 4),
        word_limit: state.sop.wordLimit,
        language: state.sop.language,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Could not draft SOP right now.');
    state.sop.result = data;
  } catch (err) {
    state.errorMsg = err.message || 'Error generating SOP draft.';
  } finally {
    state.loadingSop = false;
    renderCurrentStep(false);
  }
}

function createWordCounterRing(actual, limit) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, actual / Math.max(1, limit));
  const offset = circumference * (1 - ratio);

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'word-ring-svg');
  svg.setAttribute('viewBox', '0 0 36 36');
  svg.setAttribute('aria-hidden', 'true');

  const bg = document.createElementNS(svgNS, 'circle');
  bg.setAttribute('class', 'word-ring-bg');
  bg.setAttribute('cx', '18');
  bg.setAttribute('cy', '18');
  bg.setAttribute('r', String(radius));

  const fill = document.createElementNS(svgNS, 'circle');
  fill.setAttribute('id', 'wordRingCircle');
  fill.setAttribute('class', 'word-ring-fill');
  fill.setAttribute('cx', '18');
  fill.setAttribute('cy', '18');
  fill.setAttribute('r', String(radius));
  fill.setAttribute('stroke-dasharray', String(circumference));
  fill.setAttribute('stroke-dashoffset', String(offset));

  svg.append(bg, fill);
  return svg;
}

function updateWordRing() {
  const actual = state.sop.result?.actual_word_count || 0;
  const limit = state.sop.wordLimit;
  const circle = document.getElementById('wordRingCircle');
  const txt = document.getElementById('wordRingText');
  if (circle) {
    const circumference = 2 * Math.PI * 14;
    const ratio = Math.min(1, actual / Math.max(1, limit));
    circle.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
  }
  if (txt) txt.textContent = `${actual}/${limit}w`;
}

// ============================================================================
// MICRO-INTERACTIONS: 8-DEG CARD TILT, COUNT-UP, COIN SHOWER, CONFETTI
// ============================================================================
function attachCardTilt(card) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (reducedMotion || !finePointer) return;

  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 14; // up to ~7-8 deg
    const rotX = (0.5 - y) * 14;
    card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  });

  card.addEventListener('pointerleave', () => {
    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  });
}

function animateCountUp(node, target) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    node.textContent = formatInr(target);
    return;
  }
  const start = performance.now();
  const duration = 850;
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = formatInr(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function spawnCoinShower(container) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 10; i++) {
    const coin = document.createElement('span');
    coin.className = 'coin-drop';
    coin.textContent = '₹';
    coin.style.left = `${8 + Math.random() * 84}%`;
    coin.style.animationDelay = `${i * 75}ms`;
    coin.style.fontSize = `${14 + Math.random() * 10}px`;
    container.appendChild(coin);
    window.setTimeout(() => coin.remove(), 1700);
  }
}

function launchConfettiBurst() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const colors = ['#6C4BFF', '#B9A8FF', '#FF8FD8', '#8FFFE0', '#FFD166'];
  const pieces = Array.from({ length: 48 }, () => ({
    x: canvas.width * (0.25 + Math.random() * 0.5),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 9,
    vy: -4 - Math.random() * 7,
    size: 5 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI,
  }));

  let frames = 0;
  function draw() {
    frames++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.rot += 0.1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (frames < 70) requestAnimationFrame(draw);
    else canvas.remove();
  }
  requestAnimationFrame(draw);
}

function createCapSvg(size) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const p1 = document.createElementNS(ns, 'path');
  p1.setAttribute('d', 'M22 10v6M2 10l10-5 10 5-10 5z');
  const p2 = document.createElementNS(ns, 'path');
  p2.setAttribute('d', 'M6 12v5c3 3 9 3 12 0v-5');
  svg.append(p1, p2);
  return svg;
}
