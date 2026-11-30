import { useState } from 'react';
import {
  Shield,
  Headphones,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  CalendarCheck,
  Volume2,
  Download,
} from 'lucide-react';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { Button, Card, cx } from '../../components/ui';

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
    <div className="min-h-screen bg-ink-950 text-ink-100 font-sans selection:bg-focus selection:text-ink-950">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="font-serif text-2xl tracking-tight text-ink-100">
              Focus<span className="text-focus font-sans font-bold">Flow</span>
            </div>
            <span className="rounded-full bg-focus/15 px-2 py-0.5 text-[10px] font-semibold text-focus">
              Web & Extension
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/uiaryanyadav1109-dev/FocusFlow"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-xs text-ink-400 hover:text-ink-100 transition-colors"
            >
              GitHub
            </a>
            <Button variant="primary" onClick={onEnterApp} className="text-xs px-4 py-2">
              Open Workspace <ArrowRight size={13} />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-6xl px-6 pt-16 pb-20 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-focus/40 bg-focus/10 px-3.5 py-1 text-xs font-semibold text-focus">
            <Sparkles size={13} /> Offline-First &middot; Zero Cloud Telemetry &middot; Local-Only
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-medium tracking-tight text-ink-100 leading-[1.12]">
            Where intentional focus meets calm acoustic isolation.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-ink-300 leading-relaxed">
            A minimalist, science-backed productivity workspace and companion Chrome Extension. Set your objective,
            mask distractions with synthesized soundscapes, and get gentle check-ins when you drift.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Button variant="primary" onClick={onEnterApp} className="w-full sm:w-auto px-6 py-3 text-sm font-semibold">
              Launch Web Workspace <ArrowRight size={15} />
            </Button>
            <a
              href="dashboard.html"
              onClick={(e) => {
                e.preventDefault();
                onEnterApp();
              }}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-5 py-3 text-sm font-medium text-ink-200 hover:border-ink-600 hover:text-ink-100 transition-colors"
            >
              <Download size={15} /> Get Chrome Extension
            </a>
          </div>
        </div>

        {/* Live Audio Interactive Demo Box */}
        <div className="mx-auto max-w-2xl mt-12 rounded-2xl border border-ink-800 bg-ink-900/80 p-5 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-left">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-focus">
                <Volume2 size={13} /> Interactive Audio Test
              </div>
              <div className="text-sm font-medium text-ink-100">Experience Real Procedural Sound Synthesis</div>
              <div className="text-[11px] text-ink-400">Zero audio assets downloaded. Synthesized via Web Audio API.</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleDemoSound('rain')}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors',
                  selectedDemoSound === 'rain' && demoPlaying
                    ? 'border-focus bg-focus/20 text-focus'
                    : 'border-ink-700 text-ink-300 hover:text-ink-100',
                )}
              >
                Rainfall
              </button>
              <button
                type="button"
                onClick={() => handleToggleDemoSound('binaural')}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors',
                  selectedDemoSound === 'binaural' && demoPlaying
                    ? 'border-focus bg-focus/20 text-focus'
                    : 'border-ink-700 text-ink-300 hover:text-ink-100',
                )}
              >
                40Hz Beats
              </button>
              <button
                type="button"
                onClick={() => handleToggleDemoSound('brown')}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors',
                  selectedDemoSound === 'brown' && demoPlaying
                    ? 'border-focus bg-focus/20 text-focus'
                    : 'border-ink-700 text-ink-300 hover:text-ink-100',
                )}
              >
                Brown Noise
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles Grid */}
      <section className="mx-auto max-w-6xl px-6 py-16 border-t border-ink-800/80">
        <div className="text-center max-w-xl mx-auto space-y-2 mb-12">
          <div className="text-xs font-semibold uppercase tracking-wider text-focus">Designed for Flow</div>
          <h2 className="font-serif text-3xl text-ink-100">Productivity without the dopamine trap.</h2>
          <p className="text-xs text-ink-400">
            Most productivity tools distract you with notifications and fake achievements. FocusFlow stays out of your way.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-focus/15 text-focus">
              <Shield size={20} />
            </div>
            <h3 className="font-semibold text-lg text-ink-100">Gentle Distraction Shielding</h3>
            <p className="text-xs text-ink-400 leading-relaxed">
              When visiting impulse websites during deep work, FocusFlow presents a mindful Shadow DOM intervention
              dialog asking if visiting supports your objective. No permanent lockouts, no punishment.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-focus/15 text-focus">
              <Headphones size={20} />
            </div>
            <h3 className="font-semibold text-lg text-ink-100">Multi-Track Sound Mixer</h3>
            <p className="text-xs text-ink-400 leading-relaxed">
              Synthesize continuous rain, rhythmic ocean surf, pink noise, deep brown rumbling, and 40Hz Gamma binaural
              beats offline. Mix multiple sound sources with independent volume sliders.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-focus/15 text-focus">
              <CalendarCheck size={20} />
            </div>
            <h3 className="font-semibold text-lg text-ink-100">Focus Planning & Consistency</h3>
            <p className="text-xs text-ink-400 leading-relaxed">
              Map out daily focus blocks, review 10-week consistency heatmaps, and discover open focus windows between
              commitments using optional Google Calendar gap detection.
            </p>
          </Card>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="mx-auto max-w-6xl px-6 py-16 border-t border-ink-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-focus">Dual-Surface Architecture</div>
            <h2 className="font-serif text-3xl sm:text-4xl text-ink-100">
              Web app for deep planning. Extension for active defense.
            </h2>
            <p className="text-sm text-ink-300 leading-relaxed">
              Use the full-screen web workspace for daily planning, deep audio mixing, timeline review, and weekly
              productivity briefs. Install the companion extension to inject seamless distraction check-ins across any tab.
            </p>
            <ul className="space-y-2.5 text-xs text-ink-300 pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-focus" /> 100% offline-first storage via IndexedDB & chrome.storage
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-focus" /> Zero external server dependencies or cloud surveillance
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-focus" /> Instant pause, break extensions, and distraction scratchpad
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-ink-800 bg-ink-900 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between text-xs text-ink-400 border-b border-ink-800 pb-3">
              <span>Local Privacy Guarantee</span>
              <span className="text-focus font-medium">Manifest V3 + Web Standards</span>
            </div>
            <div className="space-y-3 font-mono text-xs text-ink-300">
              <div className="flex justify-between py-1 border-b border-ink-850">
                <span className="text-ink-400">Telemetry:</span>
                <span className="text-focus">0 requests (Disabled)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-ink-850">
                <span className="text-ink-400">Audio Assets:</span>
                <span className="text-focus">0 bytes (Web Audio Synth)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-ink-850">
                <span className="text-ink-400">Data Storage:</span>
                <span className="text-focus">Client-Side IndexedDB</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-ink-400">Account Requirement:</span>
                <span className="text-focus">Optional (Use Instantly)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="border-t border-ink-800/80 bg-ink-950 py-12 text-center text-xs text-ink-400">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-serif text-lg text-ink-200">
            Focus<span className="text-focus font-sans font-bold">Flow</span>
          </div>
          <div>Built with TypeScript, React, Tailwind CSS & Web Audio API.</div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={onEnterApp} className="text-focus hover:underline">
              Enter Workspace &rarr;
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
