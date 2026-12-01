import type { RecoveryEvent, SessionRecord, TaskItem, WeeklyReview } from '../types';
import { DAY, MIN, startOfDay, startOfWeek, summarize } from '../utils/analytics';
import { dur } from '../utils/time';
import { getLocalDateStr } from './planner';

export interface DailyBreakdownPoint {
  dateKey: string;
  dayLabel: string;
  focusedMinutes: number;
  sessions: number;
  completedSessions: number;
}

export interface WeeklyAnalyticsSnapshot {
  weekStartTs: number;
  weekEndTs: number;
  weekStartDate: string;
  totalFocusedMs: number;
  totalFocusedMinutes: number;
  completedSessions: number;
  totalSessions: number;
  completionRatePct: number;
  tasksCompleted: number;
  tasksPlanned: number;
  dailyBreakdown: DailyBreakdownPoint[];
  bestDay: DailyBreakdownPoint | null;
  mostProductivePeriod: string | null;
  prevWeekFocusedMs: number;
  diffMinutes: number;
  recoveryCount: number;
  successfulRecoveries: number;
  distractionsHeeded: number;
  goalMinutesTarget: number;
  goalProgressPct: number;
  improvementAreas: string[];
}

export function buildWeeklySnapshot(
  history: SessionRecord[],
  tasks: TaskItem[],
  recoveryEvents: RecoveryEvent[],
  dailyGoalMinutes: number,
  weekOffset = 0,
  now: number = Date.now(),
): WeeklyAnalyticsSnapshot {
  const currentWeekStart = startOfWeek(now);
  const weekStartTs = currentWeekStart - weekOffset * 7 * DAY;
  const weekEndTs = weekStartTs + 7 * DAY;
  const prevWeekStartTs = weekStartTs - 7 * DAY;

  const weekSummary = summarize(history, weekStartTs, weekEndTs);
  const prevSummary = summarize(history, prevWeekStartTs, weekStartTs);

  const weekRecords = history.filter((r) => r.startedAt >= weekStartTs && r.startedAt < weekEndTs);

  const dailyBreakdown: DailyBreakdownPoint[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dStart = weekStartTs + i * DAY;
    const dEnd = dStart + DAY;
    const dayRecs = weekRecords.filter((r) => r.startedAt >= dStart && r.startedAt < dEnd);
    const focusedMs = dayRecs.reduce((acc, r) => acc + r.focusedMs, 0);
    dailyBreakdown.push({
      dateKey: getLocalDateStr(new Date(dStart)),
      dayLabel: new Date(dStart).toLocaleDateString('en-US', { weekday: 'short' }),
      focusedMinutes: Math.round(focusedMs / MIN),
      sessions: dayRecs.length,
      completedSessions: dayRecs.filter((r) => r.completed).length,
    });
  }

  const bestDay =
    dailyBreakdown.reduce<DailyBreakdownPoint | null>(
      (best, cur) => (!best || cur.focusedMinutes > best.focusedMinutes ? cur : best),
      null,
    );

  // Productive time period (Morning <12, Afternoon 12-17, Evening 17+)
  let mostProductivePeriod: string | null = null;
  if (weekRecords.length >= 2) {
    const buckets = { Morning: 0, Afternoon: 0, Evening: 0 };
    for (const r of weekRecords) {
      const h = new Date(r.startedAt).getHours();
      if (h < 12) buckets.Morning += r.focusedMs;
      else if (h < 17) buckets.Afternoon += r.focusedMs;
      else buckets.Evening += r.focusedMs;
    }
    const top = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] > 0) mostProductivePeriod = top[0];
  }

  const weekEndDateStr = getLocalDateStr(new Date(weekEndTs - DAY));
  const weekStartDate = getLocalDateStr(new Date(weekStartTs));

  const tasksCompleted = tasks.filter(
    (t) => t.completed && t.completedAt && t.completedAt >= weekStartTs && t.completedAt < weekEndTs,
  ).length;
  const tasksPlanned = tasks.filter(
    (t) => t.dueDate && t.dueDate >= weekStartDate && t.dueDate <= weekEndDateStr,
  ).length;

  const weekRecoveries = recoveryEvents.filter(
    (e) => e.timestamp >= weekStartTs && e.timestamp < weekEndTs,
  );
  const recoveryCount = weekRecoveries.length;
  const successfulRecoveries = weekRecoveries.filter((e) => e.resumedSuccessfully).length;

  const goalMinutesTarget = Math.max(1, dailyGoalMinutes * 7);
  const totalFocusedMinutes = Math.round(weekSummary.focusedMs / MIN);
  const goalProgressPct = Math.min(100, Math.round((totalFocusedMinutes / goalMinutesTarget) * 100));
  const completionRatePct = Math.round(weekSummary.completionRate * 100);
  const diffMinutes = Math.round((weekSummary.focusedMs - prevSummary.focusedMs) / MIN);

  // Transparent rule-based improvement areas
  const improvementAreas: string[] = [];
  if (weekSummary.sessions === 0) {
    improvementAreas.push('No focus sessions logged this week—start with one 15m or 25m block.');
  } else {
    if (completionRatePct < 70) {
      improvementAreas.push(
        `Session completion rate was ${completionRatePct}%. Try shorter 25m blocks to finish strong.`,
      );
    }
    if (recoveryCount > 2 && successfulRecoveries < recoveryCount) {
      improvementAreas.push(
        `${recoveryCount} focus interruptions recorded. Consider enabling stricter website blocking during deep work.`,
      );
    }
    const activeDaysCount = dailyBreakdown.filter((d) => d.focusedMinutes > 0).length;
    if (activeDaysCount < 4) {
      improvementAreas.push(
        `Focused on ${activeDaysCount} of 7 days. Aim for brief daily check-ins to build consistency.`,
      );
    }
    if (improvementAreas.length === 0) {
      improvementAreas.push('Strong consistency and completion rate—maintain your current cadence.');
    }
  }

  return {
    weekStartTs,
    weekEndTs,
    weekStartDate,
    totalFocusedMs: weekSummary.focusedMs,
    totalFocusedMinutes,
    completedSessions: weekSummary.completed,
    totalSessions: weekSummary.sessions,
    completionRatePct,
    tasksCompleted,
    tasksPlanned,
    dailyBreakdown,
    bestDay: bestDay && bestDay.focusedMinutes > 0 ? bestDay : null,
    mostProductivePeriod,
    prevWeekFocusedMs: prevSummary.focusedMs,
    diffMinutes,
    recoveryCount,
    successfulRecoveries,
    distractionsHeeded: weekSummary.heeded,
    goalMinutesTarget,
    goalProgressPct,
    improvementAreas,
  };
}

export function formatWeeklyReviewExport(
  snapshot: WeeklyAnalyticsSnapshot,
  review?: Partial<WeeklyReview>,
): string {
  const lines = [
    `FOCUSFLOW WEEKLY PRODUCTIVITY REVIEW`,
    `Week Starting: ${snapshot.weekStartDate}`,
    `Total Focus Time: ${dur(snapshot.totalFocusedMs)} (${snapshot.totalFocusedMinutes}m)`,
    `Sessions Completed: ${snapshot.completedSessions} / ${snapshot.totalSessions} (${snapshot.completionRatePct}%)`,
    `Tasks Completed: ${snapshot.tasksCompleted}`,
    `Weekly Goal Progress: ${snapshot.goalProgressPct}% of ${snapshot.goalMinutesTarget}m`,
    `Compared to Previous Week: ${snapshot.diffMinutes >= 0 ? '+' : ''}${snapshot.diffMinutes}m`,
    `Best Focus Day: ${snapshot.bestDay ? `${snapshot.bestDay.dayLabel} (${snapshot.bestDay.focusedMinutes}m)` : 'N/A'}`,
    `Most Productive Period: ${snapshot.mostProductivePeriod || 'N/A'}`,
    `Recovery Events: ${snapshot.recoveryCount} (${snapshot.successfulRecoveries} resumed)`,
    '',
    'DAILY BREAKDOWN:',
    ...snapshot.dailyBreakdown.map(
      (d) => `- ${d.dayLabel} (${d.dateKey}): ${d.focusedMinutes}m across ${d.sessions} sessions`,
    ),
    '',
    'REFLECTION:',
    `What went well: ${review?.wentWell || '—'}`,
    `What distracted me: ${review?.distractions || '—'}`,
    `To improve next week: ${review?.toImprove || '—'}`,
    `Most important goal next week: ${review?.nextWeekGoal || '—'}`,
  ];
  return lines.join('\n');
}

export function getStartOfDaySafe(ts: number): number {
  return startOfDay(ts);
}
