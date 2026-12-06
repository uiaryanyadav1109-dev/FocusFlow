import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Save,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { RecoveryEvent, SessionRecord, Settings, TaskItem, WeeklyReview } from '../../types';
import { calculateStreak } from '../../utils/gamification';
import { dur } from '../../utils/time';
import { buildWeeklySnapshot, formatWeeklyReviewExport } from '../../shared/weeklyReview';
import { Button, Card } from '../ui/primitives';

interface WeeklyReportProps {
  history: SessionRecord[];
  settings: Settings;
  tasks?: TaskItem[];
  recoveryEvents?: RecoveryEvent[];
  savedReviews?: WeeklyReview[];
  onSaveReview?: (review: WeeklyReview) => void;
  onUpdateDailyGoal?: (dailyMinutes: number) => void;
  onCreateNextWeekTasks?: (titles: string[]) => void;
}

export function WeeklyReport({
  history,
  settings,
  tasks = [],
  recoveryEvents = [],
  savedReviews = [],
  onSaveReview,
  onUpdateDailyGoal,
  onCreateNextWeekTasks,
}: WeeklyReportProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [wentWell, setWentWell] = useState('');
  const [distractions, setDistractions] = useState('');
  const [toImprove, setToImprove] = useState('');
  const [nextWeekGoal, setNextWeekGoal] = useState('');
  const [topPrioritiesText, setTopPrioritiesText] = useState('');
  const [dailyTarget, setDailyTarget] = useState(settings.dailyGoalMinutes || 120);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [planCreatedFeedback, setPlanCreatedFeedback] = useState(false);

  const snapshot = useMemo(
    () =>
      buildWeeklySnapshot(
        history,
        tasks,
        recoveryEvents,
        settings.dailyGoalMinutes || 120,
        weekOffset,
      ),
    [history, tasks, recoveryEvents, settings.dailyGoalMinutes, weekOffset],
  );

  const streak = useMemo(() => calculateStreak(history), [history]);
  const longestSessionMs = useMemo(
    () => history.reduce((max, r) => Math.max(max, r.focusedMs), 0),
    [history],
  );

  // Load saved review for the selected week when switching weeks
  useEffect(() => {
    const existing = savedReviews.find((r) => r.weekStartDate === snapshot.weekStartDate);
    if (existing) {
      setWentWell(existing.wentWell);
      setDistractions(existing.distractions);
      setToImprove(existing.toImprove);
      setNextWeekGoal(existing.nextWeekGoal);
      setTopPrioritiesText(existing.topPriorities.join('\n'));
    } else {
      setWentWell('');
      setDistractions('');
      setToImprove('');
      setNextWeekGoal('');
      setTopPrioritiesText('');
    }
  }, [snapshot.weekStartDate, savedReviews]);

  const maxDayMinutes = Math.max(1, ...snapshot.dailyBreakdown.map((d) => d.focusedMinutes));

  const handleSave = () => {
    const priorities = topPrioritiesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const review: WeeklyReview = {
      id: `rev-${snapshot.weekStartDate}`,
      weekStartDate: snapshot.weekStartDate,
      savedAt: Date.now(),
      wentWell: wentWell.trim(),
      distractions: distractions.trim(),
      toImprove: toImprove.trim(),
      nextWeekGoal: nextWeekGoal.trim(),
      weeklyGoalMinutes: dailyTarget * 7,
      topPriorities: priorities,
    };

    onSaveReview?.(review);
    if (dailyTarget !== settings.dailyGoalMinutes) {
      onUpdateDailyGoal?.(dailyTarget);
    }
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleGenerateNextWeekPlan = () => {
    const priorities = topPrioritiesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const items = nextWeekGoal.trim() ? [nextWeekGoal.trim(), ...priorities] : priorities;
    if (items.length === 0) return;
    onCreateNextWeekTasks?.(items);
    setPlanCreatedFeedback(true);
    window.setTimeout(() => setPlanCreatedFeedback(false), 2500);
  };

  const handleExportReport = () => {
    const reportText = formatWeeklyReviewExport(snapshot, {
      wentWell,
      distractions,
      toImprove,
      nextWeekGoal,
    });
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusflow-weekly-review-${snapshot.weekStartDate}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Week Navigation */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Sparkles size={14} /> Weekly Productivity Review
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Week of {snapshot.weekStartDate}
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Honest metrics from your stored sessions, tasks, and recovery check-ins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            >
              <ChevronLeft size={14} /> Previous Week
            </button>
            <button
              type="button"
              disabled={weekOffset === 0}
              onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)] disabled:opacity-40"
            >
              Next Week <ChevronRight size={14} />
            </button>
            <Button variant="subtle" onClick={handleExportReport} className="text-xs px-3.5 py-1.5">
              <Download size={13} /> Export Report
            </Button>
          </div>
        </div>

        {/* Core KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Total Focused
            </div>
            <div className="font-mono text-2xl font-semibold text-[var(--primary)]">
              {dur(snapshot.totalFocusedMs)}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {snapshot.diffMinutes >= 0 ? '+' : ''}
              {snapshot.diffMinutes}m vs previous week
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Sessions &amp; Rate
            </div>
            <div className="font-mono text-2xl font-semibold text-[var(--foreground)]">
              {snapshot.completedSessions}/{snapshot.totalSessions}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {snapshot.completionRatePct}% completion rate
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Tasks &amp; Goal
            </div>
            <div className="font-mono text-2xl font-semibold text-[var(--foreground)]">
              {snapshot.tasksCompleted}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {snapshot.tasksPlanned > 0 ? `of ${snapshot.tasksPlanned} planned` : 'completed'} &middot;{' '}
              {snapshot.goalProgressPct}% weekly goal
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Recovery &amp; Shielding
            </div>
            <div className="font-mono text-2xl font-semibold text-[var(--foreground)]">
              {snapshot.distractionsHeeded}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              nudges heeded &middot; {snapshot.recoveryCount} recoveries ({snapshot.successfulRecoveries} resumed)
            </div>
          </div>
        </div>
      </Card>

      {/* Daily Breakdown Chart & Records / Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <TrendingUp size={14} /> Daily Focus Breakdown
            </div>
            <div className="text-xs text-[var(--muted)]">
              Best day:{' '}
              <strong className="text-[var(--foreground)]">
                {snapshot.bestDay ? `${snapshot.bestDay.dayLabel} (${snapshot.bestDay.focusedMinutes}m)` : '—'}
              </strong>{' '}
              &middot; Peak:{' '}
              <strong className="text-[var(--foreground)]">
                {snapshot.mostProductivePeriod || '—'}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {snapshot.dailyBreakdown.map((d) => {
              const pct = Math.max(4, Math.round((d.focusedMinutes / maxDayMinutes) * 100));
              return (
                <div key={d.dateKey} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {d.focusedMinutes}m
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end rounded-lg bg-[var(--subtle-fill)] p-1">
                    <div
                      className="w-full rounded-md bg-[var(--primary)] transition-all duration-300"
                      style={{ height: `${d.focusedMinutes === 0 ? 4 : pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[var(--foreground-secondary)]">
                    {d.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Personal Records & Rule-based Areas to Improve */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Award size={14} /> Records &amp; Focus Areas
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div className="text-[10px] text-[var(--muted)] uppercase">Best Streak</div>
              <div className="font-mono text-base font-semibold text-amber-400 mt-0.5">
                {streak.longestStreak} days
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div className="text-[10px] text-[var(--muted)] uppercase">Longest Block</div>
              <div className="font-mono text-base font-semibold text-[var(--foreground)] mt-0.5">
                {dur(longestSessionMs)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--foreground)]">
              Rule-Based Observations
            </div>
            <ul className="space-y-1.5 text-xs text-[var(--foreground-secondary)] list-disc list-inside">
              {snapshot.improvementAreas.map((area, i) => (
                <li key={i}>{area}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* Reflection & Next-Week Planning */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl text-[var(--foreground)]">
              Weekly Reflection &amp; Next-Week Plan
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Optional reflection saved locally. Turn your next-week priorities directly into tasks.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label className="text-[var(--muted)]">Daily goal (m):</label>
            <input
              type="number"
              min={15}
              max={600}
              step={15}
              value={dailyTarget}
              onChange={(e) => setDailyTarget(Math.max(15, Number(e.target.value)))}
              className="w-20 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 font-mono text-[var(--foreground)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--foreground)]">What went well?</label>
            <textarea
              rows={2}
              value={wentWell}
              onChange={(e) => setWentWell(e.target.value)}
              placeholder="Wins, steady habits, or completed milestones..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-[var(--foreground)] placeholder-[var(--muted)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--foreground)]">What distracted me?</label>
            <textarea
              rows={2}
              value={distractions}
              onChange={(e) => setDistractions(e.target.value)}
              placeholder="Recurring interruptions or context switches..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-[var(--foreground)] placeholder-[var(--muted)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--foreground)]">What should I improve next week?</label>
            <textarea
              rows={2}
              value={toImprove}
              onChange={(e) => setToImprove(e.target.value)}
              placeholder="One small adjustment to environment or schedule..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-[var(--foreground)] placeholder-[var(--muted)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--foreground)]">Most important goal for next week</label>
            <input
              type="text"
              value={nextWeekGoal}
              onChange={(e) => setNextWeekGoal(e.target.value)}
              placeholder="Single primary outcome for next week..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)] placeholder-[var(--muted)]"
            />
            <textarea
              rows={2}
              value={topPrioritiesText}
              onChange={(e) => setTopPrioritiesText(e.target.value)}
              placeholder="Top priorities for next week (one per line)..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-[var(--foreground)] placeholder-[var(--muted)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <Button
            variant="subtle"
            onClick={handleGenerateNextWeekPlan}
            disabled={!nextWeekGoal.trim() && !topPrioritiesText.trim()}
            className="text-xs px-4 py-2"
          >
            {planCreatedFeedback ? <Check size={13} className="text-[var(--primary)]" /> : <Plus size={13} />}
            {planCreatedFeedback ? 'Added to Next Week Tasks' : 'Generate Next-Week Plan'}
          </Button>
          <Button variant="primary" onClick={handleSave} className="text-xs px-4 py-2">
            {savedFeedback ? <Check size={13} /> : <Save size={13} />}
            {savedFeedback ? 'Review Saved' : 'Save Review'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
