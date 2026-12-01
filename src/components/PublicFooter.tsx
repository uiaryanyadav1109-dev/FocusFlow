import { ArrowUpRight, Github, MessageSquare, Moon, Sun } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { ThemeMode } from '../utils/theme';

interface PublicFooterProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterApp: () => void;
  onOpenModal: (tab: 'faq' | 'help' | 'privacy' | 'terms') => void;
  onOpenContact: () => void;
}

const GITHUB_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow';
const GITHUB_ISSUES_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow/issues';

export function PublicFooter({
  theme,
  onToggleTheme,
  onEnterApp,
  onOpenModal,
  onOpenContact,
}: PublicFooterProps) {
  const currentYear = new Date().getFullYear();

  const scrollTo = (id: string) => {
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const linkClass =
    'group inline-flex items-center gap-1 text-[13px] text-[var(--foreground-secondary)] transition-colors duration-150 hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-md';

  return (
    <footer className="relative z-10 border-t border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] transition-colors duration-200">
      <div className="mx-auto max-w-6xl px-6 pt-14 pb-10">
        {/* Top Multi-Column Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Column 1 — Brand */}
          <div className="space-y-4 lg:col-span-4">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('top');
              }}
              aria-label="FocusFlow Home"
              className="group inline-flex items-center rounded-xl py-0.5 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              <BrandLogo
                size="md"
                interactive={false}
                className="[&_img]:transition-transform [&_img]:duration-200 group-hover:[&_img]:scale-[1.06]"
              />
            </a>

            <p className="text-xs font-medium tracking-wide text-[var(--primary)]">
              Plan meaningful work. Protect your attention. Enter deep focus.
            </p>

            <p className="max-w-sm text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
              Your personal productivity workspace for planning meaningful work, protecting your
              attention, and building better focus habits.
            </p>

            {/* Real External & Feedback Actions */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="FocusFlow GitHub Repository"
                title="GitHub Repository"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--border-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] motion-reduce:hover:translate-y-0"
              >
                <Github size={16} />
              </a>
              <button
                type="button"
                onClick={onOpenContact}
                aria-label="Contact & Feedback"
                title="Contact & Feedback"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--border-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] motion-reduce:hover:translate-y-0"
              >
                <MessageSquare size={16} />
              </button>
            </div>
          </div>

          {/* Columns 2–5 — Navigation */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {/* Column 2 — Product */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Product
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <a
                    href="#features"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('features');
                    }}
                    className={linkClass}
                  >
                    Features
                  </a>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Get Started
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Focus Timer
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Task Management
                  </button>
                </li>
                <li>
                  <a
                    href="#focus-experience"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('focus-experience');
                    }}
                    className={linkClass}
                  >
                    Ambient Audio
                  </a>
                </li>
                <li>
                  <a
                    href="#ecosystem"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('ecosystem');
                    }}
                    className={linkClass}
                  >
                    Chrome Extension
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3 — Resources */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Resources
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <a
                    href="#walkthrough"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('walkthrough');
                    }}
                    className={linkClass}
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenModal('faq')} className={linkClass}>
                    FAQ
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenModal('help')} className={linkClass}>
                    Help Center
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenContact} className={linkClass}>
                    Contact &amp; Feedback
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4 — Project */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Project
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    <span>GitHub Repository</span>
                    <ArrowUpRight
                      size={12}
                      className="opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 motion-reduce:transition-none"
                    />
                  </a>
                </li>
                <li>
                  <a
                    href={GITHUB_ISSUES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    <span>Report an Issue</span>
                    <ArrowUpRight
                      size={12}
                      className="opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 motion-reduce:transition-none"
                    />
                  </a>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenModal('help')} className={linkClass}>
                    Local-First Storage
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 5 — Legal */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Legal
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal('privacy')}
                    className={linkClass}
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenModal('terms')} className={linkClass}>
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal('privacy')}
                    className={linkClass}
                  >
                    Data &amp; Privacy
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row">
          <p className="text-center sm:text-left">
            &copy; {currentYear} FocusFlow. Built for meaningful work.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onOpenModal('privacy')}
              className="transition-colors hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('terms')}
              className="transition-colors hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
            >
              Terms
            </button>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun size={12} className="text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon size={12} className="text-[var(--primary)]" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
