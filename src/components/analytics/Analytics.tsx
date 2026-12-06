import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  Flame,
  ListChecks,
  PieChart,
  Printer,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { SessionRecord, Settings, TaskItem } from '../../types';
import {
  DAY,
  generateInsights,
  hourlyDistribution,
  sanitizeSessionRecords,
  startOfDay,
  summarize,
  tagBreakdown,
} from '../../utils/analytics';
import { calculateStreak } from '../../utils/gamification';
import { getLocalDateStr } from '../../shared/planner';
import { dur } from '../../utils/time';
import { Badge, Button, Card, Chip, Label, cx } from '../ui/primitives';

type PeriodKey = '7d' | '30d' | 'all' | 'custom';

interface AnalyticsProps {
  history: SessionRecord[];
  settings?: Settings;
  tasks?: TaskItem[];
}

export function Analytics({ history, settings, tasks = [] }: AnalyticsProps) {
  const [period, setPeriod] = useState<PeriodKey>('7d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date(Date.now() - 13 * DAY);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => getLocalDateStr());
  const [dismissedInsights, setDismissedInsights] = useState<string[]>([]);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const now = Date.now();
  const dailyGoalMinutes = settings?.dailyGoalMinutes || 120;
  const weeklyGoalMinutes = dailyGoalMinutes * 7;

  const cleanHistory = useMemo(() => sanitizeSessionRecords(history), [history]);

  const { fromTimestamp, toTimestamp, prevFromTimestamp, prevToTimestamp, rangeDays } = useMemo(() => {
    if (period === '7d') {
      const from = startOfDay(now - 6 * DAY);
      return {
        fromTimestamp: from,
        toTimestamp: Infinity,
        prevFromTimestamp: from - 7 * DAY,
        prevToTimestamp: from,
        rangeDays: 7,
      };
    }
    if (period === '30d') {
      const from = startOfDay(now - 29 * DAY);
      return {
        fromTimestamp: from,
        toTimestamp: Infinity,
        prevFromTimestamp: from - 30 * DAY,
        prevToTimestamp: from,
        rangeDays: 30,
      };
    }
    if (period === 'custom') {
      const s = new Date(`${customStart}T00:00:00`).getTime();
      const e = new Date(`${customEnd}T23:59:59.999`).getTime();
      const validStart = Number.isFinite(s) ? s : startOfDay(now - 6 * DAY);
      const validEnd = Number.isFinite(e) && e >= validStart ? e + 1 : now + 1;
      const span = Math.max(DAY, validEnd - validStart);
      return {
        fromTimestamp: validStart,
        toTimestamp: validEnd,
        prevFromTimestamp: validStart - span,
        prevToTimestamp: validStart,
        rangeDays: Math.max(1, Math.round(span / DAY)),
      };
    }
    const oldest = cleanHistory.reduce((min, r) => Math.min(min, r.startedAt), now);
    const spanDays = Math.max(1, Math.ceil((now - startOfDay(oldest)) / DAY) + 1);
    return {
      fromTimestamp: 0,
      toTimestamp: Infinity,
      prevFromTimestamp: 0,
      prevToTimestamp: 0,
      rangeDays: spanDays,
    };
  }, [period, customStart, customEnd, now, cleanHistory]);

  const filteredHistory = useMemo(
    () => cleanHistory.filter((r) => r.startedAt >= fromTimestamp && r.startedAt < toTimestamp),
    [cleanHistory, fromTimestamp, toTimestamp],
  );

  const summary = useMemo(
    () => summarize(filteredHistory, fromTimestamp, toTimestamp),
    [filteredHistory, fromTimestamp, toTimestamp],
  );

  const prevSummary = useMemo(() => {
    if (period === 'all' || prevToTimestamp <= prevFromTimestamp) return null;
    const prev = summarize(cleanHistory, prevFromTimestamp, prevToTimestamp);
    return prev.sessions > 0 ? prev : null;
  }, [cleanHistory, period, prevFromTimestamp, prevToTimestamp]);

  const streak = useMemo(() => calculateStreak(cleanHistory, now), [cleanHistory, now]);

  // Build daily chart series for the selected period (up to 30 bars for readability)
  const chartSeries = useMemo(() => {
    const endAnchor = toTimestamp === Infinity ? now : Math.min(now, toTimestamp - 1);
    const count = Math.min(30, Math.max(1, rangeDays));
    const anchorDate = new Date(endAnchor);
    const points: { date: string; dayLabel: string; focusedMs: number; sessions: number }[] = [];

    for (let i = count - 1; i >= 0; i--) {
      const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - i);
      const end = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - i + 1);
      const sMs = start.getTime();
      const eMs = end.getTime();
      const dayRecords = filteredHistory.filter((r) => r.startedAt >= sMs && r.startedAt < eMs);
      const focusedMs = dayRecords.reduce((acc, r) => acc + r.focusedMs, 0);

      points.push({
        date: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        dayLabel:
          count <= 10
            ? start.toLocaleDateString('en-US', { weekday: 'short' })
            : String(start.getDate()),
        focusedMs,
        sessions: dayRecords.length,
      });
    }
    return points;
  }, [filteredHistory, toTimestamp, now, rangeDays]);

  const tags = useMemo(() => tagBreakdown(filteredHistory), [filteredHistory]);
  const hours = useMemo(() => hourlyDistribution(filteredHistory), [filteredHistory]);
  const insights = useMemo(
    () =>
      generateInsights(cleanHistory, dailyGoalMinutes, now).filter(
        (ins) => !dismissedInsights.includes(ins.id),
      ),
    [cleanHistory, dailyGoalMinutes, now, dismissedInsights],
  );

  // Productivity Patterns (strictly observed from filteredHistory)
  const patterns = useMemo(() => {
    if (filteredHistory.length === 0) {
      return null;
    }

    const weekdayTotals: Record<string, number> = {};
    const durationFreq: Record<number, number> = {};
    const activeDays = new Set<string>();

    for (const r of filteredHistory) {
      const d = new Date(r.startedAt);
      const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
      weekdayTotals[weekday] = (weekdayTotals[weekday] || 0) + r.focusedMs;

      const mins = Math.round(r.plannedMs / 60_000);
      durationFreq[mins] = (durationFreq[mins] || 0) + 1;

      activeDays.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
    }

    const bestWeekday = Object.entries(weekdayTotals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
    const commonDuration = Object.entries(durationFreq).sort((a, b) => b[1] - a[1])[0]?.[0];

    let bestHour = -1;
    let bestHourVal = 0;
    hours.forEach((v, h) => {
      if (v > bestHourVal) {
        bestHourVal = v;
        bestHour = h;
      }
    });

    const consistencyPct = Math.min(100, Math.round((activeDays.size / Math.max(1, rangeDays)) * 100));
    const goalDaysMet = chartSeries.filter(
      (p) => Math.round(p.focusedMs / 60_000) >= dailyGoalMinutes,
    ).length;
    const goalCompletionRate = Math.round((goalDaysMet / Math.max(1, chartSeries.length)) * 100);

    return {
      bestWeekday,
      commonDuration: commonDuration ? `${commonDuration}m` : '—',
      bestHourLabel:
        bestHour >= 0
          ? `${String(bestHour).padStart(2, '0')}:00 – ${String((bestHour + 1) % 24).padStart(2, '0')}:00`
          : '—',
      consistencyPct,
      goalDaysMet,
      goalCompletionRate,
    };
  }, [filteredHistory, hours, rangeDays, chartSeries, dailyGoalMinutes]);

  // Task Productivity (strictly from tasks prop)
  const taskMetrics = useMemo(() => {
    const todayStr = getLocalDateStr();
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const overdue = tasks.filter((t) => !t.completed && Boolean(t.dueDate && t.dueDate < todayStr)).length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const createdInRange = tasks.filter(
      (t) => (t.createdAt ?? 0) >= fromTimestamp && (t.createdAt ?? 0) < toTimestamp,
    ).length;
    const completedInRange = tasks.filter(
      (t) => t.completed && (t.completedAt ?? 0) >= fromTimestamp && (t.completedAt ?? 0) < toTimestamp,
    ).length;

    return { total, completed, overdue, completionPct, createdInRange, completedInRange };
  }, [tasks, fromTimestamp, toTimestamp]);

  const weeklySummary = useMemo(() => summarize(cleanHistory, startOfDay(now - 6 * DAY)), [cleanHistory, now]);
  const weeklyGoalPct = Math.min(
    100,
    Math.round((weeklySummary.focusedMs / 60_000 / Math.max(1, weeklyGoalMinutes)) * 100),
  );

  const maxDailyMs = Math.max(dailyGoalMinutes * 60_000, ...chartSeries.map((d) => d.focusedMs));
  const maxHourMs = Math.max(1, ...hours);
  const dailyAvgMs = Math.round(summary.focusedMs / Math.max(1, rangeDays));
  const goalLinePct = Math.min(100, Math.round(((dailyGoalMinutes * 60_000) / Math.max(1, maxDailyMs)) * 100));

  const focusDeltaPct =
    prevSummary && prevSummary.focusedMs > 0
      ? Math.round(((summary.focusedMs - prevSummary.focusedMs) / prevSummary.focusedMs) * 100)
      : null;
  const sessionsDelta = prevSummary ? summary.completed - prevSummary.completed : null;

  const selectedSession = filteredHistory.find((s) => s.id === selectedSessionId) ?? null;

  // Export handlers respecting selected date range
  const handleExportCSV = () => {
    const headers = ['ID', 'Started', 'Goal', 'Tag', 'Planned (min)', 'Focused (min)', 'Completed', 'Check-ins Heeded'];
    const rows = filteredHistory.map((r) => [
      r.id,
      new Date(r.startedAt).toISOString(),
      `"${r.goal.replace(/"/g, '""')}"`,
      r.tag,
      Math.round(r.plannedMs / 60_000),
      Math.round(r.focusedMs / 60_000),
      r.completed ? 'Yes' : 'No',
      r.nudgesHeeded || 0,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-analytics-${period}-${getLocalDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      period,
      summary,
      sessions: filteredHistory,
      taskMetrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-analytics-${period}-${getLocalDateStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-page="analytics" className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header, Date-Range Selector & Export */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
            Productivity Analytics
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Calculated strictly from your verified focus sessions and tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Chip active={period === '7d'} onClick={() => setPeriod('7d')}>
              7 Days
            </Chip>
            <Chip active={period === '30d'} onClick={() => setPeriod('30d')}>
              30 Days
            </Chip>
            <Chip active={period === 'all'} onClick={() => setPeriod('all')}>
              All Time
            </Chip>
            <Chip active={period === 'custom'} onClick={() => setPeriod('custom')}>
              Custom
            </Chip>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              disabled={filteredHistory.length === 0}
              title="Export filtered sessions as CSV"
            >
              <Download size={13} /> CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportJSON}
              disabled={filteredHistory.length === 0}
              title="Export analytics report as JSON"
            >
              <FileJson size={13} /> JSON
            </Button>
            <Button
              variant="tertiary"
              size="sm"
              onClick={() => window.print()}
              title="Print analytics report"
            >
              <Printer size={13} /> Print
            </Button>
          </div>
        </div>
      </div>

      {period === 'custom' && (
        <Card className="p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--foreground-secondary)]">Custom Date Range:</span>
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)]">From</span>
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 text-xs text-[var(--foreground)]"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)]">To</span>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={getLocalDateStr()}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 text-xs text-[var(--foreground)]"
            />
          </label>
          <span className="text-[var(--muted)] ml-auto">
            {rangeDays} day{rangeDays === 1 ? '' : 's'} selected
          </span>
        </Card>
      )}

      {/* 2. Key Productivity Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Card className="p-4 space-y-1">
          <Label>Total Focus</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--foreground)]">
            {dur(summary.focusedMs)}
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            {focusDeltaPct !== null ? (
              <span
                className={cx(
                  'inline-flex items-center gap-0.5 font-medium',
                  focusDeltaPct >= 0 ? 'text-[var(--sage)]' : 'text-[var(--terracotta)]',
                )}
              >
                {focusDeltaPct >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {focusDeltaPct >= 0 ? `+${focusDeltaPct}%` : `${focusDeltaPct}%`} vs prev
              </span>
            ) : (
              <span className="text-[var(--muted)]">{summary.sessions} sessions</span>
            )}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Completed</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--lavender-muted)]">
            {summary.completed}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            {sessionsDelta !== null
              ? `${sessionsDelta >= 0 ? `+${sessionsDelta}` : sessionsDelta} vs prev`
              : `${Math.round(summary.completionRate * 100)}% completion rate`}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Avg Session</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--foreground)]">
            {dur(summary.avgDurationMs)}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            {summary.heeded} check-ins heeded
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Daily Avg</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--teal-muted)]">
            {dur(dailyAvgMs)}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            Target: {dailyGoalMinutes}m/day
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Current Streak</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--terracotta)]">
            {streak.currentStreak}d
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            Best: {streak.longestStreak}d
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Goal Hit Rate</Label>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--sage)]">
            {patterns ? `${patterns.goalCompletionRate}%` : '0%'}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            {patterns ? `${patterns.goalDaysMet}/${chartSeries.length} days` : 'No goal days yet'}
          </div>
        </Card>
      </div>

      {/* 3. Focus Time Visualization */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-[var(--lavender-muted)]" />
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              Focus Duration ({chartSeries.length}-Day Window)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--teal-muted)]" /> Goal Met ({dailyGoalMinutes}m+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--lavender-muted)]" /> Below Goal
            </span>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] py-10 px-4 text-center text-xs text-[var(--muted-foreground)]">
            No focus sessions recorded in this date range. Complete a focus session to populate daily trends.
          </div>
        ) : (
          <div className="relative pt-6">
            <div
              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[var(--teal-muted)] z-0 flex justify-end"
              style={{ bottom: `calc(${goalLinePct * 0.72}% + 28px)` }}
            >
              <span className="-mt-4 rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--teal-muted)] border border-[var(--teal-muted-border)]">
                Goal {dailyGoalMinutes}m
              </span>
            </div>

            <div className="relative z-10 flex items-end gap-1.5 sm:gap-2.5 h-48 border-b border-[var(--border)] pb-2">
              {chartSeries.map((d, idx) => {
                const pct = d.focusedMs > 0 ? Math.max(6, Math.round((d.focusedMs / maxDailyMs) * 100)) : 3;
                const metGoal = Math.round(d.focusedMs / 60_000) >= dailyGoalMinutes;
                const isHovered = hoveredDayIdx === idx;
                return (
                  <div
                    key={`${d.date}-${idx}`}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                    className="relative flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  >
                    {isHovered && (
                      <div className="absolute -top-11 z-20 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] shadow-lg pointer-events-none">
                        <div className="font-semibold text-[var(--foreground)]">{d.date}</div>
                        <div className="text-[var(--foreground-secondary)]">
                          {dur(d.focusedMs)} &middot; {d.sessions} session{d.sessions === 1 ? '' : 's'}
                        </div>
                      </div>
                    )}
                    <div
                      className={cx(
                        'w-full rounded-t-md transition-all duration-300',
                        d.focusedMs === 0
                          ? 'bg-[var(--background-secondary)]'
                          : metGoal
                            ? 'bg-[var(--teal-muted)]'
                            : 'bg-[var(--lavender-muted)] group-hover:bg-[var(--teal-muted)]',
                      )}
                      style={{ height: `${pct}%` }}
                      role="img"
                      aria-label={`${d.date}: ${dur(d.focusedMs)} across ${d.sessions} sessions`}
                    />
                    <span className="text-[10px] text-[var(--muted)] font-mono truncate max-w-full">
                      {d.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* 4. Patterns, Task Productivity & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Observed Productivity Patterns */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lavender-muted)]">
            <Sparkles size={14} /> Observed Patterns
          </div>
          {!patterns ? (
            <p className="text-xs text-[var(--muted-foreground)] py-4">
              Log sessions in this range to observe your peak weekday, common duration, and best time of day.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="text-[10px] uppercase text-[var(--muted)]">Best Day</div>
                <div className="mt-1 font-semibold text-[var(--foreground)]">{patterns.bestWeekday}</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="text-[10px] uppercase text-[var(--muted)]">Peak Window</div>
                <div className="mt-1 font-mono font-semibold text-[var(--teal-muted)]">{patterns.bestHourLabel}</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="text-[10px] uppercase text-[var(--muted)]">Common Length</div>
                <div className="mt-1 font-mono font-semibold text-[var(--foreground)]">{patterns.commonDuration}</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <div className="text-[10px] uppercase text-[var(--muted)]">Consistency</div>
                <div className="mt-1 font-mono font-semibold text-[var(--sage)]">{patterns.consistencyPct}% days</div>
              </div>
            </div>
          )}
        </Card>

        {/* Task Productivity */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--sage)]">
            <ListChecks size={14} /> Task Productivity
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div className="text-[10px] uppercase text-[var(--muted)]">Tasks Created</div>
              <div className="mt-1 font-mono text-base font-semibold text-[var(--foreground)]">
                {taskMetrics.createdInRange}
              </div>
              <div className="text-[10px] text-[var(--muted)]">{taskMetrics.total} total</div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div className="text-[10px] uppercase text-[var(--muted)]">Tasks Completed</div>
              <div className="mt-1 font-mono text-base font-semibold text-[var(--sage)]">
                {taskMetrics.completed}
              </div>
              <div className="text-[10px] text-[var(--muted)]">{taskMetrics.completionPct}% overall</div>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-[var(--muted)]">
              <span>Completion Rate</span>
              <span className="font-mono text-[var(--foreground)]">{taskMetrics.completionPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
              <div
                className="h-full rounded-full bg-[var(--sage)] transition-all duration-500"
                style={{ width: `${taskMetrics.completionPct}%` }}
              />
            </div>
            {taskMetrics.overdue > 0 && (
              <div className="text-[11px] text-[var(--terracotta)] pt-1">
                {taskMetrics.overdue} overdue task{taskMetrics.overdue === 1 ? '' : 's'} need attention
              </div>
            )}
          </div>
        </Card>

        {/* Goals & Consistency */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
            <Target size={14} /> Goals &amp; Consistency
          </div>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--foreground-secondary)]">Weekly Focus Goal</span>
                <span className="font-mono text-[var(--foreground)]">
                  {dur(weeklySummary.focusedMs)} / {dur(weeklyGoalMinutes * 60_000)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                <div
                  className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                  style={{ width: `${weeklyGoalPct}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-[var(--foreground-secondary)]">
                <Flame size={14} className="text-[var(--terracotta)]" /> Active / Best Streak
              </span>
              <span className="font-mono font-semibold text-[var(--foreground)]">
                {streak.currentStreak}d / {streak.longestStreak}d
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* 5. Category Breakdown & Hourly Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PieChart size={16} className="text-[var(--teal-muted)]" />
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Focus by Category</h3>
          </div>
          {tags.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--muted)]">No session categories logged in this range.</div>
          ) : (
            <div className="space-y-3">
              {tags.map((t) => (
                <div key={t.tag} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--foreground)] font-medium">{t.tag}</span>
                    <span className="text-[var(--muted)] tabular-nums">
                      {dur(t.focusedMs)} ({t.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                    <div
                      className="h-full rounded-full bg-[var(--teal-muted)] transition-all"
                      style={{ width: `${t.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-[var(--lavender-muted)]" />
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Hourly Productivity Distribution</h3>
          </div>
          <p className="text-xs text-[var(--muted)]">Focus intensity by hour of day (0h to 23h).</p>
          <div className="flex items-end gap-1 h-32 pt-2 border-b border-[var(--border)] pb-1">
            {hours.map((val, h) => {
              const pct = maxHourMs > 0 ? Math.round((val / maxHourMs) * 100) : 0;
              return (
                <div
                  key={h}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${h}:00 - ${dur(val)}`}
                >
                  <div
                    className={cx(
                      'w-full rounded-t transition-all',
                      pct > 60
                        ? 'bg-[var(--lavender-muted)]'
                        : pct > 20
                          ? 'bg-[var(--teal-muted)]'
                          : val > 0
                            ? 'bg-[var(--platinum)]'
                            : 'bg-[var(--background-secondary)] h-[2px]',
                    )}
                    style={{ height: `${Math.max(2, pct)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-[var(--muted)] pt-1 font-mono">
            <span>12am</span>
            <span>6am</span>
            <span>12pm</span>
            <span>6pm</span>
            <span>11pm</span>
          </div>
        </Card>
      </div>

      {/* 6. Evidence-Based Insights & Inspectable Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
            <Sparkles size={14} /> Verified Productivity Insights
          </div>
          {insights.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)] py-4 leading-relaxed">
              Not enough historical sessions yet to generate comparative insights. Complete a few focus sessions across multiple days to unlock data-backed observations.
            </p>
          ) : (
            <div className="space-y-2.5">
              {insights.map((ins) => (
                <div
                  key={ins.id}
                  className="relative rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setDismissedInsights([...dismissedInsights, ins.id])}
                    className="absolute right-2.5 top-2.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                    title="Dismiss insight"
                    aria-label="Dismiss insight"
                  >
                    <X size={13} />
                  </button>
                  <div className="font-semibold text-[var(--foreground)]">{ins.title}</div>
                  <p className="text-[var(--foreground-secondary)] leading-relaxed pr-4">{ins.message}</p>
                  <div className="pt-1 text-[11px] text-[var(--muted)] font-mono">{ins.evidence}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--teal-muted)]">
              <CheckCircle2 size={14} /> Sessions in Range ({filteredHistory.length})
            </div>
          </div>
          {filteredHistory.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)] py-4">
              No sessions logged in this period.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredHistory.slice(0, 10).map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedSessionId(selectedSessionId === rec.id ? null : rec.id)}
                  className={cx(
                    'w-full text-left rounded-xl border px-3.5 py-2.5 text-xs transition-colors',
                    selectedSessionId === rec.id
                      ? 'border-[var(--lavender-muted-border)] bg-[var(--lavender-muted-soft)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--border-hover)]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--foreground)] truncate">{rec.goal}</span>
                    <span className="font-mono text-[var(--foreground-secondary)] shrink-0">
                      {dur(rec.focusedMs)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--muted)]">
                    <span>
                      {rec.tag} &middot; {new Date(rec.startedAt).toLocaleString()}
                    </span>
                    <Badge tone={rec.completed ? 'sage' : 'neutral'}>
                      {rec.completed ? 'Completed' : 'Partial'}
                    </Badge>
                  </div>
                  {selectedSession?.id === rec.id && (
                    <div className="mt-2 pt-2 border-t border-[var(--border)] grid grid-cols-3 gap-2 text-[11px] text-[var(--foreground-secondary)]">
                      <span>Planned: {dur(rec.plannedMs)}</span>
                      <span>Check-ins: {rec.nudgesShown}</span>
                      <span>Heeded: {rec.nudgesHeeded}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
