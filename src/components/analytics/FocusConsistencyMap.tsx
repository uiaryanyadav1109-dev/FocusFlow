import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Grid,
  TrendingUp,
} from 'lucide-react';
import type { SessionRecord, TaskItem } from '../../types';
import { DAY, startOfDay } from '../../utils/analytics';
import { dur } from '../../utils/time';
import {
  buildDailyActivityMap,
  computeHeatmapSummary,
  getMonthCalendarDays,
  type DayActivityRecord,
} from '../../shared/heatmap';
import { getLocalDateStr } from '../../shared/planner';
import { Badge, Card, cx } from '../ui/primitives';

interface FocusConsistencyMapProps {
  history: SessionRecord[];
  tasks?: TaskItem[];
  onSelectDate?: (timestamp: number) => void;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-[var(--border)] bg-[var(--background-secondary)]',
  1: 'border-emerald-500/30 bg-emerald-500/20 text-[var(--foreground)]',
  2: 'border-emerald-500/50 bg-emerald-500/40 text-[var(--foreground)]',
  3: 'border-emerald-500/75 bg-emerald-500/70 text-[var(--primary-foreground)] font-semibold',
  4: 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] font-bold',
};

export function FocusConsistencyMap({
  history,
  tasks = [],
  onSelectDate,
}: FocusConsistencyMapProps) {
  const todayDate = new Date();
  const [viewMode, setViewMode] = useState<'heatmap' | 'calendar'>('heatmap');
  const [range, setRange] = useState<'30d' | '70d' | '365d'>('70d');
  const [calYear, setCalYear] = useState(todayDate.getFullYear());
  const [calMonth, setCalMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getLocalDateStr(todayDate));
  const [hoveredDay, setHoveredDay] = useState<DayActivityRecord | null>(null);

  const now = Date.now();
  const dayMap = useMemo(() => buildDailyActivityMap(history, tasks), [history, tasks]);
  const summary = useMemo(() => computeHeatmapSummary(history, tasks, now), [history, tasks, now]);

  const heatmapDays = useMemo(() => {
    const count = range === '30d' ? 28 : range === '70d' ? 70 : 364;
    const todayStart = startOfDay(now);
    const startTs = todayStart - (count - 1) * DAY;
    const result: DayActivityRecord[] = [];

    for (let i = 0; i < count; i += 1) {
      const ts = startTs + i * DAY;
      const key = getLocalDateStr(new Date(ts));
      const existing = dayMap.get(key);
      result.push(
        existing || {
          dateKey: key,
          timestamp: ts,
          focusedMs: 0,
          focusMinutes: 0,
          sessionsCount: 0,
          completedSessionsCount: 0,
          tasksCompletedCount: 0,
          intensityLevel: 0,
          sessions: [],
          completedTasks: [],
        },
      );
    }
    return result;
  }, [dayMap, now, range]);

  const calendarCells = useMemo(() => getMonthCalendarDays(calYear, calMonth), [calYear, calMonth]);

  const selectedDayData: DayActivityRecord = useMemo(() => {
    const existing = dayMap.get(selectedDateKey);
    if (existing) return existing;
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return {
      dateKey: selectedDateKey,
      timestamp: new Date(y, m - 1, d).getTime(),
      focusedMs: 0,
      focusMinutes: 0,
      sessionsCount: 0,
      completedSessionsCount: 0,
      tasksCompletedCount: 0,
      intensityLevel: 0,
      sessions: [],
      completedTasks: [],
    };
  }, [dayMap, selectedDateKey]);

  const handleSelectDay = (day: DayActivityRecord) => {
    setSelectedDateKey(day.dateKey);
    onSelectDate?.(day.timestamp);
  };

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedDateFormatted = new Date(selectedDayData.timestamp).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Card className="p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-xl text-[var(--foreground)]">
            Focus Heatmap &amp; Productivity Calendar
          </h3>
          <p className="text-xs text-[var(--foreground-secondary)]">
            Real historical focus minutes, completed sessions, and finished tasks. Click any day for a full breakdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('heatmap')}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                viewMode === 'heatmap'
                  ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                  : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              <Grid size={13} /> Heatmap
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                viewMode === 'calendar'
                  ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                  : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              <CalendarIcon size={13} /> Calendar
            </button>
          </div>

          {viewMode === 'heatmap' && (
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-1">
              {(
                [
                  { id: '30d', label: '4 Weeks' },
                  { id: '70d', label: '10 Weeks' },
                  { id: '365d', label: 'Year' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={cx(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    range === r.id
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Current Streak</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-lg font-semibold text-amber-400">
            <Flame size={15} /> {summary.currentStreak}d
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Longest Streak</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--foreground)]">
            {summary.longestStreak}d
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Total Focus</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--primary)]">
            {summary.totalFocusHours}h
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Active Days</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--foreground)]">
            {summary.activeDays}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Weekly Trend</div>
          <div className="mt-1 flex items-center gap-1 font-mono text-sm font-semibold text-[var(--foreground)]">
            <TrendingUp size={13} className="text-[var(--primary)]" />
            {summary.thisWeekMinutes}m
            <span className="text-[10px] font-normal text-[var(--muted)]">
              vs {summary.lastWeekMinutes}m
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Peak Rhythm</div>
          <div className="mt-1 truncate text-xs font-medium text-[var(--foreground)]">
            {summary.mostProductiveDayOfWeek || '—'} &middot;{' '}
            {summary.mostProductiveHourLabel || '—'}
          </div>
        </div>
      </div>

      {/* Heatmap View */}
      {viewMode === 'heatmap' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
            <span>
              {hoveredDay
                ? `${hoveredDay.dateKey}: ${dur(hoveredDay.focusedMs)} · ${hoveredDay.sessionsCount} sessions · ${hoveredDay.tasksCompletedCount} tasks`
                : 'Hover or click any day square for details'}
            </span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={cx('h-3 w-3 rounded-sm border', INTENSITY_CLASSES[lvl])}
                />
              ))}
              <span>More (2h+)</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
              {heatmapDays.map((day) => {
                const isSelected = day.dateKey === selectedDateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    aria-label={`${day.dateKey}: ${day.focusMinutes} minutes, ${day.sessionsCount} sessions, ${day.tasksCompletedCount} tasks`}
                    title={`${day.dateKey}: ${day.focusMinutes}m · ${day.sessionsCount} sessions · ${day.tasksCompletedCount} tasks`}
                    className={cx(
                      'h-3.5 w-3.5 rounded-sm border transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                      INTENSITY_CLASSES[day.intensityLevel],
                      isSelected && 'ring-2 ring-[var(--primary)] ring-offset-1 ring-offset-[var(--surface)]',
                    )}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalYear((y) => y - 1)}
                aria-label="Previous year"
                className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                &laquo; {calYear - 1}
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                <ChevronLeft size={14} />
              </button>
            </div>

            <div className="font-serif text-lg text-[var(--foreground)]">{monthLabel}</div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setCalYear((y) => y + 1)}
                aria-label="Next year"
                className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                {calYear + 1} &raquo;
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((dateKey, idx) => {
              if (!dateKey) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-xl" />;
              }
              const dayNum = Number(dateKey.split('-')[2]);
              const data = dayMap.get(dateKey);
              const level = data?.intensityLevel ?? 0;
              const isSelected = dateKey === selectedDateKey;
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() =>
                    handleSelectDay(
                      data || {
                        dateKey,
                        timestamp: new Date(calYear, calMonth, dayNum).getTime(),
                        focusedMs: 0,
                        focusMinutes: 0,
                        sessionsCount: 0,
                        completedSessionsCount: 0,
                        tasksCompletedCount: 0,
                        intensityLevel: 0,
                        sessions: [],
                        completedTasks: [],
                      },
                    )
                  }
                  className={cx(
                    'flex h-14 sm:h-16 flex-col justify-between rounded-xl border p-1.5 text-left transition-all hover:border-[var(--border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    INTENSITY_CLASSES[level],
                    isSelected && 'ring-2 ring-[var(--primary)]',
                  )}
                >
                  <span className="text-[11px] font-mono">{dayNum}</span>
                  {data && (data.focusMinutes > 0 || data.tasksCompletedCount > 0) && (
                    <span className="truncate text-[10px] opacity-90">
                      {data.focusMinutes}m
                      {data.tasksCompletedCount > 0 ? ` · ${data.tasksCompletedCount}t` : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Day Detailed Activity Breakdown */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <div className="text-xs font-semibold text-[var(--foreground)]">
              {selectedDateFormatted}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {selectedDayData.focusMinutes}m focused &middot; {selectedDayData.completedSessionsCount}{' '}
              completed session{selectedDayData.completedSessionsCount === 1 ? '' : 's'} &middot;{' '}
              {selectedDayData.tasksCompletedCount} task
              {selectedDayData.tasksCompletedCount === 1 ? '' : 's'} completed
            </div>
          </div>
          <div className="text-[11px] font-mono text-[var(--muted)]">
            This month: {summary.thisMonthMinutes}m (prev: {summary.lastMonthMinutes}m)
          </div>
        </div>

        {selectedDayData.sessions.length === 0 && selectedDayData.completedTasks.length === 0 ? (
          <p className="py-3 text-center text-xs text-[var(--muted)]">
            No recorded focus activity on this date. Rest and pauses are part of sustainable progress.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Sessions on selected date */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                <Clock size={12} /> Sessions ({selectedDayData.sessions.length})
              </div>
              {selectedDayData.sessions.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">No sessions on this day.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDayData.sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[var(--foreground)]">{s.goal}</div>
                        <div className="text-[10px] text-[var(--muted)]">{s.tag}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px]">{dur(s.focusedMs)}</span>
                        <Badge tone={s.completed ? 'emerald' : 'neutral'}>
                          {s.completed ? 'Done' : 'Partial'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Completed tasks on selected date */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                <CheckCircle2 size={12} /> Completed Tasks ({selectedDayData.completedTasks.length})
              </div>
              {selectedDayData.completedTasks.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">No completed tasks recorded on this day.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDayData.completedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[var(--foreground)]">{t.title}</span>
                      <span className="shrink-0 text-[10px] text-[var(--primary)]">
                        {t.tag || 'Task'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
