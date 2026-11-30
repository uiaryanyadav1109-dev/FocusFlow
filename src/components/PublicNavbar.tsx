import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Moon,
  Sun,
  X,
  HelpCircle,
  Shield,
  MessageSquare,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Button, cx } from './ui';
import type { ThemeMode } from '../utils/theme';

interface PublicNavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterApp: () => void;
  onOpenModal: (tab: 'faq' | 'help' | 'privacy' | 'terms') => void;
  onOpenContact: () => void;
}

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

  // Scroll-aware header state
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active section tracking
  useEffect(() => {
    const ids = ['focus-experience', 'features', 'walkthrough'];
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Escape & outside click for dropdown and mobile menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setResourcesOpen(false);
        setMobileOpen(false);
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
  }, []);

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

  const navLinkClass = (isActive: boolean) =>
    cx(
      'relative py-1.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-md px-1',
      isActive
        ? 'text-[var(--primary)]'
        : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
    );

  return (
    <>
      <header
        className={cx(
          'sticky top-0 z-40 h-16 w-full transition-all duration-200 border-b',
          scrolled
            ? 'bg-[var(--background)]/90 backdrop-blur-md border-[var(--border)] shadow-sm'
            : 'bg-transparent border-transparent',
        )}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Brand Link */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('top');
            }}
            aria-label="FocusFlow Home"
            className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <BrandLogo size="md" />
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('features');
              }}
              className={navLinkClass(activeSection === 'features')}
            >
              Features
              {activeSection === 'features' && (
                <span className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded-full bg-[var(--primary)]" />
              )}
            </a>

            <a
              href="#walkthrough"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('walkthrough');
              }}
              className={navLinkClass(activeSection === 'walkthrough')}
            >
              How It Works
              {activeSection === 'walkthrough' && (
                <span className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded-full bg-[var(--primary)]" />
              )}
            </a>

            <a
              href="#focus-experience"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('focus-experience');
              }}
              className={navLinkClass(activeSection === 'focus-experience')}
            >
              Focus Experience
              {activeSection === 'focus-experience' && (
                <span className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded-full bg-[var(--primary)]" />
              )}
            </a>

            <button
              type="button"
              onClick={() => onOpenModal('faq')}
              className={navLinkClass(false)}
            >
              FAQ
            </button>

            {/* Resources Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={resourcesOpen}
                aria-haspopup="menu"
                onClick={() => setResourcesOpen((v) => !v)}
                className={cx(navLinkClass(resourcesOpen), 'inline-flex items-center gap-1')}
              >
                Resources
                <ChevronDown
                  size={13}
                  className={cx('transition-transform duration-150', resourcesOpen && 'rotate-180')}
                />
              </button>

              {resourcesOpen && (
                <div
                  role="menu"
                  className="absolute left-0 mt-2 w-52 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl animate-fade-in"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenModal('help');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                  >
                    <HelpCircle size={14} className="text-[var(--primary)]" />
                    Help Center
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenModal('privacy');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                  >
                    <Shield size={14} className="text-[var(--primary)]" />
                    Privacy &amp; Terms
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setResourcesOpen(false);
                      onOpenContact();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                  >
                    <MessageSquare size={14} className="text-[var(--primary)]" />
                    Contact &amp; Feedback
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark/light theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {theme === 'dark' ? (
                <Sun size={15} className="text-amber-400" />
              ) : (
                <Moon size={15} className="text-emerald-700" />
              )}
            </button>

            <Button
              variant="ghost"
              onClick={onEnterApp}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs"
            >
              Sign In
            </Button>

            <Button
              variant="primary"
              onClick={onEnterApp}
              className="hidden md:inline-flex px-4 py-2 text-xs shadow-sm"
            >
              Start Focusing <ArrowRight size={13} />
            </Button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-public-menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex md:hidden items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div
          id="mobile-public-menu"
          className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="ml-auto flex h-full w-full max-w-xs flex-col justify-between bg-[var(--surface)] border-l border-[var(--border)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl p-2 text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)]"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('walkthrough')}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  How It Works
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('focus-experience')}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  Focus Experience
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenModal('faq');
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  FAQ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenModal('help');
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  Help Center
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenContact();
                  }}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] text-left"
                >
                  Contact
                </button>
              </nav>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border)] pt-5">
              <Button
                variant="subtle"
                onClick={() => {
                  setMobileOpen(false);
                  onEnterApp();
                }}
                className="w-full py-3 text-sm"
              >
                Sign In
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setMobileOpen(false);
                  onEnterApp();
                }}
                className="w-full py-3 text-sm"
              >
                Start Focusing <ArrowRight size={15} />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
