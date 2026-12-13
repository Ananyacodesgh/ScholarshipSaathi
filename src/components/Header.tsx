import { Moon, Sun } from 'lucide-react';

interface HeaderProps {
  currentStep: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateStep: (step: number) => void;
  onStartFree: () => void;
}

export function Header({
  currentStep,
  theme,
  onToggleTheme,
  onNavigateStep,
  onStartFree,
}: HeaderProps) {
  const navItems = [
    { step: 1, label: 'Profile' },
    { step: 2, label: 'Matches' },
    { step: 3, label: 'Checklist' },
    { step: 4, label: 'Essay Helper' },
  ];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a
          href="#heroSection"
          className="brand-wordmark"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          ScholarSaathi
        </a>

        <nav className="header-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.step}
              type="button"
              className={`header-nav-btn ${currentStep === item.step ? 'is-current' : ''}`}
              onClick={() => onNavigateStep(item.step)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-glass-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            type="button"
            className="glass-btn glass-btn--primary glass-btn--sm"
            onClick={onStartFree}
          >
            Start Free
          </button>
        </div>
      </div>
    </header>
  );
}
