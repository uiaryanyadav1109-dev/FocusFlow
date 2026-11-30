import type { SessionRecord } from '../types';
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

export type BadgeIconKey = 'sprout' | 'flame' | 'zap' | 'shield' | 'target' | 'award' | 'sun';

export interface Badge {
  id: string;
  title: string;
  description: string;
  iconKey: BadgeIconKey;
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

  let currentStreak = 0;
  let checkDay = todayHasSession ? today : today - oneDayMs;

  while (daySet.has(checkDay)) {
    currentStreak++;
    checkDay -= oneDayMs;
  }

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
    totalXp += (r.nudgesHeeded || 0) * 10; // 10 XP per heeded intervention
    if (r.completed) totalXp += 25; // 25 XP goal completion bonus
  }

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

export function checkAchievements(records: SessionRecord[]): Badge[] {
  const completedSessions = records.filter((r) => r.completed).length;
  const totalFocusedMinutes = Math.round(records.reduce((acc, r) => acc + r.focusedMs, 0) / 60_000);
  const totalHeededNudges = records.reduce((acc, r) => acc + (r.nudgesHeeded || 0), 0);
  const streak = calculateStreak(records);

  const hasLongSession = records.some((r) => r.focusedMs >= 50 * 60_000 && r.completed);

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your first focused work session.',
      iconKey: 'sprout',
      unlocked: completedSessions >= 1,
      progressText: `${Math.min(1, completedSessions)}/1 session`,
    },
    {
      id: 'first-hour',
      title: 'The First Hour',
      description: 'Log 60 minutes of uninterrupted focus.',
      iconKey: 'sun',
      unlocked: totalFocusedMinutes >= 60,
      progressText: `${Math.min(60, totalFocusedMinutes)}/60 min`,
    },
    {
      id: 'tenacity',
      title: 'Tenacity',
      description: 'Complete 10 focus sessions.',
      iconKey: 'target',
      unlocked: completedSessions >= 10,
      progressText: `${Math.min(10, completedSessions)}/10 sessions`,
    },
    {
      id: 'week-strong',
      title: 'Consistent Rhythm',
      description: 'Maintain a 5-day daily focus streak.',
      iconKey: 'flame',
      unlocked: streak.longestStreak >= 5,
      progressText: `${Math.min(5, streak.longestStreak)}/5 days`,
    },
    {
      id: 'deep-diver',
      title: 'Deep Diver',
      description: 'Complete a single uninterrupted session of 50 minutes or more.',
      iconKey: 'zap',
      unlocked: hasLongSession,
      progressText: hasLongSession ? 'Achieved' : '0/1 session (50m+)',
    },
    {
      id: 'shield-master',
      title: 'Distraction Shield',
      description: 'Resist 10 distracting impulse websites during active work.',
      iconKey: 'shield',
      unlocked: totalHeededNudges >= 10,
      progressText: `${Math.min(10, totalHeededNudges)}/10 heeded`,
    },
    {
      id: 'centurion',
      title: 'Centurion',
      description: 'Complete 50 total focus sessions.',
      iconKey: 'award',
      unlocked: completedSessions >= 50,
      progressText: `${Math.min(50, completedSessions)}/50 sessions`,
    },
  ];
}
