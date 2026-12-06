import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Headphones,
  LayoutGrid,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { repo } from '../../services/repository';
import { authService } from '../../services/supabase';
import { persistenceManager } from '../../services/persistenceManager';
import {
  applyLayoutPreset,
  saveDashboardLayout,
  WIDGET_REGISTRY,
  type LayoutPresetId,
  type OverviewWidgetId,
} from '../../shared/dashboardLayout';
import { applyTheme } from '../../utils/theme';
import { BrandLogo } from '../ui/BrandLogo';
import { Button, Toggle, cx } from '../ui/primitives';
import type { FocusMode } from '../../types';

const PROGRESS_KEY = 'focusflow_onboarding_progress';
const COMPLETED_KEY = 'focusflow_onboarding_completed';

const PRODUCTIVITY_GOALS = [
  'Studying and exam preparation',
  'Programming and development',
  'Professional work',
  'Personal productivity',
  'Project management',
  'Habit building',
  'Reducing distractions',
  'General time management',
] as const;

const TIMER_MODES: { id: FocusMode; label: string; desc: string }[] = [
  { id: 'pomodoro', label: 'Pomodoro', desc: '25m focus / 5m break' },
  { id: 'flow', label: 'Deep Flow', desc: '50m sustained block' },
  { id: 'sprint', label: 'Sprint', desc: '15m quick starter' },
  { id: 'ultradian', label: 'Ultradian', desc: '90m deep cycle' },
];

interface OnboardingDraft {
  step: number;
  fullName: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  goals: string[];
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  preferredTimerMode: FocusMode;
  dailyGoalMinutes: number;
  theme: 'light' | 'dark' | 'system';
  layoutPreset: Exclude<LayoutPresetId, 'custom'>;
  visibleWidgets: Record<OverviewWidgetId, boolean>;
  timeFormat: '12h' | '24h';
  dateFormat: 'long' | 'short' | 'iso';
  sessionCompleteNotify: boolean;
  breakReminderNotify: boolean;
  dailyReminderNotify: boolean;
  soundEnabled: boolean;
  ambientSoundEnabled: boolean;
}

function buildInitialDraft(): OnboardingDraft {
  const user = authService.getUser();
  const regFull = user?.user_metadata?.full_name || '';
  const regDisplay = user?.user_metadata?.display_name || regFull.split(/\s+/)[0] || '';
  const defaultLayout = applyLayoutPreset('default');

  const base: OnboardingDraft = {
    step: 0,
    fullName: regFull,
    displayName: regDisplay,
    avatarUrl: user?.user_metadata?.avatar_url || '',
    bio: user?.user_metadata?.bio || '',
    goals: ['Programming and development'],
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
    preferredTimerMode: 'pomodoro',
    dailyGoalMinutes: 120,
    theme: 'dark',
    layoutPreset: 'default',
    visibleWidgets: { ...defaultLayout.visible },
    timeFormat: '12h',
    dateFormat: 'long',
    sessionCompleteNotify: true,
    breakReminderNotify: true,
    dailyReminderNotify: false,
    soundEnabled: true,
    ambientSoundEnabled: true,
  };

  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
      return {
        ...base,
        ...parsed,
        fullName: parsed.fullName || base.fullName,
        displayName: parsed.displayName || base.displayName,
        visibleWidgets: { ...base.visibleWidgets, ...(parsed.visibleWidgets || {}) },
      };
    }
  } catch {
    /* noop */
  }
  return base;
}

export function OnboardingModal({ onComplete }: { onComplete: () => void }) {
  const [draft, setDraft] = useState<OnboardingDraft>(() => buildInitialDraft());
  const [saving, setSaving] = useState(false);
  const [permissionState, setPermissionState] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  // Persist onboarding step progress so refreshing resumes from the last completed step
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(draft));
    } catch {
      /* noop */
    }
  }, [draft]);

  const totalSteps = 7;
  const step = Math.max(0, Math.min(totalSteps - 1, draft.step));
  const setStep = (next: number) => setDraft((d) => ({ ...d, step: next }));

  const finishAndSave = async () => {
    setSaving(true);
    try {
      const current = await repo.getSettings();
      const anyNotify =
        draft.sessionCompleteNotify || draft.breakReminderNotify || draft.dailyReminderNotify;

      const resolvedTheme =
        draft.theme === 'system' && typeof window !== 'undefined'
          ? window.matchMedia('(prefers-color-scheme: light)').matches
            ? 'light'
            : 'dark'
          : draft.theme === 'light'
            ? 'light'
            : 'dark';

      await repo.saveSettings({
        ...current,
        defaultFocusDuration: draft.focusMinutes,
        defaultBreakDuration: draft.shortBreakMinutes,
        longBreakDuration: draft.longBreakMinutes,
        sessionsBeforeLongBreak: draft.sessionsBeforeLongBreak,
        preferredTimerMode: draft.preferredTimerMode,
        dailyGoalMinutes: draft.dailyGoalMinutes,
        productivityGoals: draft.goals,
        theme: draft.theme,
        timeFormat: draft.timeFormat,
        dateFormat: draft.dateFormat,
        soundEnabled: draft.soundEnabled,
        defaultSoundPreset: draft.ambientSoundEnabled ? 'rain' : 'none',
        notifications: anyNotify,
        notificationPreferences: {
          ...current.notificationPreferences,
          enabled: anyNotify,
          sessionComplete: draft.sessionCompleteNotify,
          breakStart: draft.breakReminderNotify,
          breakComplete: draft.breakReminderNotify,
          dailyGoalReached: draft.dailyReminderNotify,
          soundEnabled: draft.soundEnabled,
        },
        greetingPreferences: {
          personalizedEnabled: true,
          activityMessagesEnabled: true,
          animationsEnabled: true,
          tone: 'motivational',
          preferredDisplayName: draft.displayName.trim() || draft.fullName.trim(),
        },
        onboardingCompleted: true,
      });

      applyTheme(resolvedTheme);

      const layout = applyLayoutPreset(draft.layoutPreset);
      layout.visible = { ...layout.visible, ...draft.visibleWidgets };
      saveDashboardLayout(layout);

      if (authService.getUser()) {
        await authService.updateUserProfile({
          full_name: draft.fullName.trim() || undefined,
          display_name: draft.displayName.trim() || undefined,
          avatar_url: draft.avatarUrl.trim() || undefined,
          bio: draft.bio.trim() || undefined,
          onboarding_completed: true,
          productivity_goals: draft.goals,
          last_login_at: new Date().toISOString(),
        });
        void persistenceManager.triggerSyncNow();
      }

      try {
        localStorage.setItem(COMPLETED_KEY, '1');
        localStorage.removeItem(PROGRESS_KEY);
      } catch {
        /* noop */
      }
      onComplete();
    } finally {
      setSaving(false);
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setPermissionState(perm);
  };

  const toggleGoal = (goal: string) => {
    setDraft((d) => ({
      ...d,
      goals: d.goals.includes(goal) ? d.goals.filter((g) => g !== goal) : [...d.goals, goal],
    }));
  };

  const selectPreset = (presetId: Exclude<LayoutPresetId, 'custom'>) => {
    const preset = applyLayoutPreset(presetId);
    setDraft((d) => ({
      ...d,
      layoutPreset: presetId,
      visibleWidgets: { ...preset.visible },
    }));
  };

  const stepLabels = [
    'Welcome',
    'Profile',
    'Goals',
    'Focus',
    'Workspace',
    'Alerts',
    'Review',
  ];

  const greetingName = draft.displayName.trim() || draft.fullName.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label="FocusFlow Personalized Onboarding"
    >
      <div
        data-page="onboarding"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 shadow-[var(--shadow-panel)] space-y-6 animate-modal-enter"
      >
        {/* Header + Progress Bar */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <BrandLogo size="sm" interactive={false} />
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                Step {step + 1} of {totalSteps} &middot; {stepLabels[step]}
              </span>
              <button
                type="button"
                onClick={() => void finishAndSave()}
                title="Skip setup and use defaults"
                aria-label="Skip onboarding"
                className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={totalSteps}>
            {stepLabels.map((lbl, idx) => (
              <div key={lbl} className="space-y-1">
                <div
                  className={cx(
                    'h-1.5 rounded-full transition-all duration-300',
                    idx <= step ? 'bg-[var(--sage)]' : 'bg-[var(--border)]',
                  )}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Step 1: Welcome */}
        {step === 0 && (
          <div className="space-y-5 py-2 animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--sage-soft)] border border-[var(--sage-border)] px-3.5 py-1 text-xs font-semibold text-[var(--sage)]">
              <Sparkles size={13} /> Workspace Setup
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)] leading-tight">
              Welcome to FocusFlow{greetingName ? `, ${greetingName}` : ''}!
            </h2>
            <p className="text-sm text-[var(--foreground-secondary)] leading-relaxed">
              Let&apos;s personalize your workspace and build a productivity experience that works for you.
              This takes less than a minute and can be updated anytime in Settings.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
                <Target size={16} className="text-[var(--sage)]" />
                <div className="font-semibold text-[var(--foreground)]">Goal-Aligned</div>
                <div className="text-[var(--muted-foreground)]">Tailored focus suggestions &amp; presets.</div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
                <LayoutGrid size={16} className="text-[var(--sand)]" />
                <div className="font-semibold text-[var(--foreground)]">Your Layout</div>
                <div className="text-[var(--muted-foreground)]">Choose theme, time format, and widgets.</div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <div className="font-semibold text-[var(--foreground)]">Auto-Saved</div>
                <div className="text-[var(--muted-foreground)]">Progress persists automatically.</div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Basic Profile */}
        {step === 1 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <User size={14} /> Basic Profile
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              How should FocusFlow greet you?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="font-medium text-[var(--foreground-secondary)]">Full Name</span>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  placeholder="Aryan Yadav"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-medium text-[var(--foreground-secondary)]">
                  Preferred Display Name
                </span>
                <input
                  type="text"
                  value={draft.displayName}
                  onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                  placeholder="Aryan"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
            </div>
            <label className="space-y-1 block text-xs">
              <span className="font-medium text-[var(--foreground-secondary)]">
                Profile Picture URL (optional)
              </span>
              <input
                type="url"
                value={draft.avatarUrl}
                onChange={(e) => setDraft({ ...draft, avatarUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </label>
            <label className="space-y-1 block text-xs">
              <span className="font-medium text-[var(--foreground-secondary)]">Short Bio (optional)</span>
              <textarea
                rows={2}
                value={draft.bio}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                placeholder="Building products and protecting deep focus hours..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </label>
          </div>
        )}

        {/* Step 3: Productivity Goals */}
        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Target size={14} /> Productivity Goals
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              What do you want to accomplish with FocusFlow?
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)]">
              Select one or more focus areas. All features remain unlocked regardless of selection.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {PRODUCTIVITY_GOALS.map((g) => {
                const selected = draft.goals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGoal(g)}
                    aria-pressed={selected}
                    className={cx(
                      'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left font-medium transition-all',
                      selected
                        ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <span>{g}</span>
                    {selected && <CheckCircle2 size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 4: Focus Preferences */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Clock size={14} /> Focus Preferences
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              Tune your focus rhythm &amp; daily target
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {TIMER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, preferredTimerMode: m.id })}
                  className={cx(
                    'rounded-xl border p-2.5 text-left transition-all',
                    draft.preferredTimerMode === m.id
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]',
                  )}
                >
                  <div className="font-semibold text-[var(--foreground)]">{m.label}</div>
                  <div className="text-[10px] text-[var(--muted-foreground)] mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Focus (min)</span>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={draft.focusMinutes}
                  onChange={(e) => setDraft({ ...draft, focusMinutes: Number(e.target.value) || 25 })}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Short Break</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={draft.shortBreakMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, shortBreakMinutes: Number(e.target.value) || 5 })
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Long Break</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={draft.longBreakMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, longBreakMinutes: Number(e.target.value) || 15 })
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Long Break Every</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={draft.sessionsBeforeLongBreak}
                  onChange={(e) =>
                    setDraft({ ...draft, sessionsBeforeLongBreak: Number(e.target.value) || 4 })
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                />
              </label>
            </div>

            <div className="space-y-2 text-xs">
              <div className="text-[var(--foreground-secondary)]">Daily Focus Goal (minutes)</div>
              <div className="grid grid-cols-4 gap-2">
                {[60, 120, 180, 240].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDraft({ ...draft, dailyGoalMinutes: m })}
                    className={cx(
                      'rounded-xl border py-2 font-mono font-semibold transition-all',
                      draft.dailyGoalMinutes === m
                        ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                    )}
                  >
                    {m / 60}h ({m}m)
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Workspace Preferences */}
        {step === 4 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <LayoutGrid size={14} /> Workspace Preferences
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              Customize theme, layout &amp; formats
            </h2>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['dark', 'light', 'system'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDraft({ ...draft, theme: t })}
                  className={cx(
                    'rounded-xl border py-2.5 capitalize font-semibold transition-all',
                    draft.theme === t
                      ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                  )}
                >
                  {t} Theme
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="text-[var(--foreground-secondary)]">Dashboard Layout Preset</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['default', 'focus', 'productivity', 'minimal'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={cx(
                      'rounded-xl border py-2 capitalize font-medium transition-all',
                      draft.layoutPreset === p
                        ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Time Format</span>
                <select
                  value={draft.timeFormat}
                  onChange={(e) =>
                    setDraft({ ...draft, timeFormat: e.target.value as '12h' | '24h' })
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                >
                  <option value="12h">12-hour (8:30 AM)</option>
                  <option value="24h">24-hour (08:30)</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="text-[var(--foreground-secondary)]">Date Format</span>
                <select
                  value={draft.dateFormat}
                  onChange={(e) =>
                    setDraft({ ...draft, dateFormat: e.target.value as 'long' | 'short' | 'iso' })
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
                >
                  <option value="long">Long (Tuesday, December 2, 2026)</option>
                  <option value="short">Short (Tue, Dec 2)</option>
                  <option value="iso">ISO (2026-12-02)</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="text-[var(--foreground-secondary)]">Visible Dashboard Widgets</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WIDGET_REGISTRY.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
                  >
                    <span className="text-[var(--foreground)]">{w.label}</span>
                    <Toggle
                      checked={draft.visibleWidgets[w.id]}
                      onChange={(checked) =>
                        setDraft((d) => ({
                          ...d,
                          visibleWidgets: { ...d.visibleWidgets, [w.id]: checked },
                        }))
                      }
                      label={`Show ${w.label}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Notifications & Sounds */}
        {step === 5 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Bell size={14} /> Notifications &amp; Audio
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              Stay informed without noisy interruptions
            </h2>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                <div>
                  <div className="font-semibold text-[var(--foreground)]">Focus Completion Alerts</div>
                  <div className="text-[var(--muted-foreground)]">Notify when a focus block finishes.</div>
                </div>
                <Toggle
                  checked={draft.sessionCompleteNotify}
                  onChange={(v) => setDraft({ ...draft, sessionCompleteNotify: v })}
                  label="Focus completion alerts"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                <div>
                  <div className="font-semibold text-[var(--foreground)]">Break Reminders</div>
                  <div className="text-[var(--muted-foreground)]">Gentle cue when breaks begin and end.</div>
                </div>
                <Toggle
                  checked={draft.breakReminderNotify}
                  onChange={(v) => setDraft({ ...draft, breakReminderNotify: v })}
                  label="Break reminders"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                <div>
                  <div className="font-semibold text-[var(--foreground)]">Daily Goal Milestones</div>
                  <div className="text-[var(--muted-foreground)]">Celebrate reaching your daily target.</div>
                </div>
                <Toggle
                  checked={draft.dailyReminderNotify}
                  onChange={(v) => setDraft({ ...draft, dailyReminderNotify: v })}
                  label="Daily productivity reminders"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                <div className="flex items-center gap-2.5">
                  <Headphones size={16} className="text-[var(--primary)]" />
                  <div>
                    <div className="font-semibold text-[var(--foreground)]">Sound Effects &amp; Ambient Audio</div>
                    <div className="text-[var(--muted-foreground)]">Enable completion chimes and offline soundscapes.</div>
                  </div>
                </div>
                <Toggle
                  checked={draft.soundEnabled}
                  onChange={(v) =>
                    setDraft({ ...draft, soundEnabled: v, ambientSoundEnabled: v })
                  }
                  label="Enable sound effects"
                />
              </div>
            </div>

            {permissionState === 'default' && (
              <div className="rounded-xl border border-[var(--border-hover)] bg-[var(--accent-soft)] p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[var(--foreground-secondary)]">
                  FocusFlow uses browser notifications only to alert you when timers or breaks complete — never for marketing.
                </span>
                <Button
                  type="button"
                  variant="subtle"
                  onClick={() => void handleRequestNotifications()}
                  className="text-xs px-3 py-1.5 shrink-0"
                >
                  Allow Notifications
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Step 7: Final Review */}
        {step === 6 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <CheckCircle2 size={14} /> Final Review
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)]">
              Your workspace is ready{greetingName ? `, ${greetingName}` : ''}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-1">
                <div className="text-[var(--muted-foreground)]">Profile &amp; Greeting</div>
                <div className="font-semibold text-[var(--foreground)]">
                  {greetingName || 'Generic Greeting'}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-1">
                <div className="text-[var(--muted-foreground)]">Focus Rhythm</div>
                <div className="font-semibold text-[var(--foreground)]">
                  {draft.focusMinutes}m focus &middot; {draft.shortBreakMinutes}m/{draft.longBreakMinutes}m breaks &middot; Goal {draft.dailyGoalMinutes}m
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-1">
                <div className="text-[var(--muted-foreground)]">Workspace Look</div>
                <div className="font-semibold text-[var(--foreground)] capitalize">
                  {draft.theme} theme &middot; {draft.layoutPreset} layout &middot; {draft.timeFormat}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-1">
                <div className="text-[var(--muted-foreground)]">Goals Selected</div>
                <div className="font-semibold text-[var(--foreground)] truncate">
                  {draft.goals.length > 0 ? draft.goals.join(', ') : 'General productivity'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
          {step > 0 ? (
            <Button variant="subtle" onClick={() => setStep(step - 1)} className="text-xs px-4">
              <ArrowLeft size={14} /> Back
            </Button>
          ) : (
            <span className="text-[11px] text-[var(--muted-foreground)]">
              Progress saves automatically
            </span>
          )}

          {step < totalSteps - 1 ? (
            <Button variant="gradient" onClick={() => setStep(step + 1)} className="text-xs px-5">
              Continue <ArrowRight size={14} />
            </Button>
          ) : (
            <Button
              variant="gradient"
              loading={saving}
              loadingText="Creating workspace..."
              onClick={() => void finishAndSave()}
              className="text-xs px-6 font-semibold"
            >
              Create My Workspace <Sparkles size={14} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
