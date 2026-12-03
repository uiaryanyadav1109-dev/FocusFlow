import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  Download,
  Github,
  Headphones,
  LayoutGrid,
  Puzzle,
  Shield,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Button, Card, cx } from '../../components/ui';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicNavbar } from '../../components/PublicNavbar';
import { ScrollReveal } from '../../components/ScrollReveal';
import { LandingProductShowcase } from '../../components/LandingProductShowcase';
import type { BeforeInstallPromptEvent } from '../../components/InstallAccessModal';
import { applyTheme, getInitialTheme, type ThemeMode } from '../../utils/theme';

const InteractiveWalkthrough = lazy(() =>
  import('../../components/InteractiveWalkthrough').then((m) => ({
    default: m.InteractiveWalkthrough,
  })),
);
const InstallAccessModal = lazy(() =>
  import('../../components/InstallAccessModal').then((m) => ({
    default: m.InstallAccessModal,
  })),
);
const PublicPagesModal = lazy(() =>
  import('../../components/PublicPagesModal').then((m) => ({
    default: m.PublicPagesModal,
  })),
);
const ContactModal = lazy(() =>
  import('../../components/ContactModal').then((m) => ({
    default: m.ContactModal,
  })),
);

const GITHUB_REPO_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow';

interface LandingPageProps {
  onEnterApp: () => void;
  onOpenAuth?: (mode: 'signup' | 'login') => void;
}

const FEATURE_PILLARS = [
  {
    icon: Clock,
    title: 'Focus & Time Management',
    items: ['Pomodoro timer (15m / 25m / 45m / 90m)', 'Custom focus presets', 'Break management & auto-start', 'Distraction-free Zen Mode'],
  },
  {
    icon: CheckSquare,
    title: 'Task Management',
    items: ['Task creation and organization', 'Priorities and deadlines', 'Subtasks and progress tracking', 'Launch focus directly from tasks'],
  },
  {
    icon: BarChart3,
    title: 'Productivity Tracking',
    items: ['Analytics and date-range charts', 'Searchable focus history', 'XP and achievements', 'Streak tracking & consistency map'],
  },
  {
    icon: Shield,
    title: 'Distraction Control',
    items: ['Website blocker with domain rules', 'Distraction scratchpad', 'Focus-friendly browsing schedules', 'Gentle, moderate, or strict modes'],
  },
  {
    icon: Headphones,
    title: 'Ambient Sounds',
    items: ['Nature and environment sounds', 'Focus and instrumental audio', 'Noise and productivity sounds', 'Custom multi-layer audio mixes'],
  },
  {
    icon: Sliders,
    title: 'Personalization',
    items: ['Light, dark, and system themes', 'Settings and preferences', 'Customizable dashboard widgets', 'Notification & quiet-hours controls'],
  },
] as const;

const EXTENSION_CAPABILITIES = [
  'Quick focus timer synced with background alarms',
  'Quick task creation, editing, priority & completion',
  'One-click website blocking for the active tab',
  'Fast distraction capture to Inbox & scratchpad',
  'Right-click context menu shortcuts on any page',
  'Desktop notifications for sessions, breaks & blocking',
  'Website synchronization via Chrome Extension ID pairing',
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Set up your workspace',
    desc: 'Start immediately in local-first mode or sign in with optional cloud sync and customize your theme.',
  },
  {
    step: '02',
    title: 'Organize your tasks',
    desc: 'Capture action items with priorities, due dates, and subtasks in List or Kanban view.',
  },
  {
    step: '03',
    title: 'Start a focus session',
    desc: 'Pick a preset, turn on ambient soundscapes, and shield distracting websites while you work.',
  },
  {
    step: '04',
    title: 'Track your productivity',
    desc: 'Review real focus history, analytics charts, streaks, and unlocked achievements.',
  },
] as const;

const WHY_FOCUSFLOW = [
  {
    icon: LayoutGrid,
    title: 'Productivity tools in one workspace',
    desc: 'Timer, tasks, soundscapes, blocker rules, and analytics live together without context switching.',
  },
  {
    icon: Shield,
    title: 'Focus without unnecessary distractions',
    desc: 'Monochrome surfaces, Zen Mode, and domain shielding keep attention on the task at hand.',
  },
  {
    icon: CheckSquare,
    title: 'Organized task management',
    desc: 'List and Kanban views, subtasks, priorities, and due dates connect straight to your timer.',
  },
  {
    icon: BarChart3,
    title: 'Useful productivity insights',
    desc: 'Metrics are calculated from your actual recorded sessions—never fabricated numbers.',
  },
  {
    icon: Puzzle,
    title: 'Browser-based productivity support',
    desc: 'The Manifest V3 Chrome companion keeps timers, tasks, and site blocking one click away.',
  },
  {
    icon: Sliders,
    title: 'Personalizable experience',
    desc: 'Customize themes, accent colors, dashboard widgets, audio mixes, and notification rules.',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'What is FocusFlow?',
    a: 'FocusFlow is a calm productivity workspace combining a focus timer, task manager, ambient sound studio, distraction blocker, and analytics—paired with a Manifest V3 Chrome extension.',
  },
  {
    q: 'Is FocusFlow free?',
    a: 'Yes. FocusFlow is free and open-source under its repository license, with local-first storage built in.',
  },
  {
    q: 'How does the focus timer work?',
    a: 'Choose Pomodoro (25m), Flow (45m), Sprint (15m), Ultradian (90m), or custom durations. The timer uses timestamp-based calculations so remaining time stays accurate across pauses and refreshes.',
  },
  {
    q: 'Can I manage tasks?',
    a: 'Yes. You can create tasks with priorities, due dates, tags, and subtasks, view them in List or Kanban mode, and start a focus session directly from any task.',
  },
  {
    q: 'Does FocusFlow support website blocking?',
    a: 'Yes. You can configure domain and subdomain rules, blocking schedules, and gentle/moderate/strict modes. Live cross-tab blocking is enforced when the FocusFlow Chrome extension is installed.',
  },
  {
    q: 'Can I use FocusFlow through Chrome?',
    a: 'Yes. The FocusFlow Chrome extension (Manifest V3) provides a compact popup timer, quick task manager, active-tab site blocker, distraction capture, and right-click context menu shortcuts. It can be loaded unpacked from the built dist/ folder in Chrome Developer Mode.',
  },
  {
    q: 'Is my data saved?',
    a: 'Yes. Your tasks, sessions, habits, journal, and preferences are stored locally in IndexedDB/localStorage (and chrome.storage.local in the extension), with optional JSON/CSV backup export and optional Supabase cloud sync.',
  },
  {
    q: 'Does it support dark mode?',
    a: 'Yes. FocusFlow supports Obsidian Dark mode, Clean Light mode, and System preference, plus accent colors and reduced-motion accessibility.',
  },
  {
    q: 'How can I report an issue or contribute?',
    a: 'Visit the official GitHub repository at github.com/uiaryanyadav1109-dev/FocusFlow to open an issue, review the code, or submit a pull request.',
  },
] as const;

export function LandingPage({ onEnterApp, onOpenAuth }: LandingPageProps) {
  const [modalTab, setModalTab] = useState<'faq' | 'help' | 'privacy' | 'terms' | null>(null);
  const [showContact, setShowContact] = useState(false);
  const [installModalTab, setInstallModalTab] = useState<'pwa' | 'extension' | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandaloneInstalled, setIsStandaloneInstalled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false,
  );
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandaloneInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleTriggerNativeInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsStandaloneInstalled(true);
    }
    return outcome;
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePrimaryStart = () => {
    if (onOpenAuth) onOpenAuth('signup');
    else onEnterApp();
  };

  return (
    <div
      id="top"
      data-page="landing"
      className="relative min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans overflow-x-clip transition-colors duration-200"
    >
      <PublicNavbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnterApp={onEnterApp}
        onOpenAuth={onOpenAuth}
        onOpenModal={(tab) => setModalTab(tab)}
        onOpenContact={() => setShowContact(true)}
      />

      <main>
        {/* 1. Hero Section */}
        <section className="relative mx-auto max-w-6xl px-6 pt-16 sm:pt-24 pb-12 text-center">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-xs font-medium text-[var(--foreground-secondary)]">
              <Sparkles size={13} className="text-[var(--gold)]" />
              <span>Local-First Productivity Workspace &amp; Chrome Companion</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl md:text-[64px] font-normal tracking-tight text-[var(--foreground)] leading-[1.06]">
              Make Every Moment Count.
            </h1>

            <p className="mx-auto max-w-2xl text-base sm:text-lg text-[var(--foreground-secondary)] leading-relaxed">
              Take control of your time with FocusFlow &mdash; a productivity workspace that brings
              focus sessions, task management, distraction control and productivity insights together.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                variant="gold"
                onClick={handlePrimaryStart}
                className="w-full sm:w-auto h-11 px-6 text-sm font-semibold"
              >
                Get Started Free <ArrowRight size={15} />
              </Button>
              <Button
                variant="secondary"
                onClick={() => scrollTo('features')}
                className="w-full sm:w-auto h-11 px-5 text-sm font-medium"
              >
                Explore Features
              </Button>
              <Button
                variant="secondary"
                onClick={() => scrollTo('extension')}
                className="w-full sm:w-auto h-11 px-5 text-sm font-medium"
              >
                <Puzzle size={15} /> Chrome Extension
              </Button>
            </div>
          </div>
        </section>

        {/* 2. Product Preview */}
        <section id="showcase" className="mx-auto max-w-6xl px-6 py-12 scroll-mt-20">
          <ScrollReveal>
            <LandingProductShowcase onEnterApp={onEnterApp} />
          </ScrollReveal>
        </section>

        {/* 3. Features Overview */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-12">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                Capabilities
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                Everything you need in one calm workspace.
              </h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Built around real, tested workflows for deep focus, task execution, and distraction control.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal key={pillar.title} delayMs={(idx % 3) * 60}>
                  <Card className="h-full p-6 space-y-4 border-[var(--border)] hover:border-[var(--border-hover)] transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                        <Icon size={18} />
                      </div>
                      <h3 className="font-serif text-xl text-[var(--foreground)]">{pillar.title}</h3>
                    </div>
                    <ul className="space-y-2 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                      {pillar.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2
                            size={14}
                            className="shrink-0 mt-0.5 text-[var(--gold)]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 4. Chrome Extension Showcase */}
        <section id="extension" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <Card className="p-6 sm:p-10 border-[var(--border)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--gold)]">
                    <Puzzle size={13} />
                    <span>Manifest V3 Extension · Available via Developer Mode</span>
                  </div>

                  <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                    Stay Focused Without Leaving Your Browser.
                  </h2>

                  <p className="text-sm text-[var(--foreground-secondary)] leading-relaxed">
                    Control your timer, manage today&apos;s tasks, block distracting websites on the
                    active tab, and capture notes from any page—without switching away from your work.
                  </p>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--foreground-secondary)]">
                    {EXTENSION_CAPABILITIES.map((cap) => (
                      <li key={cap} className="flex items-start gap-2">
                        <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-[var(--gold)]" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button
                      variant="gold"
                      onClick={() => setInstallModalTab('extension')}
                    >
                      <Download size={14} /> Get Extension &amp; Install Guide
                    </Button>
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] hover:bg-[var(--hover-surface)] transition-colors"
                    >
                      <Github size={15} /> Source Code
                    </a>
                  </div>
                </div>

                {/* Genuine Extension Popup Preview */}
                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-[340px] rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 shadow-xl space-y-3">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <img
                          src="/icons/icon48.png"
                          alt="FocusFlow Extension"
                          width={20}
                          height={20}
                          className="rounded-md border border-[var(--border)]"
                        />
                        <span className="text-sm font-semibold text-[var(--foreground)]">
                          FocusFlow
                        </span>
                        <span className="rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gold)]">
                          Focusing
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                        <Shield size={10} /> Shield ON
                      </span>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)]">
                        Pomodoro · Deep Work
                      </div>
                      <div className="font-mono text-3xl font-bold tabular-nums text-[var(--foreground)]">
                        24:18
                      </div>
                      <div className="text-[11px] text-[var(--foreground-secondary)]">
                        Ship Q4 Product Architecture
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                        <span className="flex items-center gap-2 text-[var(--foreground)]">
                          <CheckSquare size={13} className="text-[var(--gold)]" />
                          Finalize release notes
                        </span>
                        <span className="text-[10px] text-[var(--foreground-muted)]">High</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                        <span className="flex items-center gap-2 text-[var(--foreground-secondary)]">
                          <Zap size={13} className="text-[var(--gold)]" />
                          Right-click: Add to Notes
                        </span>
                        <span className="text-[10px] text-[var(--foreground-muted)]">MV3</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </ScrollReveal>
        </section>

        {/* 5. How FocusFlow Works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                Workflow
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                How FocusFlow Works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <Card key={item.step} className="p-5 space-y-2.5 border-[var(--border)]">
                  <span className="font-mono text-xs font-semibold text-[var(--gold)]">
                    STEP {item.step}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">{item.title}</h3>
                  <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </Card>
              ))}
            </div>

            <Suspense fallback={<div className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />}>
              <InteractiveWalkthrough onStartWorkspace={onEnterApp} />
            </Suspense>
          </ScrollReveal>
        </section>

        {/* 6. Why FocusFlow */}
        <section id="why-focusflow" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                Why FocusFlow
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                Designed for calm, deliberate work.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {WHY_FOCUSFLOW.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-6 space-y-2.5 border-[var(--border)]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                      <Icon size={16} />
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">{item.title}</h3>
                    <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                      {item.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </ScrollReveal>
        </section>

        {/* 7. FAQ Section */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center space-y-2 mb-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                FAQ
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaqIndex === idx;
                return (
                  <Card key={item.q} className="border-[var(--border)] overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaqIndex(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[var(--foreground)] hover:bg-[var(--hover-surface)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={16}
                        className={cx(
                          'shrink-0 text-[var(--foreground-muted)] transition-transform duration-200',
                          open && 'rotate-180 text-[var(--gold)]',
                        )}
                      />
                    </button>
                    {open && (
                      <div
                        id={`faq-panel-${idx}`}
                        className="border-t border-[var(--border)] px-5 py-3.5 text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed"
                      >
                        {item.a}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </ScrollReveal>
        </section>

        {/* 8. Final Call to Action */}
        <section className="mx-auto max-w-5xl px-6 pt-8 pb-20">
          <ScrollReveal>
            <Card className="p-8 sm:p-12 text-center space-y-5 border-[var(--border)]">
              <h2 className="font-serif text-3xl sm:text-5xl text-[var(--foreground)]">
                Your Next Focus Session Starts Here.
              </h2>
              <p className="mx-auto max-w-xl text-sm sm:text-base text-[var(--foreground-secondary)]">
                Bring your tasks, time and attention together with FocusFlow.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  variant="gold"
                  onClick={handlePrimaryStart}
                  className="h-11 px-6 text-sm font-semibold"
                >
                  Get Started <ArrowRight size={15} />
                </Button>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] hover:bg-[var(--hover-surface)] transition-colors"
                >
                  <Github size={15} /> Explore the Project
                </a>
              </div>
            </Card>
          </ScrollReveal>
        </section>
      </main>

      <PublicFooter
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnterApp={onEnterApp}
        onOpenModal={(tab) => setModalTab(tab)}
        onOpenContact={() => setShowContact(true)}
      />

      <Suspense fallback={null}>
        {modalTab && <PublicPagesModal initialTab={modalTab} onClose={() => setModalTab(null)} />}
        {showContact && <ContactModal onClose={() => setShowContact(false)} />}
        {installModalTab && (
          <InstallAccessModal
            open={installModalTab !== null}
            initialTab={installModalTab}
            deferredPrompt={deferredPrompt}
            isStandaloneInstalled={isStandaloneInstalled}
            onTriggerNativeInstall={handleTriggerNativeInstall}
            onEnterApp={onEnterApp}
            onClose={() => setInstallModalTab(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
