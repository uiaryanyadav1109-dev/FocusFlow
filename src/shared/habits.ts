import type { HabitCheckIn, HabitItem } from '../types';
import { addDaysToDateStr, getLocalDateStr } from './planner';

export const PREDEFINED_HABITS: Omit<HabitItem, 'id' | 'createdAt'>[] = [
  {
    title: 'Read for 20 minutes',
    category: 'Learning',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
    linkedTag: 'Research',
  },
  {
    title: 'Study daily',
    category: 'Learning',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
    linkedTag: 'Study',
  },
  {
    title: 'Code daily',
    category: 'Skill',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
    linkedTag: 'Deep Work',
  },
  {
    title: 'Exercise',
    category: 'Health',
    frequency: 'daily',
    targetPeriod: 'weekly',
    targetCount: 4,
  },
  {
    title: 'Meditate',
    category: 'Mindfulness',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
  },
  {
    title: 'Plan tomorrow',
    category: 'Productivity',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
  },
  {
    title: 'Sleep on time',
    category: 'Health',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
  },
];

export const HABIT_CATEGORIES = [
  'Productivity',
  'Learning',
  'Skill',
  'Health',
  'Mindfulness',
  'Other',
] as const;

/**
 * Checks in a habit for `dateKey` without creating duplicate records for the same day.
 */
export function toggleHabitCheckIn(
  checkIns: HabitCheckIn[],
  habitId: string,
  dateKey: string = getLocalDateStr(),
  note?: string,
): { nextCheckIns: HabitCheckIn[]; checkedIn: boolean } {
  const existingIdx = checkIns.findIndex(
    (c) => c.habitId === habitId && c.dateKey === dateKey,
  );
  if (existingIdx >= 0) {
    return {
      nextCheckIns: checkIns.filter((_, i) => i !== existingIdx),
      checkedIn: false,
    };
  }
  const entry: HabitCheckIn = {
    id: `hci-${habitId}-${dateKey}`,
    habitId,
    dateKey,
    count: 1,
    note: note?.trim() || undefined,
    timestamp: Date.now(),
  };
  return {
    nextCheckIns: [entry, ...checkIns],
    checkedIn: true,
  };
}

export function isHabitCheckedInOnDate(
  checkIns: HabitCheckIn[],
  habitId: string,
  dateKey: string = getLocalDateStr(),
): boolean {
  return checkIns.some((c) => c.habitId === habitId && c.dateKey === dateKey);
}

/**
 * Computes current & longest streak for a habit using local YYYY-MM-DD keys.
 * Never penalizes missed days; simply counts consecutive completed days.
 */
export function computeHabitStreak(
  checkIns: HabitCheckIn[],
  habitId: string,
  todayKey: string = getLocalDateStr(),
): { currentStreak: number; longestStreak: number; totalCompletions: number } {
  const dates = Array.from(
    new Set(checkIns.filter((c) => c.habitId === habitId).map((c) => c.dateKey)),
  ).sort();

  if (dates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalCompletions: 0 };
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i += 1) {
    if (addDaysToDateStr(dates[i - 1], 1) === dates[i]) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const dateSet = new Set(dates);
  let cursor = dateSet.has(todayKey) ? todayKey : addDaysToDateStr(todayKey, -1);
  let current = 0;
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = addDaysToDateStr(cursor, -1);
  }

  return {
    currentStreak: current,
    longestStreak: longest,
    totalCompletions: dates.length,
  };
}

export function getHabitPeriodProgress(
  habit: HabitItem,
  checkIns: HabitCheckIn[],
  todayKey: string = getLocalDateStr(),
): { completed: number; target: number; pct: number } {
  const daysBack =
    habit.targetPeriod === 'daily' ? 0 : habit.targetPeriod === 'weekly' ? 6 : 29;
  const startKey = addDaysToDateStr(todayKey, -daysBack);
  const completed = checkIns.filter(
    (c) => c.habitId === habit.id && c.dateKey >= startKey && c.dateKey <= todayKey,
  ).length;
  const target = Math.max(1, habit.targetCount || 1);
  return {
    completed,
    target,
    pct: Math.min(100, Math.round((completed / target) * 100)),
  };
}
