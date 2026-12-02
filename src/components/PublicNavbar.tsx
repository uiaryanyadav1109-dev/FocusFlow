import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  HelpCircle,
  Menu,
  MessageSquare,
  Moon,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { cx } from './ui';
import type { ThemeMode } from '../utils/theme';

interface PublicNavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterApp: () => void;
  onOpenModal: (tab: 'faq' | 'help' | 'privacy' | 'terms') => void;
  onOpenContact: () => void;
}

const SECTION_IDS = ['focus-experience', 'showcase', 'walkthrough', 'features'] as const;

export function PublicNavbar({
  theme,
  onToggleTheme,
  onEnterApp,
  onOpenModal,
  onOpenContact,
}: PublicNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const resourcesButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement>(null);

  // Scroll-aware header state (fixed height prevents layout shifts)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 16);
      if (y < 120) {
        setActiveSection('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active section tracking
  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 120) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0 },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Lock body scroll and manage focus when mobile drawer opens/closes
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      mobileCloseButtonRef.current?.focus();
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Escape key & outside click handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (resourcesOpen) {
          setResourcesOpen(false);
          resourcesButtonRef.current?.focus();
        }
        if (mobileOpen) {
          setMobileOpen(false);
          mobileMenuButtonRef.current?.focus();
        }
      }
    };

    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setResourcesOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [resourcesOpen, mobileOpen]);

  const closeMobileMenu = (restoreFocus = false) => {
    setMobileOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => mobileMenuButtonRef.current?.focus(), 0);
    }
  };

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    setResourcesOpen(false);
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveSection('');
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navItemClass = (isActive: boolean) =>
    cx(
      'relative inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-150 motion-reduce:transition-none',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)]',
      isActive
        ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
        : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
    );

  return (
    <>
      <header
        className={cx(
          'sticky top-0 z-40 h-16 w-full border-b transition-all duration-200 animate-navbar-enter motion-reduce:transition-none motion-reduce:animate-none',
          scrolled
            ? 'border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-xl shadow-[0_6px_24px_-12px_rgba(0,0,0,0.22)]'
            : 'border-transparent bg-transparent',
        )}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('top');
            }}
            aria-label="FocusFlow Home"
            className="group inline-flex shrink-0 items-center rounded-xl py-1 pr-2 transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          >
            <BrandLogo
              size="md"
              interactive={false}
              className="gap-2.5 [&_img]:transition-transform [&_img]:duration-200 group-hover:[&_img]:scale-[1.06]"
            />
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className={cx(
              'hidden md:flex items-center gap-1 rounded-2xl px-1.5 py-1 transition-colors duration-200',
              scrolled
                ? 'bg-transparent'
                : 'border border-[var(--border)]/70 bg-[var(--surface)]/55 backdrop-blur-md',
            )}
          >
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('features');
              }}
              aria-current={activeSection === 'features' ? 'location' : undefined}
              className={navItemClass(activeSection === 'features')}
            >
              Features
              {activeSection === 'features' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[3px] h-[2px] rounded-full bg-[var(--primary)]"
                />
              )}
            </a>

            <a
              href="#showcase"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('showcase');
              }}
              aria-current={activeSection === 'showcase' ? 'location' : undefined}
              className={navItemClass(activeSection === 'showcase')}
            >
              Showcase
              {activeSection === 'showcase' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[3px] h-[2px] rounded-full bg-[var(--primary)]"
                />
              )}
            </a>

            <a
              href="#walkthrough"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('walkthrough');
              }}
              aria-current={activeSection === 'walkthrough' ? 'location' : undefined}
              className={navItemClass(activeSection === 'walkthrough')}
            >
              How It Works
              {activeSection === 'walkthrough' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[3px] h-[2px] rounded-full bg-[var(--primary)]"
                />
              )}
            </a>

            <a
              href="#focus-experience"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('focus-experience');
              }}
              aria-current={activeSection === 'focus-experience' ? 'location' : undefined}
              className={navItemClass(activeSection === 'focus-experience')}
            >
              Focus Experience
              {activeSection === 'focus-experience' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[3px] h-[2px] rounded-full bg-[var(--primary)]"
                />
              )}
            </a>

            <button
              type="button"
              onClick={() => onOpenModal('faq')}
              className={navItemClass(false)}
            >
              FAQ
            </button>

            {/* Resources Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                ref={resourcesButtonRef}
                type="button"
                aria-expanded={resourcesOpen}
                aria-haspopup="menu"
                onClick={() => setResourcesOpen((v) => !v)}
                className={navItemClass(resourcesOpen)}
              >
                Resources
                <ChevronDown
                  size={13}
                  className={cx(
                    'transition-transform duration-150 motion-reduce:transition-none',
                    resourcesOpen && 'rotate-180',
                  )}
                />
              </button>

              {resourcesOpen && (
                <div
                  role="menu"
                  aria-label="Resources"
                  className="absolute right-0 mt-2.5 w-64 origin-top-right rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-panel)] animate-fade-in motion-reduce:animate-none"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenModal('help');
                    }}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--primary)]">
                      <HelpCircle size={14} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[var(--foreground)]">
                        Help Center
                      </span>
                      <span className="block text-[11px] text-[var(--muted)]">
                        Guides for timers, audio &amp; sync
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenModal('privacy');
                    }}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--primary)]">
                      <Shield size={14} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[var(--foreground)]">
                        Privacy &amp; Terms
                      </span>
                      <span className="block text-[11px] text-[var(--muted)]">
                        Local-first architecture &amp; policies
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenContact();
                    }}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--primary)]">
                      <MessageSquare size={14} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[var(--foreground)]">
                        Contact &amp; Feedback
                      </span>
                      <span className="block text-[11px] text-[var(--muted)]">
                        Share suggestions or report issues
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--foreground-secondary)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface)] hover:text-[var(--foreground)] active:scale-95 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {theme === 'dark' ? (
                <Sun size={15} className="text-amber-400" />
              ) : (
                <Moon size={15} className="text-[var(--primary)]" />
              )}
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="hidden sm:inline-flex h-9 items-center justify-center rounded-xl px-3.5 text-[13px] font-medium text-[var(--foreground-secondary)] transition-all duration-150 hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="group hidden md:inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 text-[13px] font-semibold text-[var(--primary-foreground)] shadow-sm transition-all duration-150 hover:bg-[var(--primary-hover)] hover:shadow-[0_6px_20px_-4px_rgba(16,185,129,0.42)] active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
            >
              Start Focusing
              <ArrowRight
                size={14}
                className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </button>

            {/* Mobile Menu Trigger */}
            <button
              ref={mobileMenuButtonRef}
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-public-menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 text-[var(--foreground)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-public-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 md:hidden bg-black/55 backdrop-blur-sm animate-fade-in motion-reduce:animate-none"
          onClick={() => closeMobileMenu(true)}
        >
          <div
            className="ml-auto flex h-full w-full max-w-xs flex-col justify-between border-l border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('top');
                  }}
                  aria-label="FocusFlow Home"
                  className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  <BrandLogo size="sm" interactive={false} />
                </a>
                <button
                  ref={mobileCloseButtonRef}
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => closeMobileMenu(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className={cx(
                    'flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    activeSection === 'features'
                      ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
                  )}
                >
                  <span>Features</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('showcase')}
                  className={cx(
                    'flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    activeSection === 'showcase'
                      ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
                  )}
                >
                  <span>Showcase</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('walkthrough')}
                  className={cx(
                    'flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    activeSection === 'walkthrough'
                      ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
                  )}
                >
                  <span>How It Works</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('focus-experience')}
                  className={cx(
                    'flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    activeSection === 'focus-experience'
                      ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
                  )}
                >
                  <span>Focus Experience</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu(false);
                    onOpenModal('faq');
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  FAQ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu(false);
                    onOpenModal('help');
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  Help Center
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu(false);
                    onOpenContact();
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--hover-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  Contact &amp; Feedback
                </button>
              </nav>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu(false);
                  onEnterApp();
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--subtle-fill)] px-4 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--hover-surface)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu(false);
                  onEnterApp();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm transition-all hover:bg-[var(--primary-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                Start Focusing <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
