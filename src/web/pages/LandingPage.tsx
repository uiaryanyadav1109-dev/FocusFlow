import { useEffect, useState } from 'react';
import {
  Shield,
  Headphones,
  Sparkles,
  ArrowRight,
  Volume2,
  Download,
  CheckSquare,
  Clock,
  BarChart3,
  Flame,
  CheckCircle2,
  Github,
  Globe,
  Laptop,
  Puzzle,
  ExternalLink,
  Wind,
  LayoutGrid,
} from 'lucide-react';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { Button, Card, Chip } from '../../components/ui';
import { PublicPagesModal } from '../../components/PublicPagesModal';
import { InteractiveWalkthrough } from '../../components/InteractiveWalkthrough';
import { ContactModal } from '../../components/ContactModal';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicNavbar } from '../../components/PublicNavbar';
import { AnimatedCounter, ScrollReveal } from '../../components/ScrollReveal';
import {
  HeroWorkspacePreview,
  LandingProductShowcase,
} from '../../components/LandingProductShowcase';
import {
  InstallAccessModal,
  type BeforeInstallPromptEvent,
} from '../../components/InstallAccessModal';
import { applyTheme, getInitialTheme, type ThemeMode } from '../../utils/theme';

const GITHUB_REPO_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow';
const GITHUB_ISSUES_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow/issues';

interface LandingPageProps {
  onEnterApp: () => void;
}

const FEATURE_CARDS = [
  {
    icon: Clock,
    title: 'Focus & Pomodoro Timer',
    desc: 'Sprint (15m), Pomodoro (25m), Deep Flow (50m), or Ultradian (90m) intervals with accurate drift-free state tracking.',
    accentText: 'text-brand-emerald',
    accentBg: 'bg-brand-emerald/15',
    hoverBorder: 'hover:border-brand-emerald/45',
  },
  {
    icon: CheckSquare,
    title: 'Task Management & Subtasks',
    desc: 'Capture objectives with priorities, due dates, tags, and checklist subtasks. Launch focus sessions directly from any task.',
    accentText: 'text-brand-indigo',
    accentBg: 'bg-brand-indigo/15',
    hoverBorder: 'hover:border-brand-indigo/45',
  },
  {
    icon: BarChart3,
    title: 'Productivity Analytics',
    desc: '10-week consistency heatmaps, 7-day charts, daily timelines, and peak productivity hour detection from local data.',
    accentText: 'text-brand-violet',
    accentBg: 'bg-brand-violet/15',
    hoverBorder: 'hover:border-brand-violet/45',
  },
  {
    icon: Shield,
    title: 'Website Distraction Blocking',
    desc: 'Configurable blocklists, preset packs, and temporary exception windows enforced natively via the Chrome Extension.',
    accentText: 'text-brand-rose',
    accentBg: 'bg-brand-rose/15',
    hoverBorder: 'hover:border-brand-rose/45',
  },
  {
    icon: Wind,
    title: 'Zen Mode & Box Breathing',
    desc: 'Full-screen distraction-free view with rhythmic 4-4-4-4 breathing cues and a scratchpad for stray thoughts.',
    accentText: 'text-[var(--primary)]',
    accentBg: 'bg-[var(--accent-soft)]',
    hoverBorder: 'hover:border-[var(--border-hover)]',
  },
  {
    icon: Headphones,
    title: 'Ambient Sound Mixer',
    desc: 'Synthesize and mix Rain, Ocean surf, Pink noise, Brown noise, and 40Hz Gamma waves offline via Web Audio API.',
    accentText: 'text-brand-teal',
    accentBg: 'bg-brand-teal/15',
    hoverBorder: 'hover:border-brand-teal/45',
  },
  {
    icon: Flame,
    title: 'Streaks & Achievements',
    desc: 'Build daily focus streaks, earn progression XP, and unlock milestones verified locally without manipulative loops.',
    accentText: 'text-amber-500',
    accentBg: 'bg-amber-500/15',
    hoverBorder: 'hover:border-amber-500/45',
  },
  {
    icon: LayoutGrid,
    title: 'Customizable Dashboard',
    desc: 'Reorder widgets with drag-and-drop, toggle visibility, resize sections, or switch between Focus and Minimal presets.',
    accentText: 'text-brand-cyan',
    accentBg: 'bg-brand-cyan/15',
    hoverBorder: 'hover:border-brand-cyan/45',
  },
  {
    icon: Puzzle,
    title: 'Chrome Extension (MV3)',
    desc: 'Compact popup timer control center with Manifest V3 background alarms and zero-telemetry domain shielding.',
    accentText: 'text-brand-indigo',
    accentBg: 'bg-brand-indigo/15',
    hoverBorder: 'hover:border-brand-indigo/45',
  },
] as const;

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [selectedDemoSound, setSelectedDemoSound] = useState<'rain' | 'binaural' | 'brown'>('rain');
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

  const handleInstallAppClick = async () => {
    if (deferredPrompt) {
      const outcome = await handleTriggerNativeInstall();
      if (outcome === 'accepted') return;
    }
    setInstallModalTab('pwa');
  };

  const handleToggleDemoSound = (sound: 'rain' | 'binaural' | 'brown') => {
    setSelectedDemoSound(sound);
    if (demoPlaying) {
      audioEngine.stopAll();
      setDemoPlaying(false);
    } else {
      if (sound === 'rain') audioEngine.applyPreset(MIX_PRESETS[0]);
      else if (sound === 'binaural') audioEngine.applyPreset(MIX_PRESETS[1]);
      else audioEngine.applyPreset(MIX_PRESETS[3]);
      setDemoPlaying(true);
    }
  };

  return (
    <div
      id="top"
      className="relative min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans overflow-x-clip transition-colors duration-200"
    >
      {/* Subtle Ambient Lighting Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="animate-ambient-a absolute -top-40 left-1/4 w-[700px] h-[700px] rounded-full bg-brand-indigo/12 blur-[160px]" />
        <div className="animate-ambient-b absolute top-1/3 -right-32 w-[620px] h-[620px] rounded-full bg-brand-emerald/12 blur-[170px]" />
        <div className="absolute bottom-10 left-1/3 w-[560px] h-[380px] rounded-full bg-brand-violet/10 blur-[180px]" />
      </div>

      <PublicNavbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnterApp={onEnterApp}
        onOpenModal={(tab) => setModalTab(tab)}
        onOpenContact={() => setShowContact(true)}
      />

      {/* 1. Hero Section */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-16 sm:pt-20 pb-16 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="animate-hero-1 inline-flex items-center gap-2 rounded-full border border-brand-indigo/35 bg-brand-indigo/10 px-4 py-1.5 text-xs font-semibold text-brand-indigo">
            <Sparkles size={14} /> Offline-First &middot; Zero Telemetry &middot; Local-Only Platform
          </div>

          <h1 className="animate-hero-2 font-serif text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight text-[var(--foreground)] leading-[1.08]">
            Make time for what matters. Less distraction. More progress.
          </h1>

          <p className="animate-hero-3 mx-auto max-w-2xl text-base sm:text-lg text-[var(--foreground-secondary)] leading-relaxed font-normal">
            FocusFlow brings together structured focus sessions, task planning, distraction shielding,
            procedural ambient audio, and evidence-based productivity insights into a single unified workspace.
          </p>

          <div className="animate-hero-4 flex flex-wrap items-center justify-center gap-3 pt-3">
            <Button
              variant="gradient"
              onClick={onEnterApp}
              className="w-full sm:w-auto h-12 px-6 text-sm font-semibold shadow-glow-indigo"
            >
              Start Using FocusFlow <ArrowRight size={16} />
            </Button>
            <Button
              variant="subtle"
              onClick={() => void handleInstallAppClick()}
              className="w-full sm:w-auto h-12 px-5 text-sm font-medium"
            >
              <Download size={15} /> {isStandaloneInstalled ? 'App Installed' : 'Install App'}
            </Button>
            <Button
              variant="subtle"
              onClick={() => setInstallModalTab('extension')}
              className="w-full sm:w-auto h-12 px-5 text-sm font-medium"
            >
              <Puzzle size={15} /> Browser Extension
            </Button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] hover:bg-[var(--hover-surface)] transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
            >
              <Github size={15} /> View Source
            </a>
          </div>
        </div>

        {/* Live Workspace Timer Preview */}
        <div className="animate-hero-5">
          <HeroWorkspacePreview onEnterApp={onEnterApp} />
        </div>

        {/* Live Audio Interactive Demo Box */}
        <ScrollReveal delayMs={100}>
          <div
            id="focus-experience"
            className="relative mx-auto max-w-3xl mt-8 scroll-mt-24 rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 shadow-[var(--shadow-panel)] space-y-4 text-left"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                  Live Procedural Sound Synthesis
                </span>
                <h3 className="font-serif text-lg text-[var(--foreground)] mt-0.5">
                  Test ambient background audio right now
                </h3>
              </div>
              <Button
                variant={demoPlaying ? 'amber' : 'primary'}
                onClick={() => handleToggleDemoSound(selectedDemoSound)}
                className="text-xs shrink-0 py-2 px-4 shadow-sm"
              >
                <Volume2 size={14} className={demoPlaying ? 'animate-pulse' : ''} />
                {demoPlaying ? 'Mute Sound' : 'Play Audio Demo'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-[var(--foreground-secondary)] mr-2">Preset soundscapes:</span>
              <Chip
                active={selectedDemoSound === 'rain'}
                onClick={() => handleToggleDemoSound('rain')}
              >
                Rain &amp; Soft Thunder
              </Chip>
              <Chip
                active={selectedDemoSound === 'binaural'}
                onClick={() => handleToggleDemoSound('binaural')}
              >
                40Hz Gamma Binaural
              </Chip>
              <Chip
                active={selectedDemoSound === 'brown'}
                onClick={() => handleToggleDemoSound('brown')}
              >
                Brown Noise Masking
              </Chip>
            </div>

            <p className="text-[11px] text-[var(--foreground-secondary)] leading-relaxed pt-1">
              Synthesized dynamically in real-time via the Web Audio API. Zero streaming data, zero network requests, completely offline.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* 1b. Verifiable Architecture Metrics Strip */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-8">
        <ScrollReveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: 4, suffix: '', label: 'Focus Timer Presets', sub: '15m, 25m, 50m & 90m' },
              { value: 5, suffix: '', label: 'Ambient Sound Engines', sub: 'Real-time Web Audio API' },
              { value: 7, suffix: '', label: 'Dashboard Widgets', sub: 'Drag-and-drop & presets' },
              { value: 0, suffix: '', label: 'External Trackers', sub: 'Local-first & zero telemetry' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 px-5 py-4 text-center sm:text-left transition-colors hover:border-[var(--border-hover)]"
              >
                <div className="font-serif text-3xl text-[var(--primary)]">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-xs font-semibold text-[var(--foreground)] mt-1">{stat.label}</div>
                <div className="text-[11px] text-[var(--foreground-secondary)]">{stat.sub}</div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 2. Animated Product Showcase Section */}
      <section id="showcase" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <ScrollReveal>
          <LandingProductShowcase onEnterApp={onEnterApp} />
        </ScrollReveal>
      </section>

      {/* 3. Interactive Walkthrough Section (How It Works) */}
      <section id="walkthrough" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <ScrollReveal>
          <InteractiveWalkthrough onStartWorkspace={onEnterApp} />
        </ScrollReveal>
      </section>

      {/* 4. Product Overview & Pillars (9 Real Implemented Features) */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-indigo">
              All-In-One Ecosystem
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
              Everything you need to get into your flow.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--foreground-secondary)]">
              Stop juggling disconnected apps for timers, to-do lists, ambient noise, website blockers, and focus logs.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {FEATURE_CARDS.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <ScrollReveal key={feature.title} delayMs={(idx % 3) * 70}>
                <Card
                  className={`group h-full p-7 space-y-3.5 border-[var(--border)] ${feature.hoverBorder} transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-panel)]`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${feature.accentBg} ${feature.accentText} mb-2 shadow-sm transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="font-serif text-xl text-[var(--foreground)]">{feature.title}</h3>
                  <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                    {feature.desc}
                  </p>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* 5. Product Ecosystem (Web vs Extension) */}
      <section id="ecosystem" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <ScrollReveal>
          <Card className="p-8 sm:p-12 border-[var(--border)] shadow-[var(--shadow-panel)] space-y-8">
            <div className="max-w-2xl mx-auto text-center space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-cyan">
                Seamless Integration
              </span>
              <h2 className="font-serif text-3xl text-[var(--foreground)]">
                Web Workspace &amp; Chrome Extension
              </h2>
              <p className="text-xs sm:text-sm text-[var(--foreground-secondary)]">
                Two interfaces powered by the exact same local state and storage engine.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)]/70 p-6 space-y-3 transition-colors hover:border-[var(--border-hover)]">
                <h3 className="font-serif text-xl text-[var(--foreground)]">FocusFlow Web Workspace</h3>
                <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                  The comprehensive command center for planning your daily focus blocks, managing task checklists, reviewing 10-week analytics, mixing ambient sounds, and customizing your dashboard.
                </p>
                <div className="flex items-center gap-2 text-xs text-[var(--primary)] font-medium pt-2">
                  <CheckCircle2 size={16} /> Accessible from any browser, installable as a standalone PWA.
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)]/70 p-6 space-y-3 transition-colors hover:border-[var(--border-hover)]">
                <h3 className="font-serif text-xl text-[var(--foreground)]">
                  FocusFlow Chrome Extension (MV3)
                </h3>
                <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                  A compact popup control center that enforces website distraction blocking, syncs timer state with your web workspace, and wakes up background alarms when sessions end.
                </p>
                <div className="flex items-center gap-2 text-xs text-brand-cyan font-medium pt-2">
                  <CheckCircle2 size={16} /> Native Manifest V3 background service worker with zero telemetry.
                </div>
              </div>
            </div>
          </Card>
        </ScrollReveal>
      </section>

      {/* 6. Your FocusFlow. Your Way. Access Section */}
      <section id="get-focusflow" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              Access &amp; Downloads
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
              Your FocusFlow. Your Way.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)]">
              Use FocusFlow in your browser, install it on your device, or explore the source code.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          <ScrollReveal delayMs={0}>
            <Card className="h-full p-6 flex flex-col justify-between space-y-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-hover)]">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--primary)]">
                  <Globe size={20} />
                </div>
                <h3 className="font-serif text-lg text-[var(--foreground)]">Web App</h3>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  No installation required. Runs directly in your browser with local-first persistence.
                </p>
              </div>
              <Button variant="primary" onClick={onEnterApp} className="w-full text-xs py-2">
                Open FocusFlow <ArrowRight size={13} />
              </Button>
            </Card>
          </ScrollReveal>

          <ScrollReveal delayMs={70}>
            <Card className="h-full p-6 flex flex-col justify-between space-y-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-hover)]">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-indigo/15 text-brand-indigo">
                  <Laptop size={20} />
                </div>
                <h3 className="font-serif text-lg text-[var(--foreground)]">Desktop &amp; Mobile App</h3>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  Install FocusFlow as a PWA-powered experience for quick offline access from your device.
                </p>
              </div>
              <Button
                variant="subtle"
                onClick={() => void handleInstallAppClick()}
                className="w-full text-xs py-2"
              >
                <Download size={13} /> {isStandaloneInstalled ? 'Installed on Device' : 'Install FocusFlow'}
              </Button>
            </Card>
          </ScrollReveal>

          <ScrollReveal delayMs={140}>
            <Card className="h-full p-6 flex flex-col justify-between space-y-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-hover)]">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-cyan/15 text-brand-cyan">
                  <Puzzle size={20} />
                </div>
                <h3 className="font-serif text-lg text-[var(--foreground)]">Browser Extension</h3>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  Add FocusFlow to Chrome for quick timer access and Manifest V3 website distraction blocking.
                </p>
              </div>
              <Button
                variant="subtle"
                onClick={() => setInstallModalTab('extension')}
                className="w-full text-xs py-2"
              >
                <Puzzle size={13} /> Get Browser Extension
              </Button>
            </Card>
          </ScrollReveal>

          <ScrollReveal delayMs={210}>
            <Card className="h-full p-6 flex flex-col justify-between space-y-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-hover)]">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--background-secondary)] text-[var(--foreground)] border border-[var(--border)]">
                  <Github size={20} />
                </div>
                <h3 className="font-serif text-lg text-[var(--foreground)]">Open Source</h3>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  Explore the source code, report issues, and contribute to FocusFlow on GitHub.
                </p>
              </div>
              <div className="space-y-2">
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors"
                >
                  <Github size={13} /> View Source Code <ExternalLink size={11} />
                </a>
                <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)] px-1">
                  <a
                    href={GITHUB_ISSUES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--primary)] hover:underline"
                  >
                    Report a bug
                  </a>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--primary)] hover:underline"
                  >
                    Contribute
                  </a>
                </div>
              </div>
            </Card>
          </ScrollReveal>
        </div>
      </section>

      {/* 7. Call To Action Footer Banner */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-16 text-center">
        <ScrollReveal>
          <div className="rounded-3xl border border-brand-indigo/30 bg-gradient-to-br from-brand-indigo/12 via-[var(--surface)] to-brand-emerald/10 p-10 sm:p-14 shadow-[var(--shadow-panel)] space-y-6">
            <h2 className="font-serif text-3xl sm:text-5xl text-[var(--foreground)]">
              Ready to reclaim your concentration?
            </h2>
            <p className="text-sm sm:text-base text-[var(--foreground-secondary)] max-w-xl mx-auto leading-relaxed">
              No forced accounts. No tracking. Completely free and runs offline on your machine.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button variant="gradient" onClick={onEnterApp} className="px-8 py-3.5 text-sm font-semibold shadow-glow-indigo">
                Launch Web Workspace <ArrowRight size={15} />
              </Button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 8. Comprehensive Footer */}
      <PublicFooter
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnterApp={onEnterApp}
        onOpenModal={(tab) => setModalTab(tab)}
        onOpenContact={() => setShowContact(true)}
      />

      {/* Modals */}
      {modalTab && <PublicPagesModal initialTab={modalTab} onClose={() => setModalTab(null)} />}
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
      <InstallAccessModal
        open={installModalTab !== null}
        initialTab={installModalTab ?? 'pwa'}
        deferredPrompt={deferredPrompt}
        isStandaloneInstalled={isStandaloneInstalled}
        onTriggerNativeInstall={handleTriggerNativeInstall}
        onEnterApp={onEnterApp}
        onClose={() => setInstallModalTab(null)}
      />
    </div>
  );
}
