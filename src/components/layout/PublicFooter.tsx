import { ArrowUpRight, Github, MessageSquare, Moon, Sun } from 'lucide-react';
import { APP_VERSION } from '../../shared/config';
import { BrandLogo } from '../ui/BrandLogo';
import type { ThemeMode } from '../../utils/theme';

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
    'group inline-flex items-center gap-1 text-[13px] text-[var(--foreground-secondary)] transition-colors duration-150 hover:text-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] rounded-md';

  return (
    <footer className="relative z-10 border-t border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]">
      <div className="mx-auto max-w-6xl px-6 pt-14 pb-10">
        {/* 4-Column Grid */}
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
              className="inline-flex items-center rounded-xl py-0.5 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              <BrandLogo size="md" interactive={false} />
            </a>

            <p className="text-xs font-medium tracking-wide text-[var(--gold)]">
              Make every moment count.
            </p>

            <p className="max-w-sm text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
              FocusFlow brings your focus sessions, tasks, productivity insights, ambient audio,
              and browser distraction control together in one calm workspace.
            </p>
          </div>

          {/* Columns 2–4 */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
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
                    Focus Timer
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Task Management
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Analytics
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onEnterApp} className={linkClass}>
                    Website Blocker
                  </button>
                </li>
                <li>
                  <a
                    href="#extension"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('extension');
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
                    href="#updates"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('updates');
                    }}
                    className={linkClass}
                  >
                    What&apos;s New
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('how-it-works');
                    }}
                    className={linkClass}
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('faq');
                    }}
                    className={linkClass}
                  >
                    FAQ
                  </a>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenModal('help')} className={linkClass}>
                    Help &amp; Support
                  </button>
                </li>
                <li>
                  <a href="/privacy-policy" className={linkClass}>
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/terms-of-service" className={linkClass}>
                    Terms of Service
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4 — Community */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Community
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    <Github size={13} />
                    <span>GitHub Repository</span>
                    <ArrowUpRight size={12} className="opacity-60" />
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
                    <ArrowUpRight size={12} className="opacity-60" />
                  </a>
                </li>
                <li>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    <span>Contribute</span>
                    <ArrowUpRight size={12} className="opacity-60" />
                  </a>
                </li>
                <li>
                  <button type="button" onClick={onOpenContact} className={linkClass}>
                    <MessageSquare size={13} />
                    <span>Contact &amp; Feedback</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row">
          <p className="text-center sm:text-left">
            &copy; {currentYear} FocusFlow &middot; v{APP_VERSION}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/privacy-policy"
              className="hover:text-[var(--foreground)] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              Privacy Policy
            </a>
            <a
              href="/terms-of-service"
              className="hover:text-[var(--foreground)] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              Terms of Service
            </a>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun size={12} className="text-[var(--gold)]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon size={12} />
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
