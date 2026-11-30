import { useState } from 'react';
import { Clock, ChevronLeft, ChevronRight, CheckCircle2, Coffee, Square, Calendar } from 'lucide-react';
import type { SessionRecord } from '../types';
import { startOfDay, DAY } from '../utils/analytics';
import { dur } from '../utils/time';
import { Card, Button, cx } from './ui';

export function FocusTimeline({ history }: { history: SessionRecord[] }) {
  const [selectedDayTimestamp, setSelectedDayTimestamp] = useState<number>(() => startOfDay(Date.now()));

  const dayStart = selectedDayTimestamp;
  const dayEnd = dayStart + DAY;

  const dayRecords = history
    .filter((r) => r.startedAt >= dayStart && r.startedAt < dayEnd)
    .sort((a, b) => a.startedAt - b.startedAt);

  const totalDayMs = dayRecords.reduce((acc, r) => acc + r.focusedMs, 0);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(selectedDayTimestamp));

  const isToday = selectedDayTimestamp === startOfDay(Date.now());

  return (
    <Card className="p-6 space-y-5 text-ink-100">
      {/* Date Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-ink-800">
        <div>
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-focus" />
            <h3 className="font-serif text-xl text-ink-100">Focus Timeline</h3>
          </div>
          <p className="text-xs text-ink-400 mt-0.5">Chronological log of focus blocks and transitions.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-ink-700 bg-ink-850 p-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedDayTimestamp((t) => t - DAY)}
              className="p-1 text-ink-400 hover:text-ink-100 rounded"
              title="Previous Day"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 font-medium text-ink-200">{isToday ? 'Today' : formattedDate}</span>
            <button
              type="button"
              disabled={isToday}
              onClick={() => setSelectedDayTimestamp((t) => t + DAY)}
              className="p-1 text-ink-400 hover:text-ink-100 disabled:opacity-30 rounded"
              title="Next Day"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="text-right">
            <div className="text-xs font-semibold tabular-nums text-focus">{dur(totalDayMs)}</div>
            <div className="text-[10px] text-ink-400 uppercase">Day Total</div>
          </div>
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-ink-800">
        {dayRecords.length === 0 ? (
          <div className="py-8 text-center text-xs text-ink-400">
            No focus blocks recorded on {formattedDate}.
          </div>
        ) : (
          dayRecords.map((rec) => {
            const startStr = new Date(rec.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const endStr = new Date(rec.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return (
              <div key={rec.id} className="relative space-y-1 group">
                {/* Timeline node */}
                <span
                  className={cx(
                    'absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 bg-ink-950',
                    rec.completed ? 'border-focus' : 'border-ink-500',
                  )}
                />

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-100 text-sm">{rec.goal}</span>
                    <span className="rounded-full bg-ink-800 px-2 py-0.2 text-[10px] text-ink-300">
                      {rec.tag}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-ink-400 tabular-nums">
                    {startStr} &ndash; {endStr} ({dur(rec.focusedMs)})
                  </div>
                </div>

                <div className="text-[11px] text-ink-400 flex items-center gap-2">
                  <span>{rec.completed ? 'Completed to goal' : 'Ended early'}</span>
                  <span>&middot;</span>
                  <span>{rec.nudgesHeeded || 0} distractions shielded</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
