import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Coffee,
  Compass,
  Play,
  RefreshCw,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import type { DistractionCategory, RecoveryActionType, Session, TaskItem } from '../../types';
import { DISTRACTION_CATEGORIES } from '../../shared/distractions';
import { send } from '../../services/client';
import { repo } from '../../services/repository';
import { clock } from '../../utils/time';
import { Button, Card, cx } from '../ui/primitives';

interface FocusRecoveryModalProps {
  open: boolean;
  session: Session;
  trigger: 'manual' | 'extended-pause' | 'early-exit';
  onClose: () => void;
}

const DISTRACTION_TAGS = [
  'Notifications / Messages',
  'Fatigue / Low Energy',
  'Task Felt Too Big',
  'Wandering Thoughts',
  'Environment Noise',
];

export function FocusRecoveryModal({
  open,
  session,
  trigger,
  onClose,
}: FocusRecoveryModalProps) {
  const [resetActive, setResetActive] = useState(false);
  const [resetSecondsLeft, setResetSecondsLeft] = useState(120);
  const [distractionNote, setDistractionNote] = useState('');
  const [distractionCategory, setDistractionCategory] =
    useState<DistractionCategory>('Notifications');
  const [recordConsent, setRecordConsent] = useState(true);
  const [showTaskSwitch, setShowTaskSwitch] = useState(false);
  const [pendingTasks, setPendingTasks] = useState<TaskItem[]>([]);

  useEffect(() => {
    if (!open) return;
    setResetActive(false);
    setResetSecondsLeft(120);
    setShowTaskSwitch(false);
    void repo.getTasks().then((all) => {
      setPendingTasks(
        all
          .filter((t) => !t.completed && t.title !== session.goal)
          .sort((a, b) => (a.estimatedMinutes || 25) - (b.estimatedMinutes || 25)),
      );
    });
  }, [open, session.goal]);

  useEffect(() => {
    if (!open || !resetActive) return;
    const id = window.setInterval(() => {
      setResetSecondsLeft((s) => {
        if (s <= 1) {
          setResetActive(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, resetActive]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const logRecovery = async (action: RecoveryActionType, resumedSuccessfully: boolean) => {
    if (!recordConsent) return;
    await repo.addRecoveryEvent({
      id: `recov-${Date.now()}`,
      timestamp: Date.now(),
      sessionId: session.id,
      sessionGoal: session.goal,
      trigger,
      action,
      category: distractionCategory,
      distractionNote: distractionNote.trim() || undefined,
      resumedSuccessfully,
    });
  };

  const handleResumeOriginal = async () => {
    await logRecovery('resume', true);
    if (session.status === 'paused') {
      await send({ type: 'RESUME' });
    }
    onClose();
  };

  const handleStart5mRecovery = async () => {
    await logRecovery('recovery-5m', true);
    // Preserve accumulated work by ending current cleanly if active, then starting 5m sprint
    await send({ type: 'END', finished: false });
    await send({
      type: 'START',
      goal: `Recovery Sprint: ${session.goal}`,
      tag: session.tag,
      minutes: 5,
      sensitivity: session.sensitivity,
      mode: 'sprint',
    });
    onClose();
  };

  const handleSwitchTask = async (task: TaskItem) => {
    await logRecovery('switch-task', true);
    await send({ type: 'END', finished: false });
    await send({
      type: 'START',
      goal: task.title,
      tag: task.tag || session.tag,
      minutes: Math.min(25, task.estimatedMinutes || 15),
      sensitivity: session.sensitivity,
      tasks: [task],
    });
    onClose();
  };

  const handleTakeBreak = async () => {
    await logRecovery('break', false);
    await send({ type: 'BREAK', minutes: 5 });
    onClose();
  };

  const breathPhase =
    resetSecondsLeft % 16 >= 12
      ? 'Inhale gently (4s)'
      : resetSecondsLeft % 16 >= 8
      ? 'Hold softly (4s)'
      : resetSecondsLeft % 16 >= 4
      ? 'Exhale slowly (4s)'
      : 'Rest (4s)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus Recovery Mode"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-backdrop-enter motion-reduce:animate-none"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-xl p-6 sm:p-8 space-y-6 my-auto animate-modal-enter motion-reduce:animate-none"
      >
        <div onClick={(e) => e.stopPropagation()} className="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                <Compass size={14} /> Focus Recovery Mode
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl leading-snug text-[var(--foreground)]">
                Lost your focus? That&apos;s okay. Let&apos;s get back on track.
              </h2>
              <p className="text-xs text-[var(--foreground-secondary)]">
                Your accumulated focus time, XP, and streak are completely safe. Pick the gentlest next step.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Focus Recovery Mode"
              className="rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]"
            >
              <X size={18} />
            </button>
          </div>

          {/* Optional 2-Minute Guided Reset */}
          {resetActive ? (
            <div className="rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] p-6 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                <Wind size={14} /> 2-Minute Reset
              </div>
              <div className="font-mono text-4xl font-light text-[var(--foreground)] tabular-nums">
                {clock(resetSecondsLeft * 1000)}
              </div>
              <div className="text-sm font-medium text-[var(--primary)]">{breathPhase}</div>
              <div className="flex justify-center gap-2 pt-2">
                <Button variant="primary" onClick={() => void handleResumeOriginal()} className="text-xs px-4">
                  <Play size={13} fill="currentColor" /> Ready to Resume
                </Button>
                <Button variant="ghost" onClick={() => setResetActive(false)} className="text-xs">
                  Stop Reset
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* 6 Recovery Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleResumeOriginal()}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] p-3.5 text-left transition-all hover:bg-[var(--accent-soft)]"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--primary)]">1. Resume my task</div>
                    <div className="text-[11px] text-[var(--foreground-secondary)] truncate max-w-[190px]">
                      {session.goal}
                    </div>
                  </div>
                  <Play size={15} className="text-[var(--primary)] shrink-0" fill="currentColor" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResetSecondsLeft(120);
                    setResetActive(true);
                  }}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 text-left transition-all hover:border-[var(--border-hover)]"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--foreground)]">2. Take a 2-minute reset</div>
                    <div className="text-[11px] text-[var(--muted)]">Guided breathing pause</div>
                  </div>
                  <Wind size={15} className="text-[var(--primary)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleStart5mRecovery()}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 text-left transition-all hover:border-[var(--border-hover)]"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--foreground)]">3. 5-minute recovery sprint</div>
                    <div className="text-[11px] text-[var(--muted)]">Low-pressure restart</div>
                  </div>
                  <RefreshCw size={15} className="text-[var(--primary)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowTaskSwitch((v) => !v)}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 text-left transition-all hover:border-[var(--border-hover)]"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--foreground)]">5. Switch to a smaller task</div>
                    <div className="text-[11px] text-[var(--muted)]">{pendingTasks.length} pending available</div>
                  </div>
                  <ArrowRight size={15} className="text-[var(--primary)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleTakeBreak()}
                  className="sm:col-span-2 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 text-left transition-all hover:border-amber-500/40"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--foreground)]">6. Take a proper 5-minute break</div>
                    <div className="text-[11px] text-[var(--muted)]">Step away, stretch, and hydrate</div>
                  </div>
                  <Coffee size={15} className="text-amber-400 shrink-0" />
                </button>
              </div>

              {/* Smaller Task Switcher */}
              {showTaskSwitch && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Pick a smaller task
                  </div>
                  {pendingTasks.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">No other pending tasks found.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {pendingTasks.slice(0, 5).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => void handleSwitchTask(t)}
                          className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left text-xs hover:border-[var(--border-hover)]"
                        >
                          <span className="truncate font-medium text-[var(--foreground)]">{t.title}</span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--primary)]">
                            {Math.min(25, t.estimatedMinutes || 15)}m
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Record What Distracted Me */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--foreground)]">
                    4. Record what distracted me (optional)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recordConsent}
                      onChange={(e) => setRecordConsent(e.target.checked)}
                    />
                    <span>Include in my local analytics</span>
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DISTRACTION_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setDistractionNote(tag)}
                      className={cx(
                        'rounded-full px-2.5 py-1 text-[11px] transition-colors',
                        distractionNote === tag
                          ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                          : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Distraction category"
                    value={distractionCategory}
                    onChange={(e) => setDistractionCategory(e.target.value as DistractionCategory)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)]"
                  >
                    {DISTRACTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={distractionNote}
                    onChange={(e) => setDistractionNote(e.target.value)}
                    placeholder="Or note what pulled your attention away..."
                    className="flex-1 min-w-[180px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
                  />
                  <Button
                    variant="subtle"
                    disabled={!distractionNote.trim()}
                    onClick={async () => {
                      await logRecovery('note-only', false);
                      setDistractionNote('');
                    }}
                    className="text-xs px-3"
                  >
                    Save Note
                  </Button>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
            <Sparkles size={12} className="text-[var(--primary)] shrink-0" />
            <span>Returning after a distraction is a skill—every reset strengthens attention.</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
