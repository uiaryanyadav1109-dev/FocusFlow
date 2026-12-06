import { Check, CheckCircle2 } from 'lucide-react';
import type { HabitCheckIn, HabitItem } from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import { isHabitCheckedInOnDate } from '../../shared/habits';
import { Card, cx } from '../ui/primitives';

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
          <CheckCircle2 size={14} aria-hidden="true" /> Today&apos;s Habits ({doneCount}/{active.length})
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
                aria-pressed={done}
                onClick={() => onToggleHabit(h.id)}
                className={cx(
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-all duration-150 active:scale-[0.98]',
                  done
                    ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground)] hover:border-[var(--border-hover)]',
                )}
              >
                <span className="truncate font-medium">{h.title}</span>
                <Check size={14} aria-hidden="true" className={done ? 'opacity-100' : 'opacity-30'} />
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
