import type { SessionRecord } from './types';
import { startOfDay } from './analytics';

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  todayHasSession: boolean;
}

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progressText: string;
}

const LEVEL_TITLES = [
  'Focus Apprentice',
  'Deep Work Seeker',
  'Flow Navigator',
  'Distraction Slayer',
  'Hyper-Focus Adept',
  'Zen Master',
  'Productivity Legend',
];

export function calculateStreak(records: SessionRecord[], now = Date.now()): StreakInfo {
  if (records.length === 0) {
    return { currentStreak: 0, longestStreak: 0, todayHasSession: false };
  }

  // Get unique day timestamps (start of day) sorted ascending
  const daySet = new Set<number>();
  for (const r of records) {
    if (r.focusedMs > 0) {
      daySet.add(startOfDay(r.startedAt));
    }
  }

  const sortedDays = Array.from(daySet).sort((a, b) => a - b);
  if (sortedDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0, todayHasSession: false };
  }

  const today = startOfDay(now);
  const oneDayMs = 86_400_000;
  const todayHasSession = daySet.has(today);

  // Calculate current streak backwards from today or yesterday
  let currentStreak = 0;
  let checkDay = todayHasSession ? today : today - oneDayMs;

  while (daySet.has(checkDay)) {
    currentStreak++;
    checkDay -= oneDayMs;
  }

  // Calculate longest streak
  let longestStreak = 0;
  let running = 0;
  let prevDay = -1;

  for (const d of sortedDays) {
    if (prevDay === -1) {
      running = 1;
    } else if (Math.round((d - prevDay) / oneDayMs) === 1) {
      running++;
    } else {
      running = 1;
    }
    prevDay = d;
    if (running > longestStreak) longestStreak = running;
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    todayHasSession,
  };
}

export function calculateLevel(records: SessionRecord[]): LevelInfo {
  let totalXp = 0;
  for (const r of records) {
    const min = Math.round(r.focusedMs / 60_000);
    totalXp += min; // 1 XP per minute focused
    totalXp += (r.nudgesHeeded || 0) * 10; // 10 XP bonus per heeded distraction
    if (r.completed) totalXp += 25; // 25 XP bonus for completed goal
  }

  // Level curve: Base 250 XP for L1, +250 per level
  let level = 1;
  let xpThreshold = 300;
  let prevThreshold = 0;

  while (totalXp >= xpThreshold && level < 50) {
    level++;
    prevThreshold = xpThreshold;
    xpThreshold += level * 300;
  }

  const currentLevelXp = totalXp - prevThreshold;
  const nextLevelXp = xpThreshold - prevThreshold;
  const progressPct = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  const titleIndex = Math.min(level - 1, LEVEL_TITLES.length - 1);
  const title = LEVEL_TITLES[titleIndex];

  return {
    level,
    title,
    totalXp,
    currentLevelXp,
    nextLevelXp,
    progressPct,
  };
}

export function getBadges(records: SessionRecord[], streak: StreakInfo, level: LevelInfo): Badge[] {
  const totalMinutes = Math.round(records.reduce((a, r) => a + r.focusedMs, 0) / 60_000);
  const completedCount = records.filter((r) => r.completed).length;
  const totalHeeded = records.reduce((a, r) => a + (r.nudgesHeeded || 0), 0);

  return [
    {
      id: 'first-step',
      title: 'First Flow',
      description: 'Completed your very first focus session.',
      icon: '🌱',
      unlocked: records.length >= 1,
      progressText: records.length >= 1 ? 'Unlocked' : '0/1 sessions',
    },
    {
      id: 'streak-3',
      title: 'Consistency Spark',
      description: 'Maintained a 3-day focus streak.',
      icon: '🔥',
      unlocked: streak.longestStreak >= 3,
      progressText: `${Math.min(streak.longestStreak, 3)}/3 days`,
    },
    {
      id: 'streak-7',
      title: 'Unstoppable Momentum',
      description: 'Reached a 7-day focus streak.',
      icon: '⚡',
      unlocked: streak.longestStreak >= 7,
      progressText: `${Math.min(streak.longestStreak, 7)}/7 days`,
    },
    {
      id: 'centurion',
      title: 'Centurion',
      description: 'Focused for over 100 total minutes.',
      icon: '🛡️',
      unlocked: totalMinutes >= 100,
      progressText: `${Math.min(totalMinutes, 100)}/100 mins`,
    },
    {
      id: 'slayer',
      title: 'Rabbit Hole Slayer',
      description: 'Heeded 10 distraction nudges and got back on track.',
      icon: '🎯',
      unlocked: totalHeeded >= 10,
      progressText: `${Math.min(totalHeeded, 10)}/10 heeded`,
    },
    {
      id: 'finisher',
      title: 'Goal Master',
      description: 'Completed 5 planned objectives to the finish line.',
      icon: '🏆',
      unlocked: completedCount >= 5,
      progressText: `${Math.min(completedCount, 5)}/5 completed`,
    },
    {
      id: 'level-5',
      title: 'Zen Master',
      description: 'Reached Focus Level 5.',
      icon: '🧘',
      unlocked: level.level >= 5,
      progressText: `Level ${level.level}/5`,
    },
  ];
}
