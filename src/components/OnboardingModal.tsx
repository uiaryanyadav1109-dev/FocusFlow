import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Headphones,
  Play,
  Sliders,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { repo } from '../services/repository';
import { send } from '../shared/client';
import { getLocalDateStr } from '../shared/planner';
import { applyTheme, type ThemeMode } from '../utils/theme';
import { BrandLogo } from './BrandLogo';
import { Button, Card, cx } from './ui';
import type { TaskItem } from '../types';

const PROGRESS_KEY = 'focusflow_onboarding_progress';
const COMPLETED_KEY = 'focusflow_onboarding_completed';

const PRODUCTIVITY_GOALS = [
  'Studying',
  'Coding',
  'Work',
  'Reading',
  'Exam preparation',
  'Personal projects',
  'General productivity',
] as const;

interface OnboardingDraft {
  step: number;
  goalCategory: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  dailyGoalMinutes: number;
  theme: ThemeMode;
  soundEnabled: boolean;
  zenPreferred: boolean;
  blockingEnabled: boolean;
  notificationsEnabled: boolean;
  firstTaskTitle: string;
}

const DEFAULT_DRAFT: OnboardingDraft = {
  step: 0,
  goalCategory: 'Coding',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  dailyGoalMinutes: 120,
  theme: 'dark',
  soundEnabled: true,
  zenPreferred: false,
  blockingEnabled: true,
  notificationsEnabled: true,
  firstTaskTitle: '',
};

export function OnboardingModal({ onComplete }: { onComplete: () => void }) {
  const [draft, setDraft] = useState<OnboardingDraft>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) return { ...DEFAULT_DRAFT, ...(JSON.parse(raw) as Partial<OnboardingDraft>) };
    } catch {
      /* noop */
    }
    return DEFAULT_DRAFT;
  });

  // Save progress between steps so refreshing midway resumes cleanly
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(draft));
    } catch {
      /* noop */
    }
  }, [draft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const totalSteps = 7;
  const step = Math.max(0, Math.min(totalSteps - 1, draft.step));
  const setStep = (next: number) => setDraft((d) => ({ ...d, step: next }));

  const persistPreferencesAndTask = async () => {
    const current = await repo.getSettings();
    await repo.saveSettings({
      ...current,
      defaultFocusDuration: draft.focusMinutes,
      defaultBreakDuration: draft.shortBreakMinutes,
      dailyGoalMinutes: draft.dailyGoalMinutes,
      theme: draft.theme,
      soundEnabled: draft.soundEnabled,
      masterBlockingEnabled: draft.blockingEnabled,
      notifications: draft.notificationsEnabled,
      notificationPreferences: {
        ...current.notificationPreferences,
        enabled: draft.notificationsEnabled,
      },
    });
    applyTheme(draft.theme);

    if (draft.firstTaskTitle.trim()) {
      const existing = await repo.getTasks();
      const newTask: TaskItem = {
        id: `task-onb-${Date.now()}`,
        title: draft.firstTaskTitle.trim(),
        completed: false,
        status: 'todo',
        priority: 'high',
        dueDate: getLocalDateStr(),
        estimatedMinutes: draft.focusMinutes,
        actualMinutes: 0,
        subtasks: [],
        tag: draft.goalCategory === 'Studying' || draft.goalCategory === 'Exam preparation' ? 'Study' : 'Deep Work',
        createdAt: Date.now(),
      };
      await repo.saveTasks([newTask, ...existing]);
    }
  };

  const finishOnboarding = async (startFirstSession = false) => {
    await persistPreferencesAndTask();
    try {
      localStorage.setItem(COMPLETED_KEY, 'true');
      localStorage.removeItem(PROGRESS_KEY);
    } catch {
      /* noop */
    }
    if (startFirstSession) {
      await send({
        type: 'START',
        goal: draft.firstTaskTitle.trim() || `${draft.goalCategory} Focus Session`,
        tag: draft.goalCategory === 'Studying' ? 'Study' : 'Deep Work',
        minutes: draft.focusMinutes,
        sensitivity: draft.blockingEnabled ? 'moderate' : 'gentle',
      });
    }
    onComplete();
  };

  const handleSkip = () => {
    try {
      localStorage.setItem(COMPLETED_KEY, 'true');
      localStorage.removeItem(PROGRESS_KEY);
    } catch {
      /* noop */
    }
    onComplete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="FocusFlow Onboarding"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto animate-backdrop-enter motion-reduce:animate-none"
    >
      <Card className="relative w-full max-w-xl p-6 sm:p-7 space-y-6 my-auto animate-modal-enter motion-reduce:animate-none">
        <button
          type="button"
          onClick={handleSkip}
          aria-label="Skip onboarding"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <X size={18} />
        </button>

        {/* Progress Bar */}
        <div className="space-y-2 pr-8">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--muted)]">
            <span>Step {step + 1} of {totalSteps}</span>
            <span>{Math.round(((step + 1) / totalSteps) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Step 1 — Welcome */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo size="lg" showText={false} interactive={false} />
              <div>
                <h2 className="font-serif text-2xl text-[var(--foreground)]">Welcome to FocusFlow</h2>
                <p className="text-xs text-[var(--foreground-secondary)]">
                  Plan meaningful work, protect your attention, and build consistent focus habits.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="font-semibold text-[var(--foreground)] mb-1">Offline-First</div>
                <div className="text-[var(--muted)]">Works reliably locally with optional cloud sync.</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="font-semibold text-[var(--foreground)] mb-1">Calm Shielding</div>
                <div className="text-[var(--muted)]">Gentle interventions without guilt or pressure.</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="font-semibold text-[var(--foreground)] mb-1">Your Rhythm</div>
                <div className="text-[var(--muted)]">Every preference can be changed anytime in Settings.</div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — Productivity Goal */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Sparkles size={14} /> Step 2 &middot; Productivity Goal
            </div>
            <h2 className="font-serif text-xl text-[var(--foreground)]">
              What will you primarily use FocusFlow for?
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {PRODUCTIVITY_GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, goalCategory: g }))}
                  className={cx(
                    'rounded-xl border px-3 py-2.5 text-left font-medium transition-colors',
                    draft.goalCategory === g
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3 — Focus Preferences */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Clock size={14} /> Step 3 &middot; Focus Preferences
            </div>
            <h2 className="font-serif text-xl text-[var(--foreground)]">
              Set your default timer cadence
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { label: '15m Sprint', f: 15, sb: 5, lb: 15 },
                { label: '25m Pomodoro', f: 25, sb: 5, lb: 15 },
                { label: '50m Deep Flow', f: 50, sb: 10, lb: 20 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      focusMinutes: p.f,
                      shortBreakMinutes: p.sb,
                      longBreakMinutes: p.lb,
                    }))
                  }
                  className={cx(
                    'rounded-xl border px-3 py-1.5 font-medium',
                    draft.focusMinutes === p.f
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--muted)]">Focus (m)</span>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={draft.focusMinutes}
                  onChange={(e) => setDraft((d) => ({ ...d, focusMinutes: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--muted)]">Short Break</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={draft.shortBreakMinutes}
                  onChange={(e) => setDraft((d) => ({ ...d, shortBreakMinutes: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--muted)]">Long Break</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={draft.longBreakMinutes}
                  onChange={(e) => setDraft((d) => ({ ...d, longBreakMinutes: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--muted)]">Before Long</span>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={draft.sessionsBeforeLongBreak}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, sessionsBeforeLongBreak: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 4 — Daily Goals */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Target size={14} /> Step 4 &middot; Daily Focus Target
            </div>
            <h2 className="font-serif text-xl text-[var(--foreground)]">
              Choose a realistic daily focus target
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Start gently—consistency matters more than high daily totals.
            </p>
            <div className="grid grid-cols-4 gap-2 text-xs">
              {[60, 90, 120, 180].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, dailyGoalMinutes: m }))}
                  className={cx(
                    'rounded-xl border py-2.5 font-mono font-semibold',
                    draft.dailyGoalMinutes === m
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]',
                  )}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 5 — Environment */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Sliders size={14} /> Step 5 &middot; Environment Preferences
            </div>
            <h2 className="font-serif text-xl text-[var(--foreground)]">
              Customize your workspace feel
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3">
                <span>Theme</span>
                <div className="flex gap-1.5">
                  {(['dark', 'light'] as const).map((th) => (
                    <button
                      key={th}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, theme: th }));
                        applyTheme(th);
                      }}
                      className={cx(
                        'rounded-lg px-3 py-1 capitalize',
                        draft.theme === th
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--background-secondary)]',
                      )}
                    >
                      {th}
                    </button>
                  ))}
                </div>
              </div>
              {(
                [
                  ['soundEnabled', 'Ambient Soundscapes & Chimes', Headphones],
                  ['zenPreferred', 'Prefer Zen Mode during sessions', Sparkles],
                  ['blockingEnabled', 'Enable Website Distraction Shielding', Sliders],
                  ['notificationsEnabled', 'In-app Notifications & Reminders', CheckCircle2],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(draft[key])}
                    onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.checked }))}
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Step 6 — First Task */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <CheckCircle2 size={14} /> Step 6 &middot; First Task (Optional)
            </div>
            <h2 className="font-serif text-xl text-[var(--foreground)]">
              What is one meaningful task for today?
            </h2>
            <input
              type="text"
              value={draft.firstTaskTitle}
              onChange={(e) => setDraft((d) => ({ ...d, firstTaskTitle: e.target.value }))}
              placeholder="e.g., Review Chapter 3 notes or Ship login fix..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--foreground)]"
            />
          </div>
        )}

        {/* Step 7 — First Focus Session */}
        {step === 6 && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--primary)]">
              <Play size={22} fill="currentColor" />
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              You&apos;re Ready to Focus
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] max-w-md mx-auto">
              Your {draft.focusMinutes}m timer, {draft.dailyGoalMinutes}m daily goal, and{' '}
              {draft.theme} theme are configured. Start your first session now or explore the dashboard.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
              <Button
                variant="primary"
                onClick={() => void finishOnboarding(true)}
                className="px-5 py-2.5 text-xs"
              >
                <Play size={13} fill="currentColor" /> Start First {draft.focusMinutes}m Session
              </Button>
              <Button
                variant="subtle"
                onClick={() => void finishOnboarding(false)}
                className="px-5 py-2.5 text-xs"
              >
                Go to Dashboard
              </Button>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep(step - 1)} className="text-xs px-3 py-1.5">
                <ArrowLeft size={13} /> Back
              </Button>
            )}
            <Button variant="ghost" onClick={handleSkip} className="text-xs text-[var(--muted)] px-3 py-1.5">
              Skip Onboarding
            </Button>
          </div>

          {step < totalSteps - 1 && (
            <Button variant="primary" onClick={() => setStep(step + 1)} className="text-xs px-4 py-2">
              {step === 0 ? 'Get Started' : 'Next'} <ArrowRight size={13} />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
