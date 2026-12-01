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
} from 'lucide-react';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { Button, Card, Chip } from '../../components/ui';
import { PublicPagesModal } from '../../components/PublicPagesModal';
import { InteractiveWalkthrough } from '../../components/InteractiveWalkthrough';
import { ContactModal } from '../../components/ContactModal';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicNavbar } from '../../components/PublicNavbar';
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
    <div id="top" className="relative min-h-screen bg-ink-950 text-ink-100 font-sans overflow-x-clip">
      {/* Ambient Lighting Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 w-[750px] h-[750px] rounded-full bg-brand-indigo/15 blur-[160px]" />
        <div className="absolute top-1/3 -right-32 w-[650px] h-[650px] rounded-full bg-brand-emerald/15 blur-[170px]" />
        <div className="absolute bottom-10 left-1/3 w-[600px] h-[400px] rounded-full bg-brand-violet/10 blur-[180px]" />
      </div>

      <PublicNavbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onEnterApp={onEnterApp}
        onOpenModal={(tab) => setModalTab(tab)}
        onOpenContact={() => setShowContact(true)}
      />

      {/* 1. Hero Section */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-20 pb-20 text-center">
        <div className="mx-auto max-w-3xl space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-indigo/40 bg-brand-indigo/10 px-4 py-1.5 text-xs font-semibold text-brand-indigo shadow-glow-indigo">
            <Sparkles size={14} /> Offline-First &middot; Zero Telemetry &middot; Local-Only Platform
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight text-white leading-[1.08]">
            Make time for what matters. Less distraction. More progress.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-ink-300 leading-relaxed font-normal">
            FocusFlow brings together structured focus sessions, task planning, distraction shielding,
            procedural ambient audio, and evidence-based productivity insights into a single unified workspace.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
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

        {/* Live Audio Interactive Demo Box */}
        <div id="focus-experience" className="relative mx-auto max-w-2xl mt-14 scroll-mt-24 rounded-3xl glass-panel p-6 shadow-glass space-y-4 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-emerald">
                Live Procedural Sound Synthesis
              </span>
              <h3 className="font-serif text-lg text-white mt-0.5">Test ambient background audio right now</h3>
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
            <span className="text-xs text-ink-400 mr-2">Preset soundscapes:</span>
            <Chip
              active={selectedDemoSound === 'rain'}
              onClick={() => handleToggleDemoSound('rain')}
            >
              Rain & Soft Thunder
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

          <p className="text-[11px] text-ink-400 leading-relaxed pt-1">
            Synthesized dynamically in real-time via the Web Audio API. Zero streaming data, zero network requests, completely offline.
          </p>
        </div>
      </section>

      {/* 2. Interactive Walkthrough Section */}
      <section id="walkthrough" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <InteractiveWalkthrough onStartWorkspace={onEnterApp} />
      </section>

      {/* 3. Product Overview & Pillars */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-indigo">
            All-In-One Ecosystem
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-white">
            Everything you need to get into your flow.
          </h2>
          <p className="text-xs text-ink-400">
            Stop juggling 5 disconnected apps for timers, to-do lists, ambient noise, blockers, and logs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-emerald/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-emerald/15 text-brand-emerald mb-2 shadow-sm">
              <Clock size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Focus Timer & Zen Mode</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Sprint (15m), Pomodoro (25m), Deep Flow (50m), or Ultradian (90m). Full-screen immersive Zen Mode with box breathing and distraction scratchpad.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-indigo/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-indigo/15 text-brand-indigo mb-2 shadow-sm">
              <CheckSquare size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Task Management & Subtasks</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Capture objectives with priorities, due dates, and checklist subtasks. Launch focus sessions directly with associated tasks.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-teal/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-teal/15 text-brand-teal mb-2 shadow-sm">
              <Headphones size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Multi-Track Sound Mixer</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Synthesize and mix Rain, Ocean surf, Pink noise, Brown noise, and 40Hz Gamma waves simultaneously with master compression.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-rose/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-rose/15 text-brand-rose mb-2 shadow-sm">
              <Shield size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Website Distraction Shield</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Configurable blocklists, preset packs, and temporary exception windows enforced natively via the companion Chrome Extension.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-violet/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-violet/15 text-brand-violet mb-2 shadow-sm">
              <BarChart3 size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">10-Week Consistency Map</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              GitHub-style activity heatmaps, daily timelines, weekly briefs, and peak productivity hour detection using real stored data.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-amber-400/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400 mb-2 shadow-sm">
              <Flame size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">XP Ledger & Achievements</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Earn progression XP and unlock milestones without manipulative casino loops or fake badges. Everything is verified locally.
            </p>
          </Card>
        </div>
      </section>

      {/* 4. Product Ecosystem (Web vs Extension) */}
      <section id="ecosystem" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <Card className="p-8 sm:p-12 glass-panel border-white/10 space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-cyan">
              Seamless Integration
            </span>
            <h2 className="font-serif text-3xl text-white">Web Workspace &amp; Chrome Extension</h2>
            <p className="text-xs text-ink-400">
              Two powerful interfaces powered by the exact same local state and storage engine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            <div className="rounded-2xl border border-white/5 bg-ink-900/60 p-6 space-y-3">
              <h3 className="font-serif text-xl text-white">FocusFlow Web Workspace</h3>
              <p className="text-xs text-ink-300 leading-relaxed">
                The comprehensive command center for planning your daily focus blocks, managing task checklists, reviewing 10-week analytics, mixing ambient sounds, and managing focus profiles.
              </p>
              <div className="flex items-center gap-2 text-xs text-brand-emerald font-medium pt-2">
                <CheckCircle2 size={16} /> Accessible from any browser, installable as a standalone PWA.
              </div>
            </div>

            <div className="rounded-2xl border border-white/5 bg-ink-900/60 p-6 space-y-3">
              <h3 className="font-serif text-xl text-white">FocusFlow Chrome Extension (MV3)</h3>
              <p className="text-xs text-ink-300 leading-relaxed">
                A compact popup control center that enforces website distraction blocking, syncs timer state with your web workspace, and wakes up background alarms when sessions end.
              </p>
              <div className="flex items-center gap-2 text-xs text-brand-cyan font-medium pt-2">
                <CheckCircle2 size={16} /> Native Manifest V3 background service worker with zero telemetry.
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* 4b. Your FocusFlow. Your Way. Access Section */}
      <section id="get-focusflow" className="relative z-10 mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          <Card className="p-6 flex flex-col justify-between space-y-4">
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

          <Card className="p-6 flex flex-col justify-between space-y-4">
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

          <Card className="p-6 flex flex-col justify-between space-y-4">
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

          <Card className="p-6 flex flex-col justify-between space-y-4">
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
        </div>
      </section>

      {/* 5. Call To Action Footer Banner */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-16 text-center">
        <div className="rounded-3xl border border-brand-indigo/30 bg-gradient-to-br from-brand-indigo/15 via-ink-900 to-brand-emerald/10 p-10 sm:p-14 shadow-2xl space-y-6">
          <h2 className="font-serif text-3xl sm:text-5xl text-white">
            Ready to reclaim your concentration?
          </h2>
          <p className="text-sm sm:text-base text-ink-300 max-w-xl mx-auto leading-relaxed">
            No forced accounts. No tracking. Completely free and runs offline on your machine.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button variant="gradient" onClick={onEnterApp} className="px-8 py-3.5 text-sm font-semibold shadow-glow-indigo">
              Launch Web Workspace <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      </section>

      {/* 6. Comprehensive Footer */}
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
