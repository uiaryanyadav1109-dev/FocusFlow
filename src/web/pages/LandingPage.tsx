import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  Cloud,
  Database,
  Download,
  Github,
  HardDrive,
  Headphones,
  LayoutGrid,
  Lock,
  Puzzle,
  Shield,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Button, Card, cx } from '../../components/ui/primitives';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { ScrollReveal } from '../../components/ui/ScrollReveal';
import { LandingProductShowcase } from '../../components/layout/LandingProductShowcase';
import type { BeforeInstallPromptEvent } from '../../components/layout/InstallAccessModal';
import { applyTheme, getInitialTheme, type ThemeMode } from '../../utils/theme';

const InteractiveWalkthrough = lazy(() =>
  import('../../components/layout/InteractiveWalkthrough').then((m) => ({
    default: m.InteractiveWalkthrough,
  })),
);
const InstallAccessModal = lazy(() =>
  import('../../components/layout/InstallAccessModal').then((m) => ({
    default: m.InstallAccessModal,
  })),
);
const PublicPagesModal = lazy(() =>
  import('../../components/layout/PublicPagesModal').then((m) => ({
    default: m.PublicPagesModal,
  })),
);
const ContactModal = lazy(() =>
  import('../../components/layout/ContactModal').then((m) => ({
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
    title: 'Focus, Zen Mode & Rituals',
    items: [
      'Pomodoro presets (15m / 25m / 45m / 90m) & custom timers',
      'Timestamp-accurate countdowns across refreshes',
      'Distraction-free Zen Mode & Focus Rituals',
      'Break management & optional auto-start',
    ],
  },
  {
    icon: CheckSquare,
    title: 'Tasks, Planning & Journal',
    items: [
      'List & Kanban task views with priorities and subtasks',
      'Quick Capture Inbox, Projects & Habit Tracker',
      'Daily Planning & Time Blocking Calendar',
      'Focus Journal with optional SHA-256 PIN lock',
    ],
  },
  {
    icon: BarChart3,
    title: 'Analytics, XP & History',
    items: [
      'Interactive Analytics, Day Timeline & Weekly Reports',
      'Searchable focus history & Consistency Map',
      'XP, streaks & unlocked achievements',
      'Distraction Analytics & local Productivity Coach',
    ],
  },
  {
    icon: Shield,
    title: 'Distraction Control',
    items: [
      'Website blocker with domain & subdomain rules',
      'Distraction Scratchpad for off-task thoughts',
      'Gentle, moderate, or strict blocking modes',
      'Chrome Extension active-tab shielding',
    ],
  },
  {
    icon: Headphones,
    title: 'Offline Ambient Audio Studio',
    items: [
      'Procedural Web Audio synthesis (zero streaming)',
      'Rain, Ocean waves, Pink/Brown noise & 40Hz Gamma',
      'Custom multi-layer soundscape mixes',
      'Synced audio preferences across sessions',
    ],
  },
  {
    icon: Sliders,
    title: 'Themes, Sync & Recovery',
    items: [
      'Obsidian Dark, Clean Light & System themes',
      'Customizable dashboard widgets & Global Search',
      'Optional Email/Password & Google Sign-In cloud sync',
      'JSON/CSV data export & custom error recovery',
    ],
  },
] as const;

const LATEST_UPDATES = [
  {
    category: 'New Features',
    badge: 'Recently added',
    items: [
      'Optional Google Sign-In and Supabase PostgreSQL cloud sync across devices.',
      'Focus Journal with optional local SHA-256 PIN lock, Habit Tracker, Projects, and Time Blocking Calendar.',
      'CSV/JSON task import wizard with validation and duplicate protection.',
    ],
  },
  {
    category: 'Improvements',
    badge: 'Recently added',
    items: [
      'Dedicated public Privacy Policy (/privacy-policy) and Terms of Service (/terms-of-service) routes.',
      'Custom branded 404, 500, network, and authentication error screens with smart recovery actions.',
      'Synchronized audio preferences and conflict-aware cloud sync merges.',
    ],
  },
  {
    category: 'Performance',
    badge: 'Recently added',
    items: [
      'Lazy-loaded heavy dashboard modules (Analytics, Settings, Calendar, Ambient Studio) for faster initial load.',
      'Offline-first IndexedDB workspace caching with zero-bandwidth procedural Web Audio.',
    ],
  },
  {
    category: 'User Experience',
    badge: 'Recently added',
    items: [
      'Customizable overview dashboard layout with drag-and-drop widget ordering.',
      'Global Search modal, Quick Capture Inbox, and keyboard shortcut overlays.',
    ],
  },
  {
    category: 'Chrome Extension',
    badge: 'Recently added',
    items: [
      'Manifest V3 popup timer backed by Chrome Alarms and desktop notifications.',
      'Active-tab website blocking, right-click context menu shortcuts, and web app pairing.',
    ],
  },
  {
    category: 'Security and Reliability',
    badge: 'Recently added',
    items: [
      'Supabase Row Level Security (auth.uid()) isolating every user record.',
      'Automatic OAuth token stripping from URLs and sanitized error boundaries that never leak secrets or stack traces.',
    ],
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
    title: 'Start locally or sign in',
    desc: 'Launch immediately in local-first Guest Mode, or create an account with Email/Password or Google Sign-In for cloud sync.',
  },
  {
    step: '02',
    title: 'Plan & organize tasks',
    desc: 'Capture items into your Inbox, organize projects in List or Kanban view, and block time on your calendar.',
  },
  {
    step: '03',
    title: 'Enter deep focus',
    desc: 'Start a Pomodoro or Zen Mode session, layer offline ambient soundscapes, and shield distracting domains.',
  },
  {
    step: '04',
    title: 'Review & export anytime',
    desc: 'Track real focus history, analytics, XP, and streaks—and export JSON/CSV backups whenever you want.',
  },
] as const;

const WHY_FOCUSFLOW = [
  {
    icon: LayoutGrid,
    title: 'Connected productivity ecosystem',
    desc: 'Focus timers, tasks, habits, time blocking, journal, soundscapes, blocker rules, and analytics work together in one place.',
  },
  {
    icon: HardDrive,
    title: 'Local-first & offline resilient',
    desc: 'Your workspace runs offline out of the box using IndexedDB and localStorage—no account required to get started.',
  },
  {
    icon: Cloud,
    title: 'Optional cross-device sync',
    desc: 'Sign in with Email/Password or Google OAuth to sync your tasks, sessions, settings, XP, and achievements via Supabase.',
  },
  {
    icon: BarChart3,
    title: 'Honest productivity insights',
    desc: 'Every chart, streak, and weekly report is computed strictly from your actual recorded focus sessions.',
  },
  {
    icon: Puzzle,
    title: 'Browser-level companion',
    desc: 'The Manifest V3 Chrome extension keeps timers, quick tasks, and active-tab site blocking one click away.',
  },
  {
    icon: Sliders,
    title: 'Tailored to how you work',
    desc: 'Switch between Obsidian Dark and Clean Light themes, reorder dashboard widgets, and save custom audio mixes.',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'What is FocusFlow?',
    a: 'FocusFlow is a local-first productivity ecosystem combining a focus timer, Zen Mode, task & project manager, time blocking calendar, habit tracker, focus journal, offline ambient audio studio, website blocker, and analytics—paired with a Manifest V3 Chrome extension.',
  },
  {
    q: 'How does the focus timer work?',
    a: 'Choose from presets (15m Sprint, 25m Pomodoro, 45m Flow, 90m Ultradian) or set custom durations. The timer uses timestamp-based calculations so remaining time stays accurate across pauses, tab switches, and page refreshes.',
  },
  {
    q: 'Can I manage tasks?',
    a: 'Yes. Create tasks with priorities, due dates, tags, and subtasks, switch between List and Kanban views, import tasks from CSV/JSON, and start a focus session directly from any task.',
  },
  {
    q: 'Does FocusFlow save my data?',
    a: 'Yes. In Guest Mode, all tasks, sessions, habits, journal entries, and preferences are saved locally in your browser using IndexedDB and localStorage. If you sign in, your data also syncs to your Supabase PostgreSQL account.',
  },
  {
    q: 'Can I create an account?',
    a: 'Yes. Creating an account is optional. You can sign up with an email address and password or continue using Guest Mode with local browser storage.',
  },
  {
    q: 'Is Google sign-in available?',
    a: 'Yes. FocusFlow supports optional "Continue with Google" authentication via Supabase OAuth. FocusFlow requests only basic profile and email identity fields and does not access Gmail, Drive, or Calendar.',
  },
  {
    q: 'Can I use FocusFlow offline?',
    a: 'Yes. Core workspace features—including the focus timer, task manager, local history, and procedural Web Audio soundscapes—work offline. When you reconnect, signed-in accounts automatically sync queued changes.',
  },
  {
    q: 'Is there a Chrome extension?',
    a: 'Yes. The FocusFlow Chrome extension (Manifest V3) provides a compact popup timer, quick task manager, active-tab site blocker, distraction capture, and right-click context menus. It is currently installed as an unpacked extension from the built dist/ folder in Chrome Developer Mode.',
  },
  {
    q: 'How does website blocking work?',
    a: 'You can configure domain and subdomain rules, blocking schedules, and gentle, moderate, or strict modes. Rules are evaluated locally, and active cross-tab blocking is enforced when the FocusFlow Chrome extension is installed.',
  },
  {
    q: 'Can I access my data across devices?',
    a: 'Yes, when you sign in to a FocusFlow account (via email/password or Google Sign-In), your profile, settings, tasks, session records, XP, achievements, and workspace snapshots synchronize through Supabase PostgreSQL.',
  },
  {
    q: 'Can I change themes?',
    a: 'Yes. Switch anytime between Obsidian Dark, Clean Light, or System preference, customize accent colors, and enable reduced-motion accessibility.',
  },
  {
    q: 'How can I export my data?',
    a: 'Open Settings → Privacy & Data to export your tasks, focus sessions, and workspace records in JSON or CSV format. Sensitive authentication tokens are automatically excluded from exports.',
  },
  {
    q: 'Is FocusFlow free?',
    a: 'Yes. FocusFlow is free and open-source under its repository license, with local-first storage built in.',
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
              <Sparkles size={13} className="text-[var(--gold)]" aria-hidden="true" />
              <span>Local-First Productivity Ecosystem &amp; Chrome Companion</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl md:text-[64px] font-normal tracking-tight text-[var(--foreground)] leading-[1.06]">
              Make Every Moment Count.
            </h1>

            <p className="mx-auto max-w-2xl text-base sm:text-lg text-[var(--foreground-secondary)] leading-relaxed">
              FocusFlow connects your Pomodoro timer, tasks, time blocking, habits, offline ambient
              audio, and website blocker in one calm workspace &mdash; with optional Google Sign-In
              and cloud sync across devices.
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
                A connected productivity ecosystem.
              </h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Every module below is implemented in FocusFlow today &mdash; built for deep focus,
                task execution, and distraction control without clutter.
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
                        <Icon size={18} aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-xl text-[var(--foreground)]">{pillar.title}</h3>
                    </div>
                    <ul className="space-y-2 text-xs sm:text-sm text-[var(--foreground-secondary)]">
                      {pillar.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2
                            size={14}
                            className="shrink-0 mt-0.5 text-[var(--gold)]"
                            aria-hidden="true"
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

        {/* 4. What's New / Latest Updates */}
        <section id="updates" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-12">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                What&apos;s New
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                Latest Updates
              </h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Verified improvements shipped across the FocusFlow web workspace, cloud sync, and
                Manifest V3 Chrome extension.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {LATEST_UPDATES.map((group, idx) => (
              <ScrollReveal key={group.category} delayMs={(idx % 3) * 50}>
                <Card className="h-full p-6 space-y-3.5 border-[var(--border)]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">
                      {group.category}
                    </h3>
                    <span className="rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--gold)]">
                      {group.badge}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-[var(--foreground-secondary)] leading-relaxed">
                    {group.items.map((entry) => (
                      <li key={entry} className="flex items-start gap-2">
                        <CheckCircle2
                          size={13}
                          className="shrink-0 mt-0.5 text-[var(--gold)]"
                          aria-hidden="true"
                        />
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* 5. Chrome Extension Showcase */}
        <section id="extension" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <Card className="p-6 sm:p-10 border-[var(--border)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--gold)]">
                    <Puzzle size={13} aria-hidden="true" />
                    <span>Manifest V3 Extension · Unpacked Developer Mode</span>
                  </div>

                  <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                    Stay Focused Without Leaving Your Browser.
                  </h2>

                  <p className="text-sm text-[var(--foreground-secondary)] leading-relaxed">
                    Control your timer, manage today&apos;s tasks, block distracting websites on the
                    active tab, and capture notes from any page &mdash; without switching away from
                    your work. Load the built <code>dist/</code> folder in Chrome Developer Mode.
                  </p>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--foreground-secondary)]">
                    {EXTENSION_CAPABILITIES.map((cap) => (
                      <li key={cap} className="flex items-start gap-2">
                        <CheckCircle2
                          size={14}
                          className="shrink-0 mt-0.5 text-[var(--gold)]"
                          aria-hidden="true"
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button variant="gold" onClick={() => setInstallModalTab('extension')}>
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
                          alt="FocusFlow Chrome extension icon"
                          width={20}
                          height={20}
                          loading="lazy"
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
                        <Shield size={10} aria-hidden="true" /> Shield ON
                      </span>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)]">
                        Pomodoro &middot; Deep Work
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
                          <CheckSquare size={13} className="text-[var(--gold)]" aria-hidden="true" />
                          Finalize release notes
                        </span>
                        <span className="text-[10px] text-[var(--foreground-muted)]">High</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                        <span className="flex items-center gap-2 text-[var(--foreground-secondary)]">
                          <Zap size={13} className="text-[var(--gold)]" aria-hidden="true" />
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

        {/* 6. Data & Account Management */}
        <section id="data-sync" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                Data &amp; Accounts
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
                Local-first by default. Cloud-synced when you choose.
              </h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Start without an account or sign in for cross-device persistence. You stay in full
                control of your exports and account deletion.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="p-6 space-y-3 border-[var(--border)]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                  <HardDrive size={18} aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[var(--foreground)]">
                  Offline Local-First Storage
                </h3>
                <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                  Guest Mode stores tasks, focus sessions, habits, journal entries, and preferences
                  in your browser&apos;s IndexedDB and localStorage so everything works offline.
                </p>
              </Card>

              <Card className="p-6 space-y-3 border-[var(--border)]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                  <Database size={18} aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[var(--foreground)]">
                  Optional Cloud Sync &amp; Google Sign-In
                </h3>
                <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                  Sign in with Email/Password or Google OAuth via Supabase Auth to sync profiles,
                  tasks, sessions, settings, XP, and achievements with Row Level Security.
                </p>
              </Card>

              <Card className="p-6 space-y-3 border-[var(--border)]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                  <Lock size={18} aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[var(--foreground)]">
                  Export &amp; Self-Service Deletion
                </h3>
                <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                  Export JSON or CSV backups anytime in Settings, or permanently delete your account
                  and cloud records. Review our{' '}
                  <a href="/privacy-policy" className="text-[var(--gold)] hover:underline">
                    Privacy Policy
                  </a>{' '}
                  and{' '}
                  <a href="/terms-of-service" className="text-[var(--gold)] hover:underline">
                    Terms of Service
                  </a>
                  .
                </p>
              </Card>
            </div>
          </ScrollReveal>
        </section>

        {/* 7. How FocusFlow Works */}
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

            <Suspense
              fallback={
                <div className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
              }
            >
              <InteractiveWalkthrough onStartWorkspace={onEnterApp} />
            </Suspense>
          </ScrollReveal>
        </section>

        {/* 8. Why FocusFlow */}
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
                      <Icon size={16} aria-hidden="true" />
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

        {/* 9. FAQ Section */}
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
                        aria-hidden="true"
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

        {/* 10. Final Call to Action */}
        <section className="mx-auto max-w-5xl px-6 pt-8 pb-20">
          <ScrollReveal>
            <Card className="p-8 sm:p-12 text-center space-y-5 border-[var(--border)]">
              <h2 className="font-serif text-3xl sm:text-5xl text-[var(--foreground)]">
                Your Next Focus Session Starts Here.
              </h2>
              <p className="mx-auto max-w-xl text-sm sm:text-base text-[var(--foreground-secondary)]">
                Bring your tasks, time, and attention together with FocusFlow &mdash; locally in
                your browser or synced across devices.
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
