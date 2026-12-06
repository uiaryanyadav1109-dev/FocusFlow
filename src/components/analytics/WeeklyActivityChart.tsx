import { useMemo, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import type { SessionRecord } from '../../types';
import { last7DaysSeries } from '../../utils/analytics';
import { dur } from '../../utils/time';
import { Badge, Card, cx } from '../ui/primitives';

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

  const { series, maxMinutes, totalWeekMs, totalWeekSessions, goalLinePct, goalsHit, trendPct } =
    useMemo(() => {
      const s = last7DaysSeries(history);
      const maxM = Math.max(
        dailyGoalMinutes || 60,
        ...s.map((d) => Math.round(d.focusedMs / 60_000)),
      );
      const totalMs = s.reduce((acc, d) => acc + d.focusedMs, 0);
      const totalSess = s.reduce((acc, d) => acc + d.sessions, 0);
      const linePct = Math.min(100, Math.round(((dailyGoalMinutes || 120) / maxM) * 100));
      const hit = s.filter((d) => Math.round(d.focusedMs / 60_000) >= (dailyGoalMinutes || 120)).length;

      const now = Date.now();
      const sevenDaysAgo = now - 7 * 86_400_000;
      const fourteenDaysAgo = now - 14 * 86_400_000;
      const prevMs = history
        .filter((r) => r.startedAt >= fourteenDaysAgo && r.startedAt < sevenDaysAgo)
        .reduce((acc, r) => acc + r.focusedMs, 0);
      const tPct = prevMs > 0 ? Math.round(((totalMs - prevMs) / prevMs) * 100) : null;

      return {
        series: s,
        maxMinutes: maxM,
        totalWeekMs: totalMs,
        totalWeekSessions: totalSess,
        goalLinePct: linePct,
        goalsHit: hit,
        trendPct: tPct,
      };
    }, [history, dailyGoalMinutes]);

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lavender-muted)]">
            <BarChart3 size={14} /> Weekly Activity
          </div>
          <h3 className="font-serif text-xl text-[var(--foreground)] mt-0.5">Last 7 Days Focus</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--foreground-secondary)]">
          <span>
            <strong className="font-mono text-[var(--foreground)]">{dur(totalWeekMs)}</strong> total
          </span>
          <span>
            <strong className="font-mono text-[var(--foreground)]">{totalWeekSessions}</strong> sessions
          </span>
          <Badge tone="teal">{goalsHit}/7 goals</Badge>
          {trendPct !== null && (
            <Badge tone="lavender">
              <TrendingUp size={10} /> {trendPct >= 0 ? `+${trendPct}%` : `${trendPct}%`}
            </Badge>
          )}
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="text-[var(--lavender-muted)] font-medium hover:underline"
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
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[var(--teal-muted)] z-0 flex justify-end"
            style={{ bottom: `calc(${goalLinePct * 0.72}% + 28px)` }}
          >
            <span className="-mt-4 rounded-md bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--teal-muted)] border border-[var(--teal-muted-border)] shadow-sm">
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
                          ? 'bg-[var(--teal-muted)] shadow-sm'
                          : 'bg-[var(--lavender-muted)] group-hover:bg-[var(--teal-muted)]',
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
