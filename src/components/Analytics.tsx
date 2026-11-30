import { useState } from 'react';
import {
  TrendingUp,
  Clock,
  Target,
  Sparkles,
  BarChart2,
  Calendar,
  X,
  PieChart,
} from 'lucide-react';
import type { SessionRecord, Settings } from '../types';
import {
  summarize,
  last7DaysSeries,
  tagBreakdown,
  hourlyDistribution,
  generateInsights,
  DAY,
} from '../utils/analytics';
import { dur } from '../utils/time';
import { Card, Label, Chip, cx } from './ui';

export function Analytics({ history, settings }: { history: SessionRecord[]; settings?: Settings }) {
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('7d');
  const [dismissedInsights, setDismissedInsights] = useState<string[]>([]);

  const now = Date.now();
  const fromTimestamp =
    period === '7d' ? now - 7 * DAY : period === '30d' ? now - 30 * DAY : 0;

  const filteredHistory = history.filter((r) => r.startedAt >= fromTimestamp);
  const summary = summarize(filteredHistory, fromTimestamp);
  const dailySeries = last7DaysSeries(history, now);
  const tags = tagBreakdown(filteredHistory);
  const hours = hourlyDistribution(filteredHistory);
  const insights = generateInsights(history, settings?.dailyGoalMinutes || 120, now).filter(
    (ins) => !dismissedInsights.includes(ins.id),
  );

  const maxDailyMs = Math.max(1, ...dailySeries.map((d) => d.focusedMs));
  const maxHourMs = Math.max(1, ...hours);

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Period Selector & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-ink-100">Productivity Analytics</h2>
          <p className="text-xs text-ink-400">
            Calculated strictly from your verified local sessions. Zero estimations or simulated numbers.
          </p>
        </div>
        <div className="flex gap-1.5 self-start sm:self-auto">
          <Chip active={period === '7d'} onClick={() => setPeriod('7d')}>
            Last 7 Days
          </Chip>
          <Chip active={period === '30d'} onClick={() => setPeriod('30d')}>
            Last 30 Days
          </Chip>
          <Chip active={period === 'all'} onClick={() => setPeriod('all')}>
            All Time
          </Chip>
        </div>
      </div>

      {/* 2. Key Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 space-y-1">
          <Label>Total Focus Time</Label>
          <div className="text-2xl font-semibold tabular-nums text-ink-100">
            {dur(summary.focusedMs)}
          </div>
          <div className="text-xs text-ink-400">
            Across {summary.sessions} logged session{summary.sessions === 1 ? '' : 's'}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Planned vs. Actual</Label>
          <div className="text-2xl font-semibold tabular-nums text-focus">
            {summary.plannedMs > 0 ? `${Math.round((summary.focusedMs / summary.plannedMs) * 100)}%` : '100%'}
          </div>
          <div className="text-xs text-ink-400">
            {dur(summary.focusedMs)} of {dur(summary.plannedMs)} planned
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Completion Rate</Label>
          <div className="text-2xl font-semibold tabular-nums text-amber-400">
            {Math.round(summary.completionRate * 100)}%
          </div>
          <div className="text-xs text-ink-400">
            {summary.completed} of {summary.sessions} completed to goal
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <Label>Average Session</Label>
          <div className="text-2xl font-semibold tabular-nums text-ink-100">
            {dur(summary.avgDurationMs)}
          </div>
          <div className="text-xs text-ink-400">
            {summary.heeded} distraction check-ins heeded
          </div>
        </Card>
      </div>

      {/* 3. Evidence-Based Productivity Insights */}
      {insights.length > 0 && (
        <Card className="p-5 space-y-3 border-focus/30 bg-focus/5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-focus" />
            <span className="text-xs font-semibold uppercase tracking-wider text-focus">
              Verified Productivity Insights
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="relative rounded-xl border border-ink-800 bg-ink-900/80 p-3.5 space-y-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setDismissedInsights([...dismissedInsights, ins.id])}
                  className="absolute right-2.5 top-2.5 text-ink-400 hover:text-ink-200"
                  title="Dismiss insight"
                >
                  <X size={13} />
                </button>
                <div className="font-semibold text-ink-100">{ins.title}</div>
                <p className="text-ink-300 leading-relaxed pr-4">{ins.message}</p>
                <div className="pt-1 text-[11px] text-ink-400 font-mono">{ins.evidence}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4. Daily Focus Volume Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-focus" />
            <h3 className="text-sm font-semibold text-ink-100">Daily Focus Volume (Past 7 Days)</h3>
          </div>
          <span className="text-xs text-ink-400">Target: {settings?.dailyGoalMinutes || 120}m / day</span>
        </div>

        <div className="flex items-end gap-3 pt-4 h-48 w-full border-b border-ink-800 pb-2">
          {dailySeries.map((d) => {
            const pct = Math.min(100, Math.round((d.focusedMs / maxDailyMs) * 100));
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[10px] text-ink-400 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                  {dur(d.focusedMs)}
                </span>
                <div
                  className="w-full rounded-t-lg bg-focus/80 group-hover:bg-focus transition-all duration-300 min-h-[4px]"
                  style={{ height: `${pct}%` }}
                />
                <span className="text-xs text-ink-300 font-medium">{d.dayLabel}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 5. Tag Distribution & Hourly Productivity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PieChart size={16} className="text-focus" />
            <h3 className="text-sm font-semibold text-ink-100">Focus by Category</h3>
          </div>
          {tags.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-400">No session categories logged yet.</div>
          ) : (
            <div className="space-y-3">
              {tags.map((t) => (
                <div key={t.tag} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink-200 font-medium">{t.tag}</span>
                    <span className="text-ink-400 tabular-nums">
                      {dur(t.focusedMs)} ({t.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ink-800">
                    <div
                      className="h-full rounded-full bg-focus transition-all"
                      style={{ width: `${t.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Hourly Concentration */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-focus" />
            <h3 className="text-sm font-semibold text-ink-100">Hourly Productivity Distribution</h3>
          </div>
          <p className="text-xs text-ink-400">Focus intensity by hour of day (0h to 23h).</p>
          <div className="flex items-end gap-1 h-32 pt-2 border-b border-ink-800 pb-1">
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
                        ? 'bg-focus'
                        : pct > 20
                        ? 'bg-focus/50'
                        : val > 0
                        ? 'bg-ink-700'
                        : 'bg-ink-850 h-[2px]',
                    )}
                    style={{ height: `${Math.max(2, pct)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-ink-400 pt-1 font-mono">
            <span>12am</span>
            <span>6am</span>
            <span>12pm</span>
            <span>6pm</span>
            <span>11pm</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
