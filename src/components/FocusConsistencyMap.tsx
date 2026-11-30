import { useState } from 'react';
import type { SessionRecord } from '../types';
import { startOfDay, DAY } from '../utils/analytics';
import { dur } from '../utils/time';
import { Card, Label, cx } from './ui';

export function FocusConsistencyMap({
  history,
  onSelectDate,
}: {
  history: SessionRecord[];
  onSelectDate?: (timestamp: number) => void;
}) {
  const [hoveredDay, setHoveredDay] = useState<{ dateStr: string; focusedMs: number; count: number } | null>(null);

  const now = Date.now();
  const today = startOfDay(now);
  const totalDays = 70; // 10 weeks of activity
  const startTimestamp = today - (totalDays - 1) * DAY;

  // Aggregate minutes by day timestamp
  const dayMap = new Map<number, { focusedMs: number; count: number }>();
  for (const r of history) {
    const day = startOfDay(r.startedAt);
    const existing = dayMap.get(day) || { focusedMs: 0, count: 0 };
    existing.focusedMs += r.focusedMs;
    existing.count += 1;
    dayMap.set(day, existing);
  }

  const days: { timestamp: number; dateStr: string; focusedMs: number; count: number; level: number }[] = [];
  for (let i = 0; i < totalDays; i++) {
    const ts = startTimestamp + i * DAY;
    const d = new Date(ts);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
    const data = dayMap.get(ts) || { focusedMs: 0, count: 0 };

    let level = 0;
    const mins = data.focusedMs / 60_000;
    if (mins >= 120) level = 4;
    else if (mins >= 60) level = 3;
    else if (mins >= 30) level = 2;
    else if (mins > 0) level = 1;

    days.push({
      timestamp: ts,
      dateStr,
      focusedMs: data.focusedMs,
      count: data.count,
      level,
    });
  }

  const LEVEL_COLORS = [
    'bg-ink-850 border-ink-800',
    'bg-emerald-950/80 border-emerald-800/60 text-emerald-300',
    'bg-emerald-800/80 border-emerald-600/80 text-emerald-200',
    'bg-emerald-600 border-emerald-400 text-ink-950 font-bold',
    'bg-focus border-emerald-300 text-ink-950 font-bold',
  ];

  return (
    <Card className="p-6 space-y-4 text-ink-100">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="font-serif text-lg text-ink-100">Focus Consistency Map</h3>
          <p className="text-xs text-ink-400">
            Historical activity heatmap across the past 10 weeks. Click any day to filter history.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[11px] text-ink-400">
          <span>Less</span>
          <div className="flex gap-1">
            {LEVEL_COLORS.map((color, idx) => (
              <span key={idx} className={cx('h-3 w-3 rounded-sm border', color)} />
            ))}
          </div>
          <span>More (2h+)</span>
        </div>
      </div>

      {/* Grid */}
      <div className="pt-2 overflow-x-auto">
        <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
          {days.map((day) => (
            <button
              key={day.timestamp}
              type="button"
              onClick={() => onSelectDate?.(day.timestamp)}
              onMouseEnter={() => setHoveredDay({ dateStr: day.dateStr, focusedMs: day.focusedMs, count: day.count })}
              onMouseLeave={() => setHoveredDay(null)}
              className={cx(
                'h-3.5 w-3.5 rounded-sm border transition-all hover:scale-125 focus:outline-none',
                LEVEL_COLORS[day.level],
              )}
              title={`${day.dateStr}: ${dur(day.focusedMs)} (${day.count} sessions)`}
            />
          ))}
        </div>
      </div>

      {/* Hover Status Footer */}
      <div className="text-xs text-ink-300 h-5 font-mono">
        {hoveredDay ? (
          <span>
            {hoveredDay.dateStr}: <strong className="text-focus">{dur(hoveredDay.focusedMs)}</strong> across{' '}
            {hoveredDay.count} session{hoveredDay.count === 1 ? '' : 's'}
          </span>
        ) : (
          <span className="text-ink-500">Hover over any square for daily details</span>
        )}
      </div>
    </Card>
  );
}
