import { useState } from 'react';
import {
  CheckSquare,
  Calendar,
  Clock,
  Headphones,
  Shield,
  Coffee,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { Card, Button, cx } from './ui';

export function InteractiveWalkthrough({ onStartWorkspace }: { onStartWorkspace: () => void }) {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      num: '01',
      title: 'Capture Actionable Tasks',
      tagline: 'Break large goals into bite-sized micro-objectives.',
      icon: CheckSquare,
      color: 'text-brand-amber',
      bgGlow: 'from-brand-amber/20 to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Overwhelming to-do lists cause procrastination. In FocusFlow, you capture clear, discrete action
            items with estimated durations (15m, 25m, 50m) and subtasks.
          </p>
          <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-200">
              <span className="font-semibold text-white">Draft Product Architecture</span>
              <span className="rounded bg-brand-amber/20 px-2 py-0.5 text-[10px] font-mono text-amber-300">High &bull; 50m</span>
            </div>
            <div className="space-y-1 pl-2 border-l border-white/10 text-[11px] text-ink-400">
              <div>&bull; Diagram PostgreSQL schema & RLS</div>
              <div>&bull; Map background worker alarm intervals</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '02',
      title: 'Plan Your Focus Blocks',
      tagline: 'Schedule realistic time windows before opening tabs.',
      icon: Calendar,
      color: 'text-[var(--primary)]',
      bgGlow: 'from-[var(--accent-soft)] to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Set your daily focus target (e.g. 120 minutes) and allocate planned focus blocks. FocusFlow detects
            free windows around your existing calendar commitments to prevent scheduling conflicts.
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3 text-center">
              <div className="text-[10px] text-ink-400 uppercase">Daily Goal</div>
              <div className="text-xl font-mono text-white mt-1">2h 00m</div>
            </div>
            <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3 text-center">
              <div className="text-[10px] text-ink-400 uppercase">Focus Blocks</div>
              <div className="text-xl font-mono text-[var(--primary)] mt-1">4 Sprints</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '03',
      title: 'Select Session Preset',
      tagline: '15m Sprint, 25m Pomodoro, 50m Flow, or 90m Ultradian.',
      icon: Clock,
      color: 'text-brand-emerald',
      bgGlow: 'from-brand-emerald/20 to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Choose a rhythm suited to your current energy. Launch directly from a planned task to carry your
            objective straight into the timer interface.
          </p>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            {['15m', '25m', '50m', '90m'].map((preset, idx) => (
              <div
                key={preset}
                className={cx(
                  'rounded-lg p-2 border',
                  idx === 1
                    ? 'border-brand-emerald bg-brand-emerald/15 text-white font-semibold'
                    : 'border-white/5 bg-ink-900/60 text-ink-400',
                )}
              >
                {preset}
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      num: '04',
      title: 'Synthesize Ambient Masking',
      tagline: 'Offline multi-track sound synthesis calms your environment.',
      icon: Headphones,
      color: 'text-[var(--primary)]',
      bgGlow: 'from-[var(--accent-soft)] to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Layer synthesized Rain, Ocean surf, Pink noise, and 40Hz Gamma binaural beats simultaneously.
            No streaming audio, zero data usage, and complete dynamics limiting to prevent ear fatigue.
          </p>
          <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3 text-xs space-y-1.5">
            <div className="flex justify-between text-ink-300">
              <span>Rain & Thunder</span>
              <span className="text-[var(--primary)] font-mono">75%</span>
            </div>
            <div className="flex justify-between text-ink-300">
              <span>Brown Noise Mask</span>
              <span className="text-[var(--primary)] font-mono">40%</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '05',
      title: 'Shield Distractions in Zen Mode',
      tagline: 'Intervene before mindless browsing takes over.',
      icon: Shield,
      color: 'text-[var(--primary)]',
      bgGlow: 'from-[var(--accent-soft)] to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            The paired Chrome Extension intercepts configured distracting domains during active sessions.
            Use the distraction scratchpad to park fleeting thoughts without losing flow state.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]">
            <strong>Gentle Intervention:</strong> &ldquo;You intended to work on Product Architecture. Resume focus or take a short break?&rdquo;
          </div>
        </div>
      ),
    },
    {
      num: '06',
      title: 'Structured Cognitive Breaks',
      tagline: '20-20-20 eye rest and box breathing guides.',
      icon: Coffee,
      color: 'text-amber-400',
      bgGlow: 'from-amber-400/20 to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            When your focus timer completes, FocusFlow transitions into a calming break. Guided 4-4-4-4 box
            breathing helps you downregulate stress before your next cognitive block.
          </p>
          <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3 text-center text-xs">
            <span className="text-ink-400">Box Breathing Cycle:</span>
            <div className="text-amber-300 font-semibold mt-0.5">Inhale (4s) &bull; Hold (4s) &bull; Exhale (4s) &bull; Rest (4s)</div>
          </div>
        </div>
      ),
    },
    {
      num: '07',
      title: 'Review & Earn Progress XP',
      tagline: 'Honest reflections and an append-only progression ledger.',
      icon: CheckCircle2,
      color: 'text-brand-emerald',
      bgGlow: 'from-brand-emerald/20 to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Reflect on whether you met your objective. Completed sessions record actual focused minutes,
            shielded distractions, and earn non-duplicable XP toward your focus rank.
          </p>
          <div className="flex items-center justify-between rounded-xl border border-brand-emerald/30 bg-brand-emerald/10 p-3 text-xs">
            <span className="text-brand-emerald font-semibold">+250 Focus XP Earned</span>
            <span className="text-ink-300">Level 4 Deep Work Seeker</span>
          </div>
        </div>
      ),
    },
    {
      num: '08',
      title: 'Inspect Consistency Trends',
      tagline: '10-week calendar heatmaps and evidence-based insights.',
      icon: TrendingUp,
      color: 'text-[var(--primary)]',
      bgGlow: 'from-[var(--accent-soft)] to-transparent',
      content: (
        <div className="space-y-3">
          <p className="text-xs text-ink-300 leading-relaxed">
            Understand your peak productivity hours and category distributions using real historical data.
            Export full versioned CSV or JSON reports at any time.
          </p>
          <div className="rounded-xl border border-white/5 bg-ink-900/80 p-3 text-xs space-y-1">
            <div className="text-white font-medium">Peak Window: 9:00 AM - 11:30 AM</div>
            <div className="text-ink-400 text-[11px]">84% average daily goal completion rate over past 14 days.</div>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[activeStep];
  const Icon = current.icon;

  return (
    <Card className="p-6 sm:p-8 glass-panel border-white/10 space-y-6">
      {/* Header & Step Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-emerald flex items-center gap-1.5">
            <Sparkles size={14} /> Step-by-Step Experience
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">How FocusFlow Works</h2>
        </div>

        {/* Step indicator pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setActiveStep(idx)}
              className={cx(
                'h-7 w-7 rounded-lg text-xs font-mono font-semibold transition-all duration-200',
                idx === activeStep
                  ? 'bg-brand-emerald text-ink-950 shadow-glow'
                  : 'bg-white/5 text-ink-400 hover:text-white hover:bg-white/10',
              )}
            >
              {s.num}
            </button>
          ))}
        </div>
      </div>

      {/* Main Walkthrough Card Visual */}
      <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-ink-900 to-ink-950 p-6 sm:p-8 overflow-hidden min-h-[220px]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-brand-emerald font-bold">STEP {current.num}</span>
              <span className="text-ink-500">&bull;</span>
              <span className="text-xs text-ink-400">{current.tagline}</span>
            </div>
            <h3 className="font-serif text-2xl text-white">{current.title}</h3>
            <div className="pt-2">{current.content}</div>
          </div>

          <div className="flex items-center justify-center p-6 rounded-2xl border border-white/5 bg-black/40 backdrop-blur-md md:w-64 shrink-0">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-white shadow-lg">
                <Icon size={28} className={current.color} />
              </div>
              <div className="text-xs font-semibold text-white">{current.title}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="subtle"
          onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
          disabled={activeStep === 0}
          className="text-xs py-2 px-3.5"
        >
          <ArrowLeft size={13} /> Previous Step
        </Button>

        <div className="flex items-center gap-2">
          {activeStep === steps.length - 1 ? (
            <Button variant="primary" onClick={onStartWorkspace} className="text-xs py-2 px-4 shadow-glow">
              Start Focusing in Workspace <ArrowRight size={13} />
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
              className="text-xs py-2 px-4"
            >
              Next Step ({activeStep + 2}/{steps.length}) <ArrowRight size={13} />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
