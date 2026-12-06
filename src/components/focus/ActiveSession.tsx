import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Coffee, Compass, Pause, Play, Square, Target, Maximize2, Headphones, RotateCcw, XCircle } from 'lucide-react';
import { send } from '../../services/client';
import { SAVED_PER_NUDGE_MS } from '../../engine/engine';
import { getSessionEncouragement } from '../../shared/motivation';
import { BREAK_MS, clock, dur, remainingMs } from '../../utils/time';
import type { Session } from '../../types';
import { useNow } from '../../hooks';
import { Ring } from '../ui/Ring';
import { BreakView } from './BreakView';
import { Badge, Button, Card, ConfirmDialog, Label } from '../ui/primitives';
import { ZenMode } from './ZenMode';
import { TaskChecklist } from '../tasks/TaskChecklist';
import { Scratchpad } from './Scratchpad';
import { AmbientPlayer } from '../audio/AmbientPlayer';
import { FocusRecoveryModal } from './FocusRecoveryModal';
import { audioEngine } from '../../services/audio';

const SENS_LABEL = { gentle: 'Gentle nudge', moderate: 'Moderate', strict: 'Strict' } as const;

export function ActiveSession({ session, compact }: { session: Session; compact?: boolean }) {
  const ticking = session.status === 'active' || session.status === 'break';
  const now = useNow(ticking);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [zenOpen, setZenOpen] = useState(false);
  const [showSounds, setShowSounds] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryTrigger, setRecoveryTrigger] = useState<'manual' | 'extended-pause' | 'early-exit'>('manual');
  const reconciled = useRef('');

  const rem = remainingMs(session, now);
  const onBreak = session.status === 'break';
  const breakLeft = Math.max(0, session.breakEndsAt - now);

  // Keyboard shortcuts for active timer (Space: pause/resume, Z: Zen Mode)
  useEffect(() => {
    if (session.status === 'reflect' || zenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (session.status === 'active') {
          void send({ type: 'PAUSE' });
        } else {
          void send({ type: 'RESUME' });
        }
      } else if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setZenOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.status, zenOpen]);

  // If the timer hit zero while this view was open, advance state and play chime
  useEffect(() => {
    const due = (session.status === 'active' && rem <= 0) || (onBreak && breakLeft <= 0);
    const key = session.id + session.status;
    if (due && reconciled.current !== key) {
      reconciled.current = key;
      audioEngine.playChime();
      void send({ type: 'RECONCILE' });
    }
  });

  if (session.status === 'reflect') {
    const subtasksTotal = session.tasks?.length ?? 0;
    const subtasksDone = session.tasks?.filter((t) => t.completed).length ?? 0;
    const actualFocusMs = Math.max(0, session.plannedMs - rem);
    const displayFocusMs = actualFocusMs > 0 ? actualFocusMs : session.plannedMs;

    return (
      <Card data-page="timer" className="space-y-5 text-center p-6 sm:p-8 border-[var(--copper-border)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)]">
          <CheckCircle2 size={30} />
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--copper)]">
            Session Complete
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
            Time&rsquo;s up. Nicely done showing up.
          </div>
          <p className="text-sm text-[var(--foreground-secondary)]">
            Objective: <span className="font-semibold text-[var(--foreground)]">&ldquo;{session.goal}&rdquo;</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left text-xs">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Focus Duration</div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--foreground)]">
              {dur(displayFocusMs)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Session Type</div>
            <div className="mt-1 font-medium text-[var(--foreground)] capitalize">
              {session.mode || 'Focus'} &middot; {session.tag}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
              {subtasksTotal > 0 ? 'Tasks Completed' : 'Distractions Resisted'}
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--sage)]">
              {subtasksTotal > 0 ? `${subtasksDone}/${subtasksTotal}` : session.nudgesHeeded}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Button
            variant="gold"
            size="lg"
            className="flex-1"
            onClick={() => {
              audioEngine.playChime();
              void send({ type: 'END', finished: true });
            }}
          >
            Yes, I finished!
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={() => void send({ type: 'END', finished: false })}
          >
            Not completely
          </Button>
          <Button
            variant="tertiary"
            size="lg"
            onClick={() => void send({ type: 'BREAK' })}
            title="Start a 5-minute break"
          >
            <Coffee size={15} /> 5m Break
          </Button>
        </div>
      </Card>
    );
  }

  const progress = onBreak ? 1 - breakLeft / BREAK_MS : 1 - rem / session.plannedMs;
  const activeWl = session.whitelist.filter((w) => w.until > now);
  const caption = onBreak ? 'on break' : session.status === 'paused' ? 'paused' : 'remaining';
  const livePhaseAnnouncement =
    session.status === 'break'
      ? `Break started for ${session.goal}`
      : session.status === 'paused'
        ? `Focus session paused for ${session.goal}`
        : `Focus session active for ${session.goal}`;

  return (
    <div data-page="timer" className="space-y-5">
      <div className="sr-only" role="status" aria-live="polite">
        {livePhaseAnnouncement}
      </div>
      {/* Zen Mode Modal */}
      {zenOpen && <ZenMode session={session} onClose={() => setZenOpen(false)} />}

      {/* Focus Recovery Modal */}
      <FocusRecoveryModal
        open={recoveryOpen}
        session={session}
        trigger={recoveryTrigger}
        onClose={() => setRecoveryOpen(false)}
      />

      {/* Objective Card */}
      <div className="rounded-2xl border border-ink-700 bg-ink-900/95 p-5 shadow-lg backdrop-blur-md">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--copper)]">
            <Target size={13} /> Current objective
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSounds(!showSounds)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-xs text-ink-300 hover:text-ink-100 transition-colors"
              title="Ambient Sounds"
            >
              <Headphones size={13} className="text-[var(--sand)]" />
              <span className="hidden sm:inline">Sounds</span>
            </button>

            <button
              type="button"
              onClick={() => setZenOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-xs text-ink-300 hover:text-focus transition-colors"
              title="Enter Zen Fullscreen Mode"
            >
              <Maximize2 size={13} />
              <span className="hidden sm:inline">Zen Mode</span>
            </button>
          </div>
        </div>

        <div className="font-serif text-[22px] leading-snug text-ink-100">{session.goal}</div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-300">
          <span className="rounded-full bg-ink-800 px-2.5 py-1 font-medium">{session.tag}</span>
          <span className="rounded-full bg-ink-800 px-2.5 py-1">{SENS_LABEL[session.sensitivity]}</span>
          <span className="rounded-full bg-ink-800 px-2.5 py-1">{dur(session.plannedMs)} planned</span>
        </div>
      </div>

      {/* Sound Player Drawer */}
      {showSounds && (
        <div className="animate-fade-in">
          <AmbientPlayer />
        </div>
      )}

      {/* Center Ring Timer */}
      <div className="flex flex-col items-center gap-3 py-3">
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
          <Badge tone={onBreak ? 'sand' : session.status === 'paused' ? 'amber' : 'copper'}>
            {onBreak ? 'Short Break' : session.status === 'paused' ? 'Paused' : `${session.mode || 'Focus'} Session`}
          </Badge>
          <span className="text-[var(--muted)]">
            {Math.round(Math.min(1, Math.max(0, progress)) * 100)}% elapsed
          </span>
          <span className="text-[var(--muted)]">&middot;</span>
          <span className="text-[var(--foreground-secondary)]">
            Next: {onBreak ? 'Focus Session' : '5m Break'}
          </span>
        </div>

        <Ring size={compact ? 190 : 256} progress={progress} color={onBreak ? 'var(--sand)' : 'var(--copper)'}>
          <div className="font-mono text-5xl sm:text-6xl font-light tabular-nums tracking-tight text-ink-100">
            {clock(onBreak ? breakLeft : rem)}
          </div>
          <div className={`mt-1.5 text-xs font-semibold uppercase tracking-[0.12em] ${onBreak ? 'text-[var(--sand)]' : session.status === 'paused' ? 'text-amber-400' : 'text-[var(--copper)]'}`}>
            {caption}
          </div>
        </Ring>
        <p className="text-center text-xs text-[var(--muted)]">
          {getSessionEncouragement(session, now)}
        </p>
      </div>

      {onBreak && <BreakView session={session} onNow={now} />}

      {/* Gentle Recovery Trigger when paused */}
      {session.status === 'paused' && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs">
          <span className="text-[var(--foreground-secondary)]">
            Paused. Need a calm reset or a smaller step?
          </span>
          <button
            type="button"
            onClick={() => {
              setRecoveryTrigger('extended-pause');
              setRecoveryOpen(true);
            }}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)] hover:underline shrink-0"
          >
            <Compass size={13} /> Focus Recovery
          </button>
        </div>
      )}

      {/* Action Controls */}
      {confirmEnd ? (
        <Card className="space-y-3">
          <div className="text-sm text-ink-100">Ending early is okay. Did you finish what you set out to do?</div>
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => {
                audioEngine.playChime();
                void send({ type: 'END', finished: true });
              }}
            >
              Yes, finished
            </Button>
            <Button className="flex-1" onClick={() => void send({ type: 'END', finished: false })}>
              Not yet
            </Button>
          </div>
          <Button variant="ghost" className="w-full" onClick={() => setConfirmEnd(false)}>
            Keep going
          </Button>
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {session.status === 'active' ? (
              <Button onClick={() => void send({ type: 'PAUSE' })} title="Pause session">
                <Pause size={15} /> Pause
              </Button>
            ) : (
              <Button onClick={() => void send({ type: 'RESUME' })} title="Resume session">
                <Play size={15} /> {onBreak ? 'End break' : 'Resume'}
              </Button>
            )}
            <Button
              variant="gold"
              onClick={() => {
                audioEngine.playChime();
                void send({ type: 'COMPLETE' });
              }}
              title="Mark goal as complete"
            >
              <CheckCircle2 size={15} /> Complete
            </Button>
            {session.status === 'active' && (
              <Button variant="amber" onClick={() => void send({ type: 'BREAK' })} title="Take a 5-minute break">
                <Coffee size={15} /> 5m Break
              </Button>
            )}
            <Button
              variant="subtle"
              onClick={() => void send({ type: 'RESET' })}
              title="Reset timer to original planned duration"
            >
              <RotateCcw size={14} /> Reset
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="flex-1 text-xs"
              onClick={() => {
                setRecoveryTrigger('manual');
                setRecoveryOpen(true);
              }}
              title="Open Focus Recovery Mode"
            >
              <Compass size={13} className="text-[var(--primary)]" /> I got distracted
            </Button>
            <Button
              variant="ghost"
              className="flex-1 text-xs"
              onClick={() => setConfirmEnd(true)}
              title="Conclude early with reflection"
            >
              <Square size={13} /> End early
            </Button>
            <Button
              variant="ghost"
              className="flex-1 text-xs text-rose-400 hover:text-rose-300"
              onClick={() => setConfirmDiscard(true)}
              title="Cancel and discard session"
            >
              <XCircle size={13} /> Discard
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          void send({ type: 'CANCEL' });
        }}
        title="Discard Focus Session?"
        description="This will cancel your current session without saving it to your focus history or awarding XP."
        confirmLabel="Discard Session"
        cancelLabel="Keep Focusing"
        tone="danger"
      />

      {/* Interactive Micro-tasks Checklist */}
      <TaskChecklist tasks={session.tasks || []} syncWithEngine={true} />

      {/* Parking Lot Scratchpad for distracting thoughts */}
      <Scratchpad initialText={session.scratchpad || ''} initialItems={session.scratchpadItems} />

      {/* Live Nudge Statistics */}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Check-ins', session.nudgesShown],
          ['Heeded', session.nudgesHeeded],
          ['Saved (est.)', dur(session.savedMs || 0)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-ink-800 bg-ink-900/80 px-2 py-3 shadow-inner">
            <div className="text-lg font-semibold tabular-nums text-ink-100">{v}</div>
            <div className="text-[11px] uppercase tracking-wider text-ink-400">{k}</div>
          </div>
        ))}
      </div>
      <p className="text-center text-[11px] text-ink-400">
        Estimate: each heeded check-in counts as ~{dur(SAVED_PER_NUDGE_MS)} protected from distractions.
      </p>

      {/* Whitelist Badges */}
      {activeWl.length > 0 && (
        <div>
          <Label>Allowed for this objective</Label>
          <div className="flex flex-wrap gap-2">
            {activeWl.map((w) => (
              <span key={w.domain} className="rounded-full border border-ink-600 bg-ink-800 px-2.5 py-1 text-xs text-ink-200">
                {w.domain} · {Math.max(1, Math.ceil((w.until - now) / 60000))}m left
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
