import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { SessionRecord } from '../shared/types';
import { last7DaysSeries } from '../shared/analytics';
import { dur } from '../shared/time';
import { Card, cx } from './ui';

interface WeeklyActivityChartProps {
  history: SessionRecord[];
  dailyGoalMinutes: number;
  onOpenAnalytics: () => void;
}

export function WeeklyActivityChart({
  history,
  dailyGoalMinutes,
  onOpenAnalytics,
}: WeeklyActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const series = last7DaysSeries(history);
  const maxMinutes = Math.max(
    dailyGoalMinutes || 60,
    ...series.map((d) => Math.round(d.focusedMs / 60_000)),
  );
  const totalWeekMs = series.reduce((acc, d) => acc + d.focusedMs, 0);
  const totalWeekSessions = series.reduce((acc, d) => acc + d.sessions, 0);
  const goalLinePct = Math.min(100, Math.round(((dailyGoalMinutes || 120) / maxMinutes) * 100));

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <BarChart3 size={14} /> Weekly Activity
          </div>
          <h3 className="font-serif text-xl text-[var(--foreground)] mt-0.5">Last 7 Days Focus</h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--foreground-secondary)]">
          <span>
            <strong className="font-mono text-[var(--foreground)]">{dur(totalWeekMs)}</strong> total
          </span>
          <span>
            <strong className="font-mono text-[var(--foreground)]">{totalWeekSessions}</strong> sessions
          </span>
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="text-[var(--primary)] font-medium hover:underline"
          >
            Full Insights &rarr;
          </button>
        </div>
      </div>

      {totalWeekSessions === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--ff-border)] py-10 px-4 text-center">
          <BarChart3 size={28} className="text-ink-500 mb-2" />
          <p className="text-sm font-medium text-ink-200">No sessions logged this week yet</p>
          <p className="text-xs text-ink-400 mt-1 max-w-sm">
            Complete your first focus sprint above and your daily activity bars and goal comparisons will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="relative pt-6 pb-2">
          {/* Daily Goal Reference Line */}
          <div
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[var(--primary)]/40 z-0 flex justify-end"
            style={{ bottom: `calc(${goalLinePct * 0.72}% + 28px)` }}
          >
            <span className="-mt-4 rounded-md bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--primary)] border border-[var(--border)] shadow-sm">
              Goal {dailyGoalMinutes}m
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-7 gap-2 sm:gap-3 items-end h-44">
            {series.map((point, idx) => {
              const mins = Math.round(point.focusedMs / 60_000);
              const heightPct = mins > 0 ? Math.max(8, Math.round((mins / maxMinutes) * 100)) : 4;
              const metGoal = mins >= (dailyGoalMinutes || 120);
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={point.date}
                  className="relative flex flex-col items-center h-full justify-end group"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {/* Hover Tooltip */}
                  {isHovered && (
                    <div className="absolute -top-12 z-20 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[11px] shadow-lg pointer-events-none">
                      <div className="font-semibold text-[var(--foreground)]">{point.date}</div>
                      <div className="text-[var(--foreground-secondary)]">
                        {mins}m &middot; {point.sessions} session{point.sessions === 1 ? '' : 's'}
                      </div>
                    </div>
                  )}

                  <div className="w-full flex items-end justify-center h-32">
                    <div
                      className={cx(
                        'w-full max-w-[38px] rounded-t-xl transition-all duration-500',
                        mins === 0
                          ? 'bg-[var(--background-secondary)]'
                          : metGoal
                          ? 'bg-gradient-to-t from-indigo-500 via-violet-500 to-cyan-400 shadow-[0_0_16px_-4px_rgba(99,102,241,0.5)]'
                          : 'bg-gradient-to-t from-indigo-500/65 to-violet-400/80 group-hover:from-indigo-500 group-hover:to-cyan-400',
                      )}
                      style={{ height: `${heightPct}%` }}
                      role="img"
                      aria-label={`${point.dayLabel} ${point.date}: ${mins} minutes across ${point.sessions} sessions`}
                    />
                  </div>

                  <div className="mt-2 text-center">
                    <div className="text-[11px] font-medium text-ink-300">{point.dayLabel}</div>
                    <div className="text-[10px] font-mono text-ink-500 tabular-nums">{mins}m</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
