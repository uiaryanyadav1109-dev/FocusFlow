import { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  Check,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  HabitCheckIn,
  HabitFrequency,
  HabitItem,
  HabitTargetPeriod,
  Tag,
  TaskItem,
} from '../../types';
import { TAGS } from '../../types';
import { addDaysToDateStr, getLocalDateStr } from '../../shared/planner';
import {
  HABIT_CATEGORIES,
  PREDEFINED_HABITS,
  computeHabitStreak,
  getHabitPeriodProgress,
  isHabitCheckedInOnDate,
  toggleHabitCheckIn,
} from '../../shared/habits';
import { Button, Card, cx } from '../ui/primitives';

interface HabitTrackerProps {
  habits: HabitItem[];
  checkIns: HabitCheckIn[];
  tasks: TaskItem[];
  onUpdateHabits: (habits: HabitItem[]) => void;
  onUpdateCheckIns: (checkIns: HabitCheckIn[]) => void;
  onStartHabitFocus?: (habit: HabitItem) => void;
}

export function HabitTracker({
  habits,
  checkIns,
  tasks,
  onUpdateHabits,
  onUpdateCheckIns,
  onStartHabitFocus,
}: HabitTrackerProps) {
  const todayKey = getLocalDateStr();
  const [viewFilter, setViewFilter] = useState<'active' | 'paused' | 'archived'>('active');

  // Create habit form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Productivity');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetPeriod, setTargetPeriod] = useState<HabitTargetPeriod>('daily');
  const [targetCount, setTargetCount] = useState(1);
  const [reminderTime, setReminderTime] = useState('');
  const [notes, setNotes] = useState('');
  const [linkedTag, setLinkedTag] = useState<Tag | ''>('');
  const [linkedTaskId, setLinkedTaskId] = useState('');

  const visibleHabits = useMemo(
    () =>
      habits.filter((h) => {
        if (viewFilter === 'archived') return Boolean(h.archived);
        if (viewFilter === 'paused') return !h.archived && Boolean(h.paused);
        return !h.archived && !h.paused;
      }),
    [habits, viewFilter],
  );

  const last21Days = useMemo(
    () => Array.from({ length: 21 }, (_, i) => addDaysToDateStr(todayKey, i - 20)),
    [todayKey],
  );

  const weeklyTotal = useMemo(() => {
    const start = addDaysToDateStr(todayKey, -6);
    return checkIns.filter((c) => c.dateKey >= start && c.dateKey <= todayKey).length;
  }, [checkIns, todayKey]);

  const monthlyTotal = useMemo(() => {
    const start = addDaysToDateStr(todayKey, -29);
    return checkIns.filter((c) => c.dateKey >= start && c.dateKey <= todayKey).length;
  }, [checkIns, todayKey]);

  const handleCreateHabit = () => {
    if (!title.trim()) return;
    const item: HabitItem = {
      id: `hab-${Date.now()}`,
      title: title.trim(),
      category,
      frequency,
      targetPeriod,
      targetCount: Math.max(1, targetCount),
      reminderTime: reminderTime || undefined,
      notes: notes.trim() || undefined,
      linkedTag: linkedTag || undefined,
      linkedTaskId: linkedTaskId || undefined,
      createdAt: Date.now(),
    };
    onUpdateHabits([item, ...habits]);
    setTitle('');
    setNotes('');
    setReminderTime('');
  };

  const handleAddPredefined = (preset: (typeof PREDEFINED_HABITS)[number]) => {
    if (habits.some((h) => h.title.toLowerCase() === preset.title.toLowerCase() && !h.archived)) {
      return;
    }
    const item: HabitItem = {
      ...preset,
      id: `hab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: Date.now(),
    };
    onUpdateHabits([item, ...habits]);
  };

  const handleToggleToday = (habitId: string) => {
    const { nextCheckIns } = toggleHabitCheckIn(checkIns, habitId, todayKey);
    onUpdateCheckIns(nextCheckIns);
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Analytics */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <CheckCircle2 size={15} /> Habit Tracker
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Build Quiet, Sustainable Consistency
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Track daily and weekly habits separately from tasks. Missed days are never penalized.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-center">
              <div className="font-mono text-base font-semibold text-[var(--primary)]">
                {weeklyTotal}
              </div>
              <div className="text-[10px] text-[var(--muted)] uppercase">7d Check-ins</div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-center">
              <div className="font-mono text-base font-semibold text-[var(--foreground)]">
                {monthlyTotal}
              </div>
              <div className="text-[10px] text-[var(--muted)] uppercase">30d Check-ins</div>
            </div>
          </div>
        </div>

        {/* Predefined Habits Quick Add */}
        <div className="space-y-2 border-t border-[var(--border)] pt-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            <Sparkles size={12} className="text-[var(--primary)]" /> Quick-Add Predefined Habits
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PREDEFINED_HABITS.map((p) => {
              const added = habits.some(
                (h) => h.title.toLowerCase() === p.title.toLowerCase() && !h.archived,
              );
              return (
                <button
                  key={p.title}
                  type="button"
                  disabled={added}
                  onClick={() => handleAddPredefined(p)}
                  className={cx(
                    'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors',
                    added
                      ? 'border-[var(--border)] bg-[var(--accent-soft)] text-[var(--primary)] opacity-75'
                      : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                  )}
                >
                  {added ? <Check size={12} /> : <Plus size={12} />}
                  <span>{p.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Custom Habit Creator */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateHabit()}
            placeholder="Create custom habit..."
            className="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            {HABIT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="custom">Custom</option>
          </select>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={1}
              max={31}
              value={targetCount}
              onChange={(e) => setTargetCount(Number(e.target.value))}
              className="w-16 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-2"
              title="Target count"
            />
            <select
              value={targetPeriod}
              onChange={(e) => setTargetPeriod(e.target.value as HabitTargetPeriod)}
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-2"
            >
              <option value="daily">/ day</option>
              <option value="weekly">/ week</option>
              <option value="monthly">/ month</option>
            </select>
          </div>
          <Button variant="primary" onClick={handleCreateHabit} disabled={!title.trim()} className="text-xs">
            <Plus size={14} /> Add Habit
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <input
            type="time"
            aria-label="Optional reminder time"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          />
          <select
            value={linkedTag}
            onChange={(e) => setLinkedTag(e.target.value as Tag | '')}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          >
            <option value="">Link Focus Category (optional)</option>
            {TAGS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={linkedTaskId}
            onChange={(e) => setLinkedTaskId(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          >
            <option value="">Link Task (optional)</option>
            {tasks.filter((t) => !t.completed).map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Habit note (optional)..."
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          />
        </div>
      </Card>

      {/* View Filter Tabs */}
      <div className="flex gap-1.5">
        {(
          [
            { id: 'active', label: `Active (${habits.filter((h) => !h.archived && !h.paused).length})` },
            { id: 'paused', label: `Paused (${habits.filter((h) => !h.archived && h.paused).length})` },
            { id: 'archived', label: `Archived (${habits.filter((h) => h.archived).length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewFilter(tab.id)}
            className={cx(
              'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
              viewFilter === tab.id
                ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Habit Cards */}
      {visibleHabits.length === 0 ? (
        <Card className="p-10 text-center text-xs text-[var(--muted)] border-dashed">
          No habits in this view. Add a predefined or custom habit above to begin tracking.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleHabits.map((habit) => {
            const doneToday = isHabitCheckedInOnDate(checkIns, habit.id, todayKey);
            const streak = computeHabitStreak(checkIns, habit.id, todayKey);
            const progress = getHabitPeriodProgress(habit, checkIns, todayKey);

            return (
              <Card key={habit.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                        {habit.category}
                      </span>
                      <span className="text-[11px] font-mono text-amber-400 inline-flex items-center gap-1">
                        <Flame size={11} /> {streak.currentStreak}d streak (best {streak.longestStreak}d)
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[var(--foreground)]">
                      {habit.title}
                    </h3>
                    <div className="text-[11px] text-[var(--muted)]">
                      Target: {progress.completed}/{progress.target} {habit.targetPeriod} ({progress.pct}%)
                      {habit.reminderTime && (
                        <span className="ml-2 inline-flex items-center gap-1">
                          <Bell size={10} /> {habit.reminderTime}
                        </span>
                      )}
                    </div>
                    {habit.notes && (
                      <div className="text-xs text-[var(--foreground-secondary)]">{habit.notes}</div>
                    )}
                  </div>

                  {!habit.archived && !habit.paused && (
                    <button
                      type="button"
                      onClick={() => handleToggleToday(habit.id)}
                      aria-pressed={doneToday}
                      className={cx(
                        'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all shrink-0',
                        doneToday
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground)] hover:border-[var(--primary)]',
                      )}
                    >
                      <Check size={14} />
                      <span>{doneToday ? 'Checked In' : 'Check In'}</span>
                    </button>
                  )}
                </div>

                {/* 21-day mini calendar */}
                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
                    Last 21 Days
                  </div>
                  <div className="grid grid-cols-21 gap-1 flex-wrap flex">
                    {last21Days.map((dKey) => {
                      const active = isHabitCheckedInOnDate(checkIns, habit.id, dKey);
                      return (
                        <button
                          key={dKey}
                          type="button"
                          title={`${dKey}: ${active ? 'Completed' : 'Not logged'}`}
                          onClick={() => {
                            const { nextCheckIns } = toggleHabitCheckIn(checkIns, habit.id, dKey);
                            onUpdateCheckIns(nextCheckIns);
                          }}
                          className={cx(
                            'h-3.5 w-3.5 rounded-sm border transition-colors',
                            active
                              ? 'border-[var(--primary)] bg-[var(--primary)]'
                              : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--border-hover)]',
                          )}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  {onStartHabitFocus && !habit.archived ? (
                    <button
                      type="button"
                      onClick={() => onStartHabitFocus(habit)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
                    >
                      <Play size={11} fill="currentColor" /> Focus on Habit
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-1.5">
                    {!habit.archived && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHabits(
                            habits.map((h) =>
                              h.id === habit.id ? { ...h, paused: !h.paused } : h,
                            ),
                          )
                        }
                        title={habit.paused ? 'Resume habit' : 'Pause habit'}
                        className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
                      >
                        <Pause size={11} className="inline mr-1" />
                        {habit.paused ? 'Resume' : 'Pause'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHabits(
                          habits.map((h) =>
                            h.id === habit.id ? { ...h, archived: !h.archived } : h,
                          ),
                        )
                      }
                      title={habit.archived ? 'Restore habit' : 'Archive habit'}
                      className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      <Archive size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateHabits(habits.filter((h) => h.id !== habit.id))}
                      title="Delete habit"
                      className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-rose-400"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Compact Habit Completion Widget for the main Dashboard Overview.
 */
export function HabitDashboardWidget({
  habits,
  checkIns,
  onToggleHabit,
  onOpenHabits,
}: {
  habits: HabitItem[];
  checkIns: HabitCheckIn[];
  onToggleHabit: (habitId: string) => void;
  onOpenHabits: () => void;
}) {
  const todayKey = getLocalDateStr();
  const active = habits.filter((h) => !h.archived && !h.paused).slice(0, 4);
  const doneCount = active.filter((h) => isHabitCheckedInOnDate(checkIns, h.id, todayKey)).length;

  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          <CheckCircle2 size={14} /> Today&apos;s Habits ({doneCount}/{active.length})
        </div>
        <button
          type="button"
          onClick={onOpenHabits}
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          Manage &rarr;
        </button>
      </div>

      {active.length === 0 ? (
        <p className="text-xs text-[var(--muted)]">
          No active habits yet. Open Habit Tracker to add daily or weekly habits.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {active.map((h) => {
            const done = isHabitCheckedInOnDate(checkIns, h.id, todayKey);
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onToggleHabit(h.id)}
                className={cx(
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors',
                  done
                    ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground)] hover:border-[var(--border-hover)]',
                )}
              >
                <span className="truncate font-medium">{h.title}</span>
                <Check size={14} className={done ? 'opacity-100' : 'opacity-30'} />
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
