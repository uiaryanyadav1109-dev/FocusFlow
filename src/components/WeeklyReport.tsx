import { useState } from 'react';
import { Award, TrendingUp, Calendar, CheckCircle2, Download, Sparkles, ArrowRight } from 'lucide-react';
import type { SessionRecord, Settings } from '../types';
import { summarize, startOfWeek, DAY, MIN } from '../utils/analytics';
import { dur } from '../utils/time';
import { Button, Card, cx } from './ui';

export function WeeklyReport({ history, settings }: { history: SessionRecord[]; settings: Settings }) {
  const now = Date.now();
  const thisWeekStart = startOfWeek(now);
  const lastWeekStart = thisWeekStart - 7 * DAY;

  const thisWeek = summarize(history, thisWeekStart);
  const lastWeek = summarize(history, lastWeekStart, thisWeekStart);

  const diffMs = thisWeek.focusedMs - lastWeek.focusedMs;
  const isUp = diffMs >= 0;

  const handleExportReport = () => {
    const reportText = `FOCUSFLOW WEEKLY PRODUCTIVITY REPORT
Week Starting: ${new Date(thisWeekStart).toLocaleDateString()}
Total Focus Time: ${dur(thisWeek.focusedMs)} (${thisWeek.sessions} sessions)
Completion Rate: ${Math.round(thisWeek.completionRate * 100)}%
Previous Week: ${dur(lastWeek.focusedMs)}
Net Change: ${isUp ? '+' : ''}${Math.round(diffMs / MIN)} minutes
Distractions Shielded: ${thisWeek.heeded}
`;
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusflow-weekly-report-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="p-6 space-y-6 text-ink-100 animate-fade-in border-focus/30 bg-focus/5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-focus">
            <Sparkles size={14} /> Weekly Focus Brief
          </div>
          <h2 className="font-serif text-2xl text-ink-100 mt-1">Executive Productivity Summary</h2>
          <p className="text-xs text-ink-400">
            A comprehensive, non-judgmental overview of your focus trends over the past 7 days.
          </p>
        </div>

        <Button variant="subtle" className="text-xs px-3.5 py-1.5 self-start sm:self-auto" onClick={handleExportReport}>
          <Download size={13} /> Export Report Summary
        </Button>
      </div>

      {/* KPI Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-4 space-y-1">
          <span className="text-[10px] text-ink-400 uppercase font-semibold">Total Focused This Week</span>
          <div className="text-2xl font-semibold tabular-nums text-focus">{dur(thisWeek.focusedMs)}</div>
          <div className="text-xs text-ink-400">
            Across {thisWeek.sessions} session{thisWeek.sessions === 1 ? '' : 's'}
          </div>
        </div>

        <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-4 space-y-1">
          <span className="text-[10px] text-ink-400 uppercase font-semibold">Compared to Last Week</span>
          <div className={cx('text-2xl font-semibold tabular-nums', isUp ? 'text-emerald-400' : 'text-amber-400')}>
            {isUp ? '+' : ''}{dur(Math.abs(diffMs))}
          </div>
          <div className="text-xs text-ink-400">
            {isUp ? 'Increased focus volume' : 'Lower volume vs previous week'}
          </div>
        </div>

        <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-4 space-y-1">
          <span className="text-[10px] text-ink-400 uppercase font-semibold">Goal Completion Rate</span>
          <div className="text-2xl font-semibold tabular-nums text-ink-100">
            {Math.round(thisWeek.completionRate * 100)}%
          </div>
          <div className="text-xs text-ink-400">
            {thisWeek.completed} of {thisWeek.sessions} completed without early end
          </div>
        </div>
      </div>

      {/* Key Takeaways & Recommendations */}
      <div className="rounded-xl border border-ink-800 bg-ink-900/80 p-4 space-y-2 text-xs">
        <div className="font-semibold text-ink-200">Key Observations:</div>
        <ul className="space-y-1.5 text-ink-300 list-disc list-inside">
          <li>
            You preserved ~{dur(thisWeek.savedMs || 0)} of focus time by heeding {thisWeek.heeded} distraction intervention check-ins.
          </li>
          <li>
            Average session duration was {dur(thisWeek.avgDurationMs || 0)}, aligned with deep work cadence.
          </li>
          <li>
            Your daily target was set to {settings.dailyGoalMinutes}m per day.
          </li>
        </ul>
      </div>
    </Card>
  );
}
