import { useState } from 'react';
import {
  Shield,
  Headphones,
  Sparkles,
  ArrowRight,
  CalendarCheck,
  Volume2,
  Download,
} from 'lucide-react';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { Button, Card, Chip } from '../../components/ui';

interface LandingPageProps {
  onEnterApp: () => void;
}

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [selectedDemoSound, setSelectedDemoSound] = useState<'rain' | 'binaural' | 'brown'>('rain');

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
    <div className="relative min-h-screen bg-ink-950 text-ink-100 font-sans selection:bg-brand-indigo/30 selection:text-white overflow-hidden">
      {/* Ambient Radial Lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] rounded-full bg-brand-indigo/15 blur-[150px]" />
        <div className="absolute top-1/3 -right-32 w-[600px] h-[600px] rounded-full bg-brand-emerald/15 blur-[160px]" />
      </div>

      {/* Floating Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow-indigo text-white font-bold text-base">
              F
            </div>
            <div className="font-serif text-2xl tracking-tight text-white">
              Focus<span className="text-brand-emerald font-sans font-bold">Flow</span>
            </div>
            <span className="rounded-full bg-brand-indigo/15 border border-brand-indigo/30 px-2.5 py-0.5 text-[10px] font-semibold text-brand-indigo">
              v1.2 SaaS
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com/uiaryanyadav1109-dev/FocusFlow"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-xs text-ink-400 hover:text-white transition-colors"
            >
              GitHub Source
            </a>
            <Button variant="primary" onClick={onEnterApp} className="text-xs px-4 py-2 shadow-glow">
              Launch Workspace <ArrowRight size={13} />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-20 pb-24 text-center">
        <div className="mx-auto max-w-3xl space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-indigo/40 bg-brand-indigo/10 px-4 py-1.5 text-xs font-semibold text-brand-indigo shadow-glow-indigo">
            <Sparkles size={14} /> Offline-First &middot; Zero Telemetry &middot; Local-Only Workspace
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight text-white leading-[1.08]">
            Where deep intentional focus meets calm acoustic isolation.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-ink-300 leading-relaxed font-normal">
            A minimalist productivity workspace and companion Chrome Extension. Set your objective,
            shield your cognitive flow with synthesized multi-track audio, and get gentle nudges when you drift.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
            <Button
              variant="gradient"
              onClick={onEnterApp}
              className="w-full sm:w-auto px-7 py-3.5 text-sm font-semibold shadow-glow-indigo"
            >
              Launch Web Workspace <ArrowRight size={16} />
            </Button>
            <a
              href="dashboard.html"
              onClick={(e) => {
                e.preventDefault();
                onEnterApp();
              }}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-medium text-white hover:bg-white/10 transition-colors backdrop-blur-md"
            >
              <Download size={15} /> Get Chrome Extension
            </a>
          </div>
        </div>

        {/* Live Audio Interactive Demo Box */}
        <div className="relative mx-auto max-w-2xl mt-14 rounded-3xl glass-panel p-6 shadow-glass space-y-4 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-emerald">
                Procedural Sound Synthesis
              </span>
              <h3 className="font-serif text-lg text-white mt-0.5">Test ambient background audio instantly</h3>
            </div>
            <Button
              variant={demoPlaying ? 'amber' : 'primary'}
              onClick={() => handleToggleDemoSound(selectedDemoSound)}
              className="text-xs shrink-0 py-2 px-4 shadow-sm"
            >
              <Volume2 size={14} className={demoPlaying ? 'animate-pulse' : ''} />
              {demoPlaying ? 'Mute Demo' : 'Play Synthesized Sound'}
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
            Generated entirely on your device via the Web Audio API without streaming data or network requests.
          </p>
        </div>

        {/* 3 Pillars Value Props Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 text-left">
          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-indigo/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-indigo/15 text-brand-indigo mb-2 shadow-sm">
              <Shield size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Intelligent Distraction Shield</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Gentle, moderate, and strict interventions that intercept impulse browsing before you lose
              concentration. Configurable blocklists and exception windows.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-emerald/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-emerald/15 text-brand-emerald mb-2 shadow-sm">
              <Headphones size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Multi-Track Ambient Mixer</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Mix synthesized rain, ocean surf, pink noise, brown noise, and gamma binaural beats simultaneously.
              Includes master volume, independent track gains, and dynamics compression.
            </p>
          </Card>

          <Card className="p-7 space-y-3.5 border-white/5 hover:border-brand-violet/40 transition-all">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-violet/15 text-brand-violet mb-2 shadow-sm">
              <CalendarCheck size={22} />
            </div>
            <h3 className="font-serif text-xl text-white">Daily Planning & Micro-Tasks</h3>
            <p className="text-xs text-ink-300 leading-relaxed">
              Schedule your day into bite-sized focus sprints, convert distraction scratchpad thoughts into
              action items, and track your focus consistency on the 10-week activity map.
            </p>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 bg-ink-950/80 py-10 text-center text-xs text-ink-400">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="font-serif text-base text-white">FocusFlow</div>
            <span>&middot; Privacy-First SaaS Platform</span>
          </div>
          <div>All application state stored locally in your browser.</div>
        </div>
      </footer>
    </div>
  );
}
