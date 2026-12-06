import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { cx } from '../ui/primitives';
import { authService, type SupabaseUser } from '../../services/supabase';
import type { ThemeMode } from '../../utils/theme';

interface PublicNavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterApp: () => void;
  onOpenAuth?: (mode: 'signup' | 'login') => void;
  onOpenModal: (tab: 'faq' | 'help' | 'privacy' | 'terms') => void;
  onOpenContact?: () => void;
}

const SECTION_IDS = ['features', 'updates', 'how-it-works', 'extension', 'faq'] as const;

export function PublicNavbar({
  theme,
  onToggleTheme,
  onEnterApp,
  onOpenAuth,
  onOpenModal,
}: PublicNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(() => authService.getUser());

  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return authService.onAuthChange((session) => {
      setAuthUser(session?.user ?? null);
    });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 16);
      if (y < 100) setActiveSection('');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 100) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-28% 0px -56% 0px', threshold: 0 },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const closeMobileMenu = (restoreFocus = false) => {
    setMobileOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => mobileMenuButtonRef.current?.focus(), 0);
    }
  };

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveSection('');
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(id);
    }
  };

  const navItemClass = (isActive: boolean) =>
    cx(
      'relative inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 motion-reduce:transition-none',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]',
      isActive
        ? 'bg-[var(--gold-soft)] text-[var(--gold)]'
        : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)]',
    );

  const navLinks = [
    { id: 'features', label: 'Features' },
    { id: 'updates', label: "What's New" },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'extension', label: 'Chrome Extension' },
    { id: 'faq', label: 'FAQ' },
  ] as const;

  const userDisplayName =
    authUser?.user_metadata?.display_name ||
    authUser?.user_metadata?.full_name ||
    authUser?.email?.split('@')[0] ||
    'Account';

  return (
    <>
      <header
        className={cx(
          'sticky top-0 z-40 h-16 w-full border-b transition-all duration-200 motion-reduce:transition-none',
          scrolled
            ? 'border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-xl shadow-sm'
            : 'border-transparent bg-transparent',
        )}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('top');
            }}
            aria-label="FocusFlow Home"
            className="inline-flex shrink-0 items-center rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
          >
            <BrandLogo size="md" interactive={false} />
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo(item.id);
                  }}
                  aria-current={active ? 'location' : undefined}
                  className={navItemClass(active)}
                >
                  {item.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => onOpenModal('help')}
              className={navItemClass(false)}
            >
              Help
            </button>
          </nav>

          {/* Right Actions (Auth-aware) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              {theme === 'dark' ? <Sun size={15} className="text-[var(--gold)]" /> : <Moon size={15} />}
            </button>

            {authUser ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground-secondary)]">
                  <User size={13} className="text-[var(--gold)]" />
                  <span className="max-w-[120px] truncate">{userDisplayName}</span>
                </span>
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="hidden md:inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--gold)] px-4 text-[13px] font-semibold text-[var(--gold-foreground)] hover:brightness-105 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
                >
                  <LayoutDashboard size={14} />
                  Dashboard
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => (onOpenAuth ? onOpenAuth('login') : onEnterApp())}
                  className="hidden sm:inline-flex h-9 items-center justify-center rounded-xl px-3.5 text-[13px] font-medium text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenAuth ? onOpenAuth('signup') : onEnterApp())}
                  className="hidden md:inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--gold)] px-4 text-[13px] font-semibold text-[var(--gold-foreground)] hover:brightness-105 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
                >
                  Get Started
                  <ArrowRight size={14} />
                </button>
              </>
            )}

            {/* Mobile Menu Trigger */}
            <button
              ref={mobileMenuButtonRef}
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-public-menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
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
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-sm"
          onClick={() => closeMobileMenu(true)}
        >
          <div
            className="ml-auto flex h-full w-full max-w-xs flex-col justify-between border-l border-[var(--border)] bg-[var(--background)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <BrandLogo size="sm" interactive={false} />
                <button
                  ref={mobileCloseButtonRef}
                  type="button"
                  onClick={() => closeMobileMenu(true)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
                >
                  <X size={16} />
                </button>
              </div>

              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {navLinks.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(item.id);
                    }}
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]"
                  >
                    {item.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu(false);
                    onOpenModal('help');
                  }}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]"
                >
                  Help &amp; Support
                </button>
              </nav>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
              {authUser ? (
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu(false);
                    onEnterApp();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gold)] py-2.5 text-sm font-semibold text-[var(--gold-foreground)]"
                >
                  <LayoutDashboard size={15} /> Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu(false);
                      if (onOpenAuth) onOpenAuth('signup');
                      else onEnterApp();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gold)] py-2.5 text-sm font-semibold text-[var(--gold-foreground)]"
                  >
                    Get Started <ArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu(false);
                      if (onOpenAuth) onOpenAuth('login');
                      else onEnterApp();
                    }}
                    className="flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 text-sm font-medium text-[var(--foreground)]"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
