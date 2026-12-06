import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Coffee,
  Headphones,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button, Card, cx } from '../ui/primitives';

export function InteractiveWalkthrough({ onStartWorkspace }: { onStartWorkspace: () => void }) {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      num: '01',
      title: 'Capture Actionable Tasks',
      tagline: 'Break large goals into clear, manageable steps.',
      icon: CheckSquare,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            In FocusFlow, you capture discrete action items with priorities, due dates, tags, and
            subtask checklists so you always know what to work on next.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--foreground)]">
                Draft Product Architecture
              </span>
              <span className="rounded-md border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-mono text-[var(--gold)]">
                High &bull; 50m
              </span>
            </div>
            <div className="space-y-1 pl-2.5 border-l border-[var(--border)] text-[11px] text-[var(--foreground-muted)]">
              <div>&bull; Review task breakdown checklist</div>
              <div>&bull; Set target completion window</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '02',
      title: 'Plan Your Focus Blocks',
      tagline: 'Set a daily goal and organize your schedule.',
      icon: Calendar,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Set your daily focus target (for example, 120 minutes) and organize your planned blocks
            in one calm workspace.
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-center">
              <div className="text-[10px] text-[var(--foreground-muted)] uppercase">Daily Goal</div>
              <div className="text-lg font-mono font-semibold text-[var(--foreground)] mt-1">
                2h 00m
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-center">
              <div className="text-[10px] text-[var(--foreground-muted)] uppercase">Preset</div>
              <div className="text-lg font-mono font-semibold text-[var(--gold)] mt-1">
                Pomodoro
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '03',
      title: 'Select Session Preset',
      tagline: '15m Sprint, 25m Pomodoro, 45m Flow, or 90m Ultradian.',
      icon: Clock,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Choose a rhythm suited to your energy, or launch a session directly from a task to carry
            your objective into the timer.
          </p>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            {['15m', '25m', '45m', '90m'].map((preset, idx) => (
              <div
                key={preset}
                className={cx(
                  'rounded-lg p-2 border font-mono',
                  idx === 1
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)] font-semibold'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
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
      title: 'Synthesize Ambient Audio',
      tagline: 'Offline Web Audio soundscapes and custom mixes.',
      icon: Headphones,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Layer nature sounds, instrumental loops, and brown or pink noise simultaneously using
            procedural Web Audio synthesis that works offline.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs space-y-1.5">
            <div className="flex justify-between text-[var(--foreground-secondary)]">
              <span>Gentle Rain</span>
              <span className="text-[var(--gold)] font-mono">65%</span>
            </div>
            <div className="flex justify-between text-[var(--foreground-secondary)]">
              <span>Brown Noise</span>
              <span className="text-[var(--gold)] font-mono">40%</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '05',
      title: 'Shield Distractions in Zen Mode',
      tagline: 'Stay on track with domain rules and a scratchpad.',
      icon: Shield,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            The FocusFlow Chrome Extension shields configured distracting domains during active
            sessions, while the scratchpad lets you park fleeting thoughts without switching tabs.
          </p>
          <div className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3 text-xs text-[var(--foreground)]">
            <strong>Gentle Intervention:</strong> Stay focused on your current objective or grant a
            short temporary exception.
          </div>
        </div>
      ),
    },
    {
      num: '06',
      title: 'Structured Breaks & Breathing',
      tagline: 'Automatic break transitions and box breathing cues.',
      icon: Coffee,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            When your focus timer completes, transition into a short or long break with optional
            4-4-4-4 box breathing guidance.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-center text-xs">
            <span className="text-[var(--foreground-muted)]">Box Breathing Cycle</span>
            <div className="text-[var(--gold)] font-semibold mt-0.5">
              Inhale (4s) &bull; Hold (4s) &bull; Exhale (4s) &bull; Rest (4s)
            </div>
          </div>
        </div>
      ),
    },
    {
      num: '07',
      title: 'Earn XP & Track Streaks',
      tagline: 'Verified progress from real completed sessions.',
      icon: CheckCircle2,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Completed sessions record actual focused minutes, update your daily streak, and award XP
            toward unlockable achievements.
          </p>
          <div className="flex items-center justify-between rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3 text-xs">
            <span className="text-[var(--gold)] font-semibold">Session Logged</span>
            <span className="text-[var(--foreground-secondary)]">XP &amp; Streak Updated</span>
          </div>
        </div>
      ),
    },
    {
      num: '08',
      title: 'Inspect Focus History & Analytics',
      tagline: 'Charts, heatmaps, and CSV/JSON exports.',
      icon: TrendingUp,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Review searchable session logs, weekly and monthly charts, and consistency heatmaps
            computed from your real history, with JSON and CSV export anytime.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs space-y-1">
            <div className="text-[var(--foreground)] font-medium">Local-First &amp; Exportable</div>
            <div className="text-[var(--foreground-muted)] text-[11px]">
              All metrics are calculated directly from your stored session records.
            </div>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[activeStep];
  const Icon = current.icon;

  return (
    <Card className="p-6 sm:p-8 border-[var(--border)] bg-[var(--surface)] space-y-6">
      {/* Header & Step Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)] flex items-center gap-1.5">
            <Sparkles size={14} /> Step-by-Step Experience
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)] mt-1">
            Interactive Workspace Tour
          </h3>
        </div>

        {/* Step indicator pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setActiveStep(idx)}
              aria-label={`Step ${s.num}: ${s.title}`}
              className={cx(
                'h-7 w-7 rounded-lg text-xs font-mono font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]',
                idx === activeStep
                  ? 'bg-[var(--gold)] text-[var(--gold-foreground)]'
                  : 'border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:border-[var(--border-hover)]',
              )}
            >
              {s.num}
            </button>
          ))}
        </div>
      </div>

      {/* Main Walkthrough Card Visual */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-6 sm:p-8 min-h-[210px]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[var(--gold)] font-bold">
                STEP {current.num}
              </span>
              <span className="text-[var(--foreground-muted)]">&bull;</span>
              <span className="text-xs text-[var(--foreground-secondary)]">{current.tagline}</span>
            </div>
            <h4 className="font-serif text-2xl text-[var(--foreground)]">{current.title}</h4>
            <div className="pt-2">{current.content}</div>
          </div>

          <div className="flex items-center justify-center p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:w-64 shrink-0">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                <Icon size={26} />
              </div>
              <div className="text-xs font-semibold text-[var(--foreground)]">{current.title}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between pt-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
          disabled={activeStep === 0}
        >
          <ArrowLeft size={13} /> Previous Step
        </Button>

        <div className="flex items-center gap-2">
          {activeStep === steps.length - 1 ? (
            <Button variant="gold" size="sm" onClick={onStartWorkspace}>
              Start Focusing in Workspace <ArrowRight size={13} />
            </Button>
          ) : (
            <Button
              variant="gold"
              size="sm"
              onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
            >
              Next Step ({activeStep + 2}/{steps.length}) <ArrowRight size={13} />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
