import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  ListChecks,
  Play,
  Plus,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import type { Settings, Tag, TaskItem, TaskPriority } from '../../types';
import { TAGS } from '../../types';
import {
  addDaysToDateStr,
  buildDailyPlan,
  categorizePlannerTasks,
  getLocalDateStr,
  scoreTaskUrgency,
} from '../../shared/planner';
import { Button, Card, cx } from '../ui/primitives';

interface FocusPlanningProps {
  settings: Settings;
  tasks: TaskItem[];
  onUpdateTasks: (tasks: TaskItem[]) => void;
  onStartTaskFocus: (task: TaskItem) => void;
}

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  high: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  low: 'border-[var(--border)] bg-[var(--subtle-fill)] text-[var(--muted)]',
};

export function FocusPlanning({
  settings,
  tasks,
  onUpdateTasks,
  onStartTaskFocus,
}: FocusPlanningProps) {
  const todayStr = getLocalDateStr();
  const tomorrowStr = addDaysToDateStr(todayStr, 1);

  const [availableMinutes, setAvailableMinutes] = useState<number>(
    settings.dailyGoalMinutes || 180,
  );
  const [activeBucket, setActiveBucket] = useState<
    'today' | 'overdue' | 'upcoming' | 'unplanned' | 'completed'
  >('today');
  const [planWorkflowOpen, setPlanWorkflowOpen] = useState(false);

  // Quick add task for today
  const [newTitle, setNewTitle] = useState('');
  const [newMinutes, setNewMinutes] = useState(25);
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newTag, setNewTag] = useState<Tag>('Deep Work');
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(null);
  const [customDateValue, setCustomDateValue] = useState(tomorrowStr);

  const categorized = useMemo(
    () => categorizePlannerTasks(tasks, todayStr),
    [tasks, todayStr],
  );

  const todaysFocusTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed && t.isTodaysFocus)
        .sort((a, b) => (a.plannerOrder ?? 999) - (b.plannerOrder ?? 999))
        .slice(0, 3),
    [tasks],
  );

  const scheduledForToday = useMemo(
    () => [...categorized.overdue.filter((t) => t.isTodaysFocus), ...categorized.today],
    [categorized],
  );

  const plan = useMemo(
    () => buildDailyPlan(scheduledForToday, availableMinutes, todayStr),
    [scheduledForToday, availableMinutes, todayStr],
  );

  const completedMinutesToday = useMemo(
    () =>
      categorized.completedToday.reduce((sum, t) => sum + (t.estimatedMinutes || 25), 0),
    [categorized.completedToday],
  );

  const totalDayTasksCount = categorized.today.length + categorized.completedToday.length;
  const dailyProgressPct =
    totalDayTasksCount > 0
      ? Math.round((categorized.completedToday.length / totalDayTasksCount) * 100)
      : 0;

  const workloadPct =
    availableMinutes > 0
      ? Math.min(100, Math.round((plan.totalTaskMinutes / availableMinutes) * 100))
      : 100;

  const handleAddTodayTask = () => {
    if (!newTitle.trim()) return;
    const task: TaskItem = {
      id: `task-${Date.now()}`,
      title: newTitle.trim(),
      completed: false,
      status: 'todo',
      priority: newPriority,
      dueDate: todayStr,
      estimatedMinutes: newMinutes,
      actualMinutes: 0,
      subtasks: [],
      tag: newTag,
      createdAt: Date.now(),
      plannerOrder: categorized.today.length + 1,
    };
    onUpdateTasks([task, ...tasks]);
    setNewTitle('');
  };

  const handleToggleComplete = (id: string) => {
    onUpdateTasks(
      tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              status: !t.completed ? 'completed' : 'todo',
              completedAt: !t.completed ? Date.now() : undefined,
            }
          : t,
      ),
    );
  };

  const handleCyclePriority = (id: string) => {
    const order: TaskPriority[] = ['high', 'medium', 'low'];
    onUpdateTasks(
      tasks.map((t) => {
        if (t.id !== id) return t;
        const curr = t.priority || 'medium';
        const next = order[(order.indexOf(curr) + 1) % order.length];
        return { ...t, priority: next };
      }),
    );
  };

  const handleToggleTodaysFocus = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const currentlyPinned = Boolean(target.isTodaysFocus);
    if (!currentlyPinned && todaysFocusTasks.length >= 3) {
      return; // Keep Today's Focus limited to 1-3 most important tasks
    }
    onUpdateTasks(
      tasks.map((t) =>
        t.id === id
          ? { ...t, isTodaysFocus: !currentlyPinned, dueDate: t.dueDate || todayStr }
          : t,
      ),
    );
  };

  const handleMoveTaskDate = (id: string, targetDate: string) => {
    onUpdateTasks(
      tasks.map((t) =>
        t.id === id ? { ...t, dueDate: targetDate, isTodaysFocus: targetDate === todayStr ? t.isTodaysFocus : false } : t,
      ),
    );
    setRescheduleTaskId(null);
  };

  const handleMoveOrder = (list: TaskItem[], index: number, dir: -1 | 1) => {
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIdx, 0, moved);
    const orderMap = new Map<string, number>();
    reordered.forEach((t, i) => orderMap.set(t.id, i));
    onUpdateTasks(
      tasks.map((t) => (orderMap.has(t.id) ? { ...t, plannerOrder: orderMap.get(t.id) } : t)),
    );
  };

  const handleApplyPlanMyDay = () => {
    const pool = [...categorized.overdue, ...categorized.today, ...categorized.unplanned].sort(
      (a, b) => scoreTaskUrgency(b, todayStr) - scoreTaskUrgency(a, todayStr),
    );
    let budget = availableMinutes;
    const chosenIds = new Set<string>();
    const focusIds = new Set<string>();

    for (const task of pool) {
      const est = task.estimatedMinutes || 25;
      if (chosenIds.size === 0 || budget >= est) {
        chosenIds.add(task.id);
        budget -= est;
        if (focusIds.size < 3) focusIds.add(task.id);
      }
    }

    let orderCounter = 0;
    const updated = tasks.map((t) => {
      if (!chosenIds.has(t.id)) return t;
      const next = {
        ...t,
        dueDate: todayStr,
        isTodaysFocus: focusIds.has(t.id),
        plannerOrder: orderCounter,
      };
      orderCounter += 1;
      return next;
    });
    onUpdateTasks(updated);
    setPlanWorkflowOpen(false);
    setActiveBucket('today');
  };

  const visibleList =
    activeBucket === 'completed' ? categorized.completedToday : categorized[activeBucket];

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* 1. Header + Plan My Day CTA + Workload Summary */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <CalendarCheck size={15} /> Smart Daily Planner
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Plan a Realistic Day
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Prioritize 1&ndash;3 core outcomes, balance workload against available time, and launch directly into Focus Mode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs">
              <span className="text-[var(--muted)]">Available:</span>
              <select
                aria-label="Available focus time today"
                value={availableMinutes}
                onChange={(e) => setAvailableMinutes(Number(e.target.value))}
                className="bg-transparent font-mono font-semibold text-[var(--foreground)] focus:outline-none"
              >
                <option value={60}>1h (60m)</option>
                <option value={120}>2h (120m)</option>
                <option value={180}>3h (180m)</option>
                <option value={240}>4h (240m)</option>
                <option value={360}>6h (360m)</option>
                <option value={480}>8h (480m)</option>
              </select>
            </label>

            <Button
              variant="primary"
              onClick={() => setPlanWorkflowOpen((v) => !v)}
              className="px-4 py-2 text-xs"
            >
              <Sparkles size={14} /> Plan My Day
            </Button>
          </div>
        </div>

        {/* Workload vs Available Time + Daily Progress */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--foreground)]">Estimated Workload</span>
              <span
                className={cx(
                  'font-mono font-semibold tabular-nums',
                  plan.overCapacityMinutes > 0 ? 'text-amber-400' : 'text-[var(--primary)]',
                )}
              >
                {plan.totalTaskMinutes}m / {availableMinutes}m
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
              <div
                className={cx(
                  'h-full rounded-full transition-all duration-300',
                  plan.overCapacityMinutes > 0 ? 'bg-amber-400' : 'bg-[var(--primary)]',
                )}
                style={{ width: `${workloadPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>Includes {plan.totalBreakMinutes}m suggested breaks</span>
              <span>{plan.realisticTaskCount} of {scheduledForToday.length} fit budget</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--foreground)]">Daily Completion Progress</span>
              <span className="font-mono font-semibold text-[var(--primary)] tabular-nums">
                {dailyProgressPct}% ({categorized.completedToday.length}/{totalDayTasksCount})
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                style={{ width: `${dailyProgressPct}%` }}
              />
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {completedMinutesToday}m completed today &middot; {categorized.overdue.length} overdue
            </div>
          </div>
        </div>

        {/* Over-Capacity Warning */}
        {plan.overCapacityMinutes > 0 && (
          <div
            role="status"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-300"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangle size={16} className="shrink-0 text-amber-400 mt-0.5 sm:mt-0" />
              <span>
                You&apos;ve scheduled <strong>{plan.overCapacityMinutes}m</strong> more than your{' '}
                {availableMinutes}m available time. Consider moving lower-priority items to tomorrow.
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* Plan My Day Interactive Workflow */}
      {planWorkflowOpen && (
        <Card className="border-[var(--border-hover)] p-5 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                Rule-Based Daily Plan Proposal
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Prioritizes overdue items, High priority tasks, and shortest-fit wins within your {availableMinutes}m budget.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => setPlanWorkflowOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button variant="primary" onClick={handleApplyPlanMyDay} className="text-xs px-4">
                Apply Plan to Today
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* 2. Today's Focus (1-3 Most Important Tasks) */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Target size={14} /> Today&apos;s Focus ({todaysFocusTasks.length}/3)
          </div>
          <span className="text-[11px] text-[var(--muted)]">
            Pin up to 3 essential tasks using the star icon
          </span>
        </div>

        {todaysFocusTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] py-5 px-4 text-center text-xs text-[var(--muted)]">
            No focus priorities pinned yet. Star 1&ndash;3 tasks below or click &ldquo;Plan My Day&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {todaysFocusTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cx(
                        'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase',
                        PRIORITY_BADGE[task.priority || 'medium'],
                      )}
                    >
                      {task.priority || 'medium'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleTodaysFocus(task.id)}
                      aria-label="Remove from Today's Focus"
                      className="text-[var(--primary)] hover:opacity-80"
                    >
                      <Star size={14} fill="currentColor" />
                    </button>
                  </div>
                  <div className="text-sm font-medium text-[var(--foreground)]">{task.title}</div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {task.estimatedMinutes || 25}m &middot; {task.tag || 'Deep Work'}
                  </div>
                </div>

                <Button
                  variant="primary"
                  onClick={() => onStartTaskFocus(task)}
                  className="w-full py-2 text-xs"
                >
                  <Play size={12} fill="currentColor" /> Start Focus
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3. Quick Add to Today's Schedule */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddTodayTask()}
            placeholder="Add a task for today..."
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
          />
          <select
            aria-label="Estimated duration"
            value={newMinutes}
            onChange={(e) => setNewMinutes(Number(e.target.value))}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--foreground)] focus:outline-none"
          >
            <option value={15}>15m</option>
            <option value={25}>25m</option>
            <option value={45}>45m</option>
            <option value={60}>60m</option>
            <option value={90}>90m</option>
          </select>
          <select
            aria-label="Priority"
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--foreground)] focus:outline-none"
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            aria-label="Category"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value as Tag)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--foreground)] focus:outline-none"
          >
            {TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <Button variant="primary" onClick={handleAddTodayTask} className="px-4 py-2 text-xs">
            <Plus size={14} /> Add
          </Button>
        </div>
      </Card>

      {/* 4. Task Buckets & Realistic Daily Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Categorized Task Queue */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'today', label: `Today (${categorized.today.length})` },
                { id: 'overdue', label: `Overdue (${categorized.overdue.length})` },
                { id: 'upcoming', label: `Upcoming (${categorized.upcoming.length})` },
                { id: 'unplanned', label: `Unplanned (${categorized.unplanned.length})` },
                { id: 'completed', label: `Completed (${categorized.completedToday.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveBucket(tab.id)}
                className={cx(
                  'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
                  activeBucket === tab.id
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {visibleList.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[var(--muted)] border-dashed">
              No tasks in this view.
            </Card>
          ) : (
            <div className="space-y-2.5">
              {visibleList.map((task, idx) => (
                <Card key={task.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(task.id)}
                        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                        className={cx(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                          task.completed
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                            : 'border-[var(--border)] hover:border-[var(--primary)]',
                        )}
                      >
                        {task.completed && <CheckCircle2 size={13} />}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div
                          className={cx(
                            'text-sm font-medium',
                            task.completed
                              ? 'line-through text-[var(--muted)]'
                              : 'text-[var(--foreground)]',
                          )}
                        >
                          {task.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                          <button
                            type="button"
                            onClick={() => handleCyclePriority(task.id)}
                            title="Click to cycle priority"
                            className={cx(
                              'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase',
                              PRIORITY_BADGE[task.priority || 'medium'],
                            )}
                          >
                            {task.priority || 'medium'}
                          </button>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> {task.estimatedMinutes || 25}m
                          </span>
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={11} /> {task.dueDate}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!task.completed && (
                      <div className="flex items-center gap-1 shrink-0">
                        {activeBucket === 'today' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(visibleList, idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move task up"
                              className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] disabled:opacity-30"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(visibleList, idx, 1)}
                              disabled={idx === visibleList.length - 1}
                              aria-label="Move task down"
                              className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] disabled:opacity-30"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleTodaysFocus(task.id)}
                          aria-label={
                            task.isTodaysFocus ? "Unpin from Today's Focus" : "Pin to Today's Focus"
                          }
                          title="Pin to Today's Focus (max 3)"
                          className={cx(
                            'rounded-lg p-1.5 transition-colors',
                            task.isTodaysFocus
                              ? 'text-[var(--primary)] bg-[var(--accent-soft)]'
                              : 'text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]',
                          )}
                        >
                          <Star size={14} fill={task.isTodaysFocus ? 'currentColor' : 'none'} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setRescheduleTaskId(rescheduleTaskId === task.id ? null : task.id)
                          }
                          aria-label="Move to another date"
                          title="Move to Tomorrow or another date"
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]"
                        >
                          <ArrowRight size={14} />
                        </button>

                        <Button
                          variant="primary"
                          onClick={() => onStartTaskFocus(task)}
                          className="px-2.5 py-1.5 text-[11px]"
                        >
                          <Play size={11} fill="currentColor" /> Focus
                        </Button>
                      </div>
                    )}
                  </div>

                  {rescheduleTaskId === task.id && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2.5 text-xs">
                      <span className="text-[var(--muted)]">Move to:</span>
                      <button
                        type="button"
                        onClick={() => handleMoveTaskDate(task.id, todayStr)}
                        className="rounded-lg border border-[var(--border)] px-2.5 py-1 hover:border-[var(--primary)]"
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTaskDate(task.id, tomorrowStr)}
                        className="rounded-lg border border-[var(--border)] px-2.5 py-1 hover:border-[var(--primary)]"
                      >
                        Tomorrow
                      </button>
                      <input
                        type="date"
                        value={customDateValue}
                        onChange={(e) => setCustomDateValue(e.target.value)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleMoveTaskDate(task.id, customDateValue)}
                        className="rounded-lg bg-[var(--primary)] px-2.5 py-1 font-medium text-[var(--primary-foreground)]"
                      >
                        Apply Date
                      </button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Right col: Realistic Daily Completion Timeline */}
        <Card className="p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <ListChecks size={14} /> Realistic Schedule
            </div>
            <span className="font-mono text-[11px] text-[var(--muted)]">
              {plan.totalScheduledMinutes}m total
            </span>
          </div>

          {plan.timeline.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] py-8 px-4 text-center text-xs text-[var(--muted)]">
              Schedule tasks for today to generate a realistic timeline with break intervals.
            </div>
          ) : (
            <div className="space-y-2">
              {plan.timeline.map((block) => (
                <div
                  key={block.id}
                  className={cx(
                    'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs',
                    block.type === 'break'
                      ? 'border-dashed border-[var(--border)] bg-transparent text-[var(--muted)]'
                      : block.fitsInBudget
                      ? 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground)]'
                      : 'border-amber-500/30 bg-amber-500/5 text-amber-300',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {block.type === 'break' ? (
                      <Coffee size={13} className="shrink-0 text-amber-400" />
                    ) : (
                      <Clock size={13} className="shrink-0 text-[var(--primary)]" />
                    )}
                    <span className="truncate">{block.title}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px]">{block.minutes}m</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
