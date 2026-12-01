import type {
  ChallengeItem,
  ClaimedChallengeReward,
  RecoveryEvent,
  SessionRecord,
  TaskItem,
} from '../types';
import { DAY, MIN, startOfDay, startOfWeek } from '../utils/analytics';
import { calculateStreak } from '../utils/gamification';
import { getLocalDateStr } from './planner';

export interface PersonalRecords {
  longestSessionMinutes: number;
  bestDayMinutes: number;
  bestDayDate: string | null;
  bestWeekMinutes: number;
  mostTasksInOneDay: number;
  longestStreakDays: number;
  totalCompletedSessions: number;
  totalHoursFocused: number;
  successfulRecoveries: number;
  weeklyGoalsAchieved: number;
}

export function computePersonalRecords(
  history: SessionRecord[],
  tasks: TaskItem[],
  recoveryEvents: RecoveryEvent[],
  dailyGoalMinutes = 120,
): PersonalRecords {
  let longestSessionMs = 0;
  let totalCompletedSessions = 0;
  let totalFocusedMs = 0;

  const dayFocusMap = new Map<string, number>();
  const weekFocusMap = new Map<string, number>();

  for (const r of history) {
    totalFocusedMs += r.focusedMs;
    if (r.completed) totalCompletedSessions += 1;
    if (r.focusedMs > longestSessionMs) longestSessionMs = r.focusedMs;

    const dKey = getLocalDateStr(new Date(startOfDay(r.startedAt)));
    dayFocusMap.set(dKey, (dayFocusMap.get(dKey) || 0) + r.focusedMs);

    const wKey = getLocalDateStr(new Date(startOfWeek(r.startedAt)));
    weekFocusMap.set(wKey, (weekFocusMap.get(wKey) || 0) + r.focusedMs);
  }

  let bestDayMs = 0;
  let bestDayDate: string | null = null;
  for (const [dKey, ms] of dayFocusMap.entries()) {
    if (ms > bestDayMs) {
      bestDayMs = ms;
      bestDayDate = dKey;
    }
  }

  let bestWeekMs = 0;
  let weeklyGoalsAchieved = 0;
  const weeklyTargetMs = Math.max(1, dailyGoalMinutes * 7) * MIN;
  for (const ms of weekFocusMap.values()) {
    if (ms > bestWeekMs) bestWeekMs = ms;
    if (ms >= weeklyTargetMs) weeklyGoalsAchieved += 1;
  }

  const dayTasksMap = new Map<string, number>();
  for (const t of tasks) {
    if (!t.completed || !t.completedAt) continue;
    const dKey = getLocalDateStr(new Date(startOfDay(t.completedAt)));
    dayTasksMap.set(dKey, (dayTasksMap.get(dKey) || 0) + 1);
  }
  const mostTasksInOneDay = Math.max(0, ...dayTasksMap.values());

  const streak = calculateStreak(history);
  const successfulRecoveries = recoveryEvents.filter((e) => e.resumedSuccessfully).length;

  return {
    longestSessionMinutes: Math.round(longestSessionMs / MIN),
    bestDayMinutes: Math.round(bestDayMs / MIN),
    bestDayDate,
    bestWeekMinutes: Math.round(bestWeekMs / MIN),
    mostTasksInOneDay,
    longestStreakDays: streak.longestStreak,
    totalCompletedSessions,
    totalHoursFocused: Math.round((totalFocusedMs / 3_600_000) * 10) / 10,
    successfulRecoveries,
    weeklyGoalsAchieved,
  };
}

export const PRESET_CHALLENGES: ChallengeItem[] = [
  {
    id: 'ch-daily-3-sessions',
    title: 'Complete 3 Focus Sessions Today',
    description: 'Finish three focused blocks at your own pace.',
    period: 'daily',
    metric: 'sessions',
    target: 3,
    xpReward: 40,
  },
  {
    id: 'ch-daily-60-min',
    title: 'Focus for 60 Minutes Today',
    description: 'Accumulate one hour of intentional focus.',
    period: 'daily',
    metric: 'minutes',
    target: 60,
    xpReward: 35,
  },
  {
    id: 'ch-daily-1-task',
    title: 'Complete One Important Task',
    description: 'Finish at least one high-priority or planned task today.',
    period: 'daily',
    metric: 'tasks',
    target: 1,
    xpReward: 30,
  },
  {
    id: 'ch-weekly-5-days',
    title: 'Focus 5 Days This Week',
    description: 'Show up on 5 separate days—consistency over intensity.',
    period: 'weekly',
    metric: 'days',
    target: 5,
    xpReward: 100,
  },
  {
    id: 'ch-weekly-goal',
    title: 'Complete Your Weekly Focus Goal',
    description: 'Reach your healthy weekly focus target.',
    period: 'weekly',
    metric: 'minutes',
    target: 420,
    xpReward: 120,
  },
];

export interface ChallengeProgress {
  challenge: ChallengeItem;
  current: number;
  target: number;
  pct: number;
  completed: boolean;
  claimed: boolean;
  claimKey: string;
}

export function evaluateChallenges(
  challenges: ChallengeItem[],
  history: SessionRecord[],
  tasks: TaskItem[],
  claimedRewards: ClaimedChallengeReward[],
  dailyGoalMinutes = 120,
  now: number = Date.now(),
): ChallengeProgress[] {
  const todayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const todayKey = getLocalDateStr(new Date(todayStart));
  const weekKey = getLocalDateStr(new Date(weekStart));

  const todaySessions = history.filter((r) => r.startedAt >= todayStart);
  const weekSessions = history.filter((r) => r.startedAt >= weekStart && r.startedAt < weekStart + 7 * DAY);

  const todayCompletedSessions = todaySessions.filter((r) => r.completed).length;
  const todayMinutes = Math.round(todaySessions.reduce((s, r) => s + r.focusedMs, 0) / MIN);
  const todayCompletedTasks = tasks.filter(
    (t) => t.completed && t.completedAt && t.completedAt >= todayStart,
  ).length;

  const weekCompletedSessions = weekSessions.filter((r) => r.completed).length;
  const weekMinutes = Math.round(weekSessions.reduce((s, r) => s + r.focusedMs, 0) / MIN);
  const weekCompletedTasks = tasks.filter(
    (t) => t.completed && t.completedAt && t.completedAt >= weekStart,
  ).length;
  const weekActiveDays = new Set(
    weekSessions.filter((r) => r.focusedMs > 0).map((r) => getLocalDateStr(new Date(r.startedAt))),
  ).size;

  const claimedKeys = new Set(claimedRewards.map((c) => c.claimKey));

  return challenges.map((ch) => {
    const periodKey = ch.period === 'daily' ? todayKey : weekKey;
    const claimKey = `${ch.id}:${periodKey}`;
    const target =
      ch.id === 'ch-weekly-goal' ? Math.max(60, dailyGoalMinutes * 5) : ch.target;

    let current = 0;
    if (ch.period === 'daily') {
      if (ch.metric === 'sessions') current = todayCompletedSessions;
      else if (ch.metric === 'minutes') current = todayMinutes;
      else if (ch.metric === 'tasks') current = todayCompletedTasks;
      else if (ch.metric === 'days') current = todayMinutes > 0 ? 1 : 0;
      else current = todayCompletedSessions;
    } else {
      if (ch.metric === 'sessions') current = weekCompletedSessions;
      else if (ch.metric === 'minutes') current = weekMinutes;
      else if (ch.metric === 'tasks') current = weekCompletedTasks;
      else if (ch.metric === 'days') current = weekActiveDays;
      else current = weekCompletedSessions;
    }

    const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
    const completed = current >= target;
    return {
      challenge: { ...ch, target },
      current,
      target,
      pct,
      completed,
      claimed: claimedKeys.has(claimKey),
      claimKey,
    };
  });
}
