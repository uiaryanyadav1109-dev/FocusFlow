import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Clock,
  Headphones,
  Pause,
  Play,
  Puzzle,
  Shield,
  Sparkles,
  Wind,
} from 'lucide-react';
import { Ring } from '../ui/Ring';
import { Button, Card, cx } from '../ui/primitives';

const PRESETS = [
  { label: '15m Sprint', minutes: 15 },
  { label: '25m Pomodoro', minutes: 25 },
  { label: '50m Deep Flow', minutes: 50 },
  { label: '90m Ultradian', minutes: 90 },
] as const;

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HeroWorkspacePreview({ onEnterApp }: { onEnterApp: () => void }) {
  const [presetIdx, setPresetIdx] = useState(1); // 25m Pomodoro
  const totalSec = PRESETS[presetIdx].minutes * 60;
  const [remainingSec, setRemainingSec] = useState(24 * 60 + 42);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 1 ? prev - 1 : totalSec));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, totalSec]);

  const selectPreset = (idx: number) => {
    setPresetIdx(idx);
    setRemainingSec(PRESETS[idx].minutes * 60 - 18);
    setRunning(true);
  };

  const progress = 1 - remainingSec / totalSec;

  return (
    <div className="relative mx-auto max-w-3xl mt-12">
      {/* Subtle floating pills on desktop */}
      <div className="hidden md:flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--foreground)] shadow-[var(--shadow-card)] absolute -left-5 top-10 z-20 animate-float-gentle">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
        <Shield size={13} className="text-[var(--primary)]" />
        <span>Website Shield Armed</span>
      </div>

      <div
        className="hidden md:flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--foreground)] shadow-[var(--shadow-card)] absolute -right-5 bottom-12 z-20 animate-float-gentle"
        style={{ animationDelay: '1.2s' }}
      >
        <Headphones size={13} className="text-[var(--gold)]" />
        <span>Web Audio &middot; Offline</span>
      </div>

      <Card className="p-5 sm:p-7 border-[var(--border)] shadow-[var(--shadow-panel)] text-left overflow-hidden">
        {/* Top Workspace Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--gold)] animate-pulse" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--foreground)]">
              FocusFlow Workspace Preview
            </span>
            <span className="rounded-full bg-[var(--gold-soft)] border border-[var(--gold-border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gold)]">
              Live Timer
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                onClick={() => selectPreset(idx)}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                  idx === presetIdx
                    ? 'bg-[var(--gold)] text-[var(--gold-foreground)] font-semibold'
                    : 'bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
              >
                {p.minutes}m
              </button>
            ))}
          </div>
        </div>

        {/* Main Preview Body */}
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center pt-5">
          <div className="flex justify-center">
            <Ring progress={progress} size={156} stroke={9}>
              <div className="text-center">
                <div className="font-mono text-2xl font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
                  {formatMmSs(remainingSec)}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-secondary)] mt-0.5">
                  {running ? 'Focusing' : 'Paused'}
                </div>
              </div>
            </Ring>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                Current Objective
              </div>
              <div className="font-serif text-lg sm:text-xl text-[var(--foreground)] mt-0.5">
                Ship Q4 product architecture &amp; specs
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2">
                <div className="text-[10px] text-[var(--foreground-secondary)]">Active Preset</div>
                <div className="font-semibold text-[var(--foreground)] mt-0.5">
                  {PRESETS[presetIdx].label}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2">
                <div className="text-[10px] text-[var(--foreground-secondary)]">Storage Engine</div>
                <div className="font-semibold text-[var(--foreground)] mt-0.5">
                  Local-First (Zero Telemetry)
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="subtle"
                onClick={() => setRunning((r) => !r)}
                className="px-3.5 py-2 text-xs"
              >
                {running ? <Pause size={13} /> : <Play size={13} />}
                {running ? 'Pause Preview' : 'Resume Preview'}
              </Button>
              <Button variant="primary" onClick={onEnterApp} className="px-4 py-2 text-xs">
                Open Full Workspace <ArrowRight size={13} />
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

type ShowcaseTab = 'timer' | 'tasks' | 'analytics' | 'extension';

const DEMO_BARS = [
  { day: 'Mon', mins: 75, pct: 62 },
  { day: 'Tue', mins: 110, pct: 90 },
  { day: 'Wed', mins: 50, pct: 42 },
  { day: 'Thu', mins: 120, pct: 100 },
  { day: 'Fri', mins: 90, pct: 75 },
  { day: 'Sat', mins: 45, pct: 38 },
  { day: 'Sun', mins: 80, pct: 68 },
];

export function LandingProductShowcase({ onEnterApp }: { onEnterApp: () => void }) {
  const [tab, setTab] = useState<ShowcaseTab>('timer');
  const [tasks, setTasks] = useState([
    { id: 't1', title: 'Review API rate limiting rules', tag: 'Engineering · 25m', done: true },
    { id: 't2', title: 'Finalize weekly sprint checklist', tag: 'Planning · 15m', done: false },
    { id: 't3', title: 'Write release changelog notes', tag: 'Docs · 25m', done: false },
  ]);
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    if (tab !== 'analytics') {
      setBarsReady(false);
      return;
    }
    const id = window.setTimeout(() => setBarsReady(true), 60);
    return () => window.clearTimeout(id);
  }, [tab]);

  const completedCount = tasks.filter((t) => t.done).length;
  const taskProgress = Math.round((completedCount / tasks.length) * 100);

  const tabs: { id: ShowcaseTab; label: string; icon: typeof Clock }[] = [
    { id: 'timer', label: 'Timer & Zen Mode', icon: Clock },
    { id: 'tasks', label: 'Task Checklist', icon: CheckSquare },
    { id: 'analytics', label: 'Weekly Analytics', icon: BarChart3 },
    { id: 'extension', label: 'Chrome Extension', icon: Puzzle },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          Interactive Product Showcase
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)]">
          See FocusFlow in action before you start.
        </h2>
        <p className="text-xs sm:text-sm text-[var(--foreground-secondary)]">
          Switch between core modules below to preview the real workspace experience.
        </p>
      </div>

      {/* Tab Selector */}
      <div
        role="tablist"
        aria-label="Product showcase views"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cx(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all duration-200',
                active
                  ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)] shadow-sm'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
              )}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Panel */}
      <Card className="p-6 sm:p-8 border-[var(--border)] shadow-[var(--shadow-panel)]">
        {tab === 'timer' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center animate-fade-in">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--primary)]">
                <Wind size={13} /> Zen Mode &amp; Box Breathing
              </div>
              <h3 className="font-serif text-2xl text-[var(--foreground)]">
                Distraction-free countdown with gentle pacing
              </h3>
              <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                Start with 15m, 25m, 50m, or 90m intervals. Enter full-screen Zen Mode for a calm
                4-4-4-4 box breathing cue and a distraction scratchpad that parks stray thoughts.
              </p>
              <Button variant="primary" onClick={onEnterApp} className="text-xs px-4 py-2">
                Launch Focus Timer <ArrowRight size={13} />
              </Button>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-6 flex flex-col items-center gap-4">
              <Ring progress={0.64} size={160} stroke={10}>
                <div className="text-center">
                  <div className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
                    16:04
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--primary)] mt-0.5">
                    Deep Flow
                  </div>
                </div>
              </Ring>
              <div className="flex items-center gap-2 text-[11px] text-[var(--foreground-secondary)]">
                <Sparkles size={13} className="text-[var(--primary)]" />
                <span>Inhale 4s &middot; Hold 4s &middot; Exhale 4s</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'tasks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center animate-fade-in">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--primary)]">
                <CheckSquare size={13} /> Interactive Task Checklist
              </div>
              <h3 className="font-serif text-2xl text-[var(--foreground)]">
                Click any task to test completion flow
              </h3>
              <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                Organize priorities with subtasks, tags, and focus estimates. Completing tasks updates
                your daily progress bar and unlocks milestone feedback automatically.
              </p>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--foreground-secondary)]">Daily Task Completion</span>
                  <span className="font-mono font-semibold text-[var(--primary)] tabular-nums">
                    {completedCount}/{tasks.length} ({taskProgress}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--background-secondary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                    style={{ width: `${taskProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() =>
                    setTasks((prev) =>
                      prev.map((item) => (item.id === task.id ? { ...item, done: !item.done } : item)),
                    )
                  }
                  className={cx(
                    'w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all duration-200',
                    task.done
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--border-hover)]',
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2
                      size={18}
                      className={cx(
                        'shrink-0 transition-transform duration-200',
                        task.done
                          ? 'text-[var(--primary)] scale-105'
                          : 'text-[var(--foreground-secondary)]',
                      )}
                    />
                    <div className="min-w-0">
                      <div
                        className={cx(
                          'text-xs sm:text-sm font-medium truncate',
                          task.done
                            ? 'line-through text-[var(--foreground-secondary)]'
                            : 'text-[var(--foreground)]',
                        )}
                      >
                        {task.title}
                      </div>
                      <div className="text-[11px] text-[var(--foreground-secondary)]">{task.tag}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--foreground-secondary)] shrink-0">
                    {task.done ? 'Done' : 'Pending'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center animate-fade-in">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--primary)]">
                <BarChart3 size={13} /> Real Local Session Metrics
              </div>
              <h3 className="font-serif text-2xl text-[var(--foreground)]">
                Weekly focus trends &amp; 10-week consistency map
              </h3>
              <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                Track daily focus minutes against your target goal, spot peak productivity hours,
                and review completed sessions without external tracking scripts.
              </p>
              <Button variant="primary" onClick={onEnterApp} className="text-xs px-4 py-2">
                Explore Analytics <ArrowRight size={13} />
              </Button>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--foreground)]">Last 7 Days Focus</span>
                <span className="font-mono text-[var(--primary)]">Sample Workspace View</span>
              </div>
              <div className="grid grid-cols-7 gap-2.5 items-end h-36 pt-4">
                {DEMO_BARS.map((bar, idx) => (
                  <div key={bar.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg bg-[var(--primary)] transition-all duration-500 ease-out"
                        style={{
                          height: barsReady ? `${bar.pct}%` : '8%',
                          transitionDelay: `${idx * 45}ms`,
                        }}
                        title={`${bar.day}: ${bar.mins}m`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[var(--foreground-secondary)]">
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'extension' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center animate-fade-in">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--primary)]">
                <Puzzle size={13} /> Manifest V3 Chrome Extension
              </div>
              <h3 className="font-serif text-2xl text-[var(--foreground)]">
                Compact popup timer &amp; native distraction shield
              </h3>
              <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] leading-relaxed">
                Keep your session ticking in the Chrome toolbar and block configured distracting
                domains automatically during focus blocks using the Manifest V3 service worker.
              </p>
              <Button variant="primary" onClick={onEnterApp} className="text-xs px-4 py-2">
                Open Web Dashboard <ArrowRight size={13} />
              </Button>
            </div>

            <div className="mx-auto w-full max-w-[330px] rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 shadow-[var(--shadow-card)] space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <span className="text-xs font-semibold text-[var(--foreground)]">FocusFlow Popup</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                  <Shield size={10} /> ARMED
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-secondary)]">
                    Active Sprint
                  </div>
                  <div className="font-mono text-xl font-semibold text-[var(--foreground)] tabular-nums">
                    19:45
                  </div>
                </div>
                <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--primary)]">
                  Focusing
                </span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="text-[var(--foreground-secondary)] font-medium">
                  Shielded Domains (22 rules)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['youtube.com', 'reddit.com', 'x.com'].map((domain) => (
                    <span
                      key={domain}
                      className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--foreground-secondary)]"
                    >
                      {domain}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
