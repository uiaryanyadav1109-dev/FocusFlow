import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Coffee,
  Maximize2,
  Headphones,
  Target,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Session, Settings, Tag, TaskItem } from '../../types';
import { TAGS } from '../../types';
import { send } from '../../services/client';
import { BREAK_MS, clock, dur, remainingMs } from '../../utils/time';
import { useNow } from '../../hooks';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { audioEngine as sharedAudio } from '../../services/audio';
import { Ring } from '../ui/Ring';
import { ZenMode } from '../focus/ZenMode';
import { Badge, Button, cx } from '../ui/primitives';

const PRESET_DURATIONS = [
  { minutes: 15, label: '15m', desc: 'Quick Sprint' },
  { minutes: 25, label: '25m', desc: 'Pomodoro' },
  { minutes: 50, label: '50m', desc: 'Deep Flow' },
  { minutes: 90, label: '90m', desc: 'Ultradian' },
];

interface DashboardHeroTimerProps {
  session: Session | null;
  settings: Settings;
  pendingTasks: TaskItem[];
  onOpenFocusView: () => void;
  onOpenAudioView: () => void;
}

export function DashboardHeroTimer({
  session,
  settings,
  pendingTasks,
  onOpenFocusView,
  onOpenAudioView,
}: DashboardHeroTimerProps) {
  const ticking = session?.status === 'active' || session?.status === 'break';
  const now = useNow(ticking);

  const [selectedMinutes, setSelectedMinutes] = useState<number>(settings.defaultFocusDuration || 25);
  const [goalInput, setGoalInput] = useState('');
  const [selectedTag, setSelectedTag] = useState<Tag>('Deep Work');
  const [zenOpen, setZenOpen] = useState(false);
  const [soundPlaying, setSoundPlaying] = useState(false);
  const reconciled = useRef('');

  // Auto-reconcile expired sessions cleanly
  const rem = session ? remainingMs(session, now) : 0;
  const onBreak = session?.status === 'break';
  const breakLeft = session ? Math.max(0, session.breakEndsAt - now) : 0;

  useEffect(() => {
    if (!session) return;
    const due = (session.status === 'active' && rem <= 0) || (onBreak && breakLeft <= 0);
    const key = session.id + session.status;
    if (due && reconciled.current !== key) {
      reconciled.current = key;
      sharedAudio.playChime();
      void send({ type: 'RECONCILE' });
    }
  }, [session, rem, onBreak, breakLeft]);

  const handleToggleQuickSound = () => {
    if (soundPlaying) {
      audioEngine.stopAll();
      setSoundPlaying(false);
    } else {
      audioEngine.applyPreset(MIX_PRESETS[0]);
      setSoundPlaying(true);
    }
  };

  const handleStartIdleSession = () => {
    const finalGoal =
      goalInput.trim() || pendingTasks[0]?.title || `${selectedMinutes}m ${selectedTag} Session`;
    void send({
      type: 'START',
      goal: finalGoal,
      tag: selectedTag,
      minutes: selectedMinutes,
      sensitivity: settings.defaultSensitivity || 'moderate',
    });
    setGoalInput('');
  };

  // Visual state styling
  const stateTone = !session
    ? 'idle'
    : session.status === 'reflect'
    ? 'completed'
    : session.status === 'break'
    ? 'break'
    : session.status === 'paused'
    ? 'paused'
    : 'focusing';

  const ringColor =
    stateTone === 'break' || stateTone === 'paused' ? '#F59E0B' : 'var(--gold)';

  const progress = session
    ? onBreak
      ? 1 - breakLeft / BREAK_MS
      : 1 - rem / session.plannedMs
    : 0;

  return (
    <section
      aria-label="Hero Focus Timer"
      className={cx(
        'relative overflow-hidden rounded-3xl glass-panel bg-[image:var(--grad-surface)] p-6 sm:p-8 transition-all duration-500',
        stateTone === 'focusing' && 'border-[var(--border-hover)]',
        stateTone === 'break' && 'border-amber-500/35',
        stateTone === 'paused' && 'border-amber-500/25',
        stateTone === 'completed' && 'border-emerald-500/40',
      )}
    >
      {/* Subtle state-reactive ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {stateTone === 'focusing' && (
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[var(--gold-soft)] blur-[90px] animate-pulse-slow" />
        )}
        {(stateTone === 'break' || stateTone === 'paused') && (
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-500/10 blur-[90px]" />
        )}
        {stateTone === 'idle' && (
          <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[var(--accent-soft)] blur-[90px]" />
        )}
      </div>

      {zenOpen && session && <ZenMode session={session} onClose={() => setZenOpen(false)} />}

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Circular Progress Ring Visualization */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <Ring size={220} stroke={12} progress={progress} color={ringColor}>
            {stateTone === 'idle' ? (
              <>
                <div className="font-mono text-5xl font-light tabular-nums tracking-tight text-ink-100">
                  {String(selectedMinutes).padStart(2, '0')}:00
                </div>
                <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-widest text-ink-400">
                  Ready to Focus
                </span>
              </>
            ) : stateTone === 'completed' ? (
              <>
                <CheckCircle2 size={42} className="text-brand-emerald mb-1.5" />
                <span className="text-xs font-semibold uppercase tracking-widest text-brand-emerald">
                  Complete
                </span>
              </>
            ) : (
              <>
                <div className="font-mono text-5xl font-light tabular-nums tracking-tight text-ink-100">
                  {clock(onBreak ? breakLeft : rem)}
                </div>
                <span
                  className={cx(
                    'mt-1.5 text-[11px] font-semibold uppercase tracking-widest',
                    onBreak || stateTone === 'paused' ? 'text-amber-400' : 'text-[var(--gold)]',
                  )}
                >
                  {onBreak ? 'On Break' : stateTone === 'paused' ? 'Paused' : 'Focusing'}
                </span>
              </>
            )}
          </Ring>
        </div>

        {/* Right: Controls & State Context */}
        <div className="lg:col-span-7 space-y-5">
          {/* Status Row & Quick Environment Shortcuts */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {stateTone === 'idle' && <Badge tone="neutral">Idle &middot; Select Sprint</Badge>}
              {stateTone === 'focusing' && (
                <Badge tone="emerald">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-emerald animate-pulse" />
                  Deep Focus Active
                </Badge>
              )}
              {stateTone === 'paused' && <Badge tone="amber">Paused</Badge>}
              {stateTone === 'break' && <Badge tone="amber">Rest &amp; Recharge</Badge>}
              {stateTone === 'completed' && <Badge tone="emerald">Session Complete</Badge>}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleQuickSound}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                  soundPlaying
                    ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
                title="Toggle Rain & Brown Noise soundscape"
              >
                {soundPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span>{soundPlaying ? 'Sound On' : 'Ambient'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAudioView}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ff-border)] bg-elevated px-3 py-1.5 text-xs font-medium text-ink-300 hover:text-ink-100 transition-colors"
                title="Open Sound Mixer"
              >
                <Headphones size={14} />
                <span className="hidden sm:inline">Mixer</span>
              </button>

              {session && (
                <button
                  type="button"
                  onClick={() => setZenOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:text-[var(--primary)] transition-colors"
                  title="Enter Fullscreen Zen Mode"
                >
                  <Maximize2 size={14} />
                  <span>Zen Mode</span>
                </button>
              )}
            </div>
          </div>

          {/* IDLE STATE */}
          {stateTone === 'idle' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="hero-focus-goal" className="sr-only">
                  What are you focusing on?
                </label>
                <div className="relative">
                  <Target
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--primary)]"
                  />
                  <input
                    id="hero-focus-goal"
                    type="text"
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleStartIdleSession();
                    }}
                    placeholder={
                      pendingTasks[0]
                        ? `Focus on: ${pendingTasks[0].title}`
                        : 'What is your single objective for this session?'
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-10 pr-4 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] transition-all"
                  />
                </div>
              </div>

              {/* Duration Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PRESET_DURATIONS.map((preset) => {
                  const active = selectedMinutes === preset.minutes;
                  return (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => setSelectedMinutes(preset.minutes)}
                      className={cx(
                        'rounded-xl border px-3 py-2.5 text-left transition-all',
                        active
                          ? 'border-[var(--copper-border)] bg-[var(--copper-soft)] text-[var(--copper)] shadow-sm'
                          : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                      )}
                    >
                      <div className="font-mono text-base font-semibold tabular-nums">{preset.label}</div>
                      <div className="text-[11px] opacity-80">{preset.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Tags + Primary CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={cx(
                        'rounded-full px-3 py-1 text-[11px] font-medium border transition-colors',
                        selectedTag === tag
                          ? 'border-[var(--sage-border)] bg-[var(--sage-soft)] text-[var(--sage)]'
                          : 'border-[var(--ff-border)] bg-elevated text-ink-400 hover:text-ink-200',
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <Button
                  variant="gold"
                  size="lg"
                  onClick={handleStartIdleSession}
                  className="shrink-0 px-6"
                >
                  <Play size={15} fill="currentColor" /> Start Focus
                </Button>
              </div>
            </div>
          )}

          {/* ACTIVE / PAUSED / BREAK STATES */}
          {session && stateTone !== 'completed' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl text-ink-100 leading-snug">
                  {session.goal}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-400">
                  <span className="rounded-lg border border-[var(--ff-border)] bg-elevated px-2.5 py-1">
                    {session.tag}
                  </span>
                  <span className="rounded-lg border border-[var(--ff-border)] bg-elevated px-2.5 py-1">
                    {dur(session.plannedMs)} planned
                  </span>
                  <span className="rounded-lg border border-[var(--ff-border)] bg-elevated px-2.5 py-1">
                    {session.nudgesHeeded} distractions resisted
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {session.status === 'active' ? (
                  <Button variant="subtle" onClick={() => void send({ type: 'PAUSE' })}>
                    <Pause size={15} /> Pause
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => void send({ type: 'RESUME' })}>
                    <Play size={15} fill="currentColor" /> {onBreak ? 'End Break' : 'Resume'}
                  </Button>
                )}

                <Button
                  variant="primary"
                  onClick={() => {
                    sharedAudio.playChime();
                    void send({ type: 'COMPLETE' });
                  }}
                >
                  <CheckCircle2 size={15} /> Complete
                </Button>

                {session.status === 'active' && (
                  <Button variant="amber" onClick={() => void send({ type: 'BREAK' })}>
                    <Coffee size={15} /> 5m Break
                  </Button>
                )}

                <Button variant="ghost" onClick={() => void send({ type: 'RESET' })} title="Reset Timer">
                  <RotateCcw size={14} /> Reset
                </Button>

                <Button variant="ghost" onClick={onOpenFocusView} className="ml-auto text-xs text-brand-emerald">
                  <Sparkles size={13} /> Focus Workspace &rarr;
                </Button>
              </div>
            </div>
          )}

          {/* REFLECT / COMPLETED STATE */}
          {session && stateTone === 'completed' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-ink-100">
                  Time&apos;s up — nicely done showing up.
                </h2>
                <p className="text-sm text-ink-400 mt-1">
                  Objective: <span className="text-ink-100 font-medium">&ldquo;{session.goal}&rdquo;</span>. Did you complete it?
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  onClick={() => {
                    sharedAudio.playChime();
                    void send({ type: 'END', finished: true });
                  }}
                >
                  <CheckCircle2 size={15} /> Yes, I finished
                </Button>
                <Button
                  variant="subtle"
                  onClick={() => void send({ type: 'END', finished: false })}
                >
                  <Square size={14} /> Save partial progress
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
