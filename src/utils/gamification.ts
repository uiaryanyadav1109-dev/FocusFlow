import type { SessionRecord, XPTransaction, UnlockedAchievement } from '../types';
import { sanitizeSessionRecords, startOfDay } from './analytics';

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
export type AchievementCategory = 'focus' | 'consistency' | 'long-session' | 'special';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'special';

export interface Badge {
  id: string;
  title: string;
  description: string;
  iconKey: BadgeIconKey;
  category: AchievementCategory;
  tier: AchievementTier;
  requirement: string;
  progressPct: number;
  unlocked: boolean;
  unlockedAt?: number;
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

export function computeLedgerXP(transactions: XPTransaction[]): number {
  return transactions.reduce((acc, t) => acc + t.amount, 0);
}

export function generateSessionXPTransactions(records: SessionRecord[]): XPTransaction[] {
  const txs: XPTransaction[] = [];
  for (const r of sanitizeSessionRecords(records)) {
    if (r.focusedMs <= 0) continue;
    const minutes = Math.floor(r.focusedMs / 60_000);
    const baseAmount = minutes * 10;
    txs.push({
      id: `xp-base-${r.id}`,
      timestamp: r.endedAt || r.startedAt,
      amount: baseAmount,
      reason: `Focused for ${minutes}m in "${r.goal}"`,
      sourceSessionId: r.id,
    });

    if (r.completed) {
      txs.push({
        id: `xp-complete-${r.id}`,
        timestamp: r.endedAt || r.startedAt,
        amount: 50,
        reason: `Completed full planned focus session`,
        sourceSessionId: r.id,
      });
    }

    if (r.nudgesHeeded && r.nudgesHeeded > 0) {
      txs.push({
        id: `xp-shield-${r.id}`,
        timestamp: r.endedAt || r.startedAt,
        amount: r.nudgesHeeded * 15,
        reason: `Shielded distractions (${r.nudgesHeeded} impulses resisted)`,
        sourceSessionId: r.id,
      });
    }
  }
  return txs;
}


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
  const prevCalendarDay = (ts: number) => {
    const d = new Date(ts);
    d.setDate(d.getDate() - 1);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };

  const todayHasSession = daySet.has(today);

  let currentStreak = 0;
  let checkDay = todayHasSession ? today : prevCalendarDay(today);

  while (daySet.has(checkDay)) {
    currentStreak++;
    checkDay = prevCalendarDay(checkDay);
  }

  let longestStreak = 0;
  let running = 0;
  let prevDay = -1;

  for (const d of sortedDays) {
    if (prevDay === -1) {
      running = 1;
    } else if (Math.round((d - prevDay) / 86_400_000) === 1) {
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
  for (const r of sanitizeSessionRecords(records)) {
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

export function checkAchievements(
  records: SessionRecord[],
  storedUnlocks: UnlockedAchievement[] = [],
): Badge[] {
  const completedSessions = records.filter((r) => r.completed).length;
  const totalFocusedMinutes = Math.round(records.reduce((acc, r) => acc + r.focusedMs, 0) / 60_000);
  const totalHeededNudges = records.reduce((acc, r) => acc + (r.nudgesHeeded || 0), 0);
  const streak = calculateStreak(records);

  const hasLongSession = records.some((r) => r.focusedMs >= 50 * 60_000 && r.completed);

  const unlockMap = new Map<string, number>();
  for (const u of storedUnlocks) {
    unlockMap.set(u.id, u.unlockedAt);
  }

  const defs = [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your first focused work session.',
      iconKey: 'sprout' as BadgeIconKey,
      category: 'focus' as AchievementCategory,
      tier: 'bronze' as AchievementTier,
      requirement: 'Complete 1 focus session',
      progressPct: Math.min(100, Math.round((completedSessions / 1) * 100)),
      qualifies: completedSessions >= 1,
      progressText: `${Math.min(1, completedSessions)}/1 session`,
    },
    {
      id: 'first-hour',
      title: 'The First Hour',
      description: 'Log 60 minutes of uninterrupted focus.',
      iconKey: 'sun' as BadgeIconKey,
      category: 'focus' as AchievementCategory,
      tier: 'bronze' as AchievementTier,
      requirement: 'Accumulate 60 total focus minutes',
      progressPct: Math.min(100, Math.round((totalFocusedMinutes / 60) * 100)),
      qualifies: totalFocusedMinutes >= 60,
      progressText: `${Math.min(60, totalFocusedMinutes)}/60 min`,
    },
    {
      id: 'tenacity',
      title: 'Tenacity',
      description: 'Complete 10 focus sessions.',
      iconKey: 'target' as BadgeIconKey,
      category: 'focus' as AchievementCategory,
      tier: 'silver' as AchievementTier,
      requirement: 'Complete 10 focus sessions',
      progressPct: Math.min(100, Math.round((completedSessions / 10) * 100)),
      qualifies: completedSessions >= 10,
      progressText: `${Math.min(10, completedSessions)}/10 sessions`,
    },
    {
      id: 'week-strong',
      title: 'Consistent Rhythm',
      description: 'Maintain a 5-day daily focus streak.',
      iconKey: 'flame' as BadgeIconKey,
      category: 'consistency' as AchievementCategory,
      tier: 'silver' as AchievementTier,
      requirement: 'Reach a 5-day active streak',
      progressPct: Math.min(100, Math.round((streak.longestStreak / 5) * 100)),
      qualifies: streak.longestStreak >= 5,
      progressText: `${Math.min(5, streak.longestStreak)}/5 days`,
    },
    {
      id: 'deep-diver',
      title: 'Deep Diver',
      description: 'Complete a single uninterrupted session of 50 minutes or more.',
      iconKey: 'zap' as BadgeIconKey,
      category: 'long-session' as AchievementCategory,
      tier: 'gold' as AchievementTier,
      requirement: 'Complete a 50+ minute session',
      progressPct: hasLongSession ? 100 : 0,
      qualifies: hasLongSession,
      progressText: hasLongSession ? 'Achieved' : '0/1 session (50m+)',
    },
    {
      id: 'shield-master',
      title: 'Distraction Shield',
      description: 'Resist 10 distracting impulse websites during active work.',
      iconKey: 'shield' as BadgeIconKey,
      category: 'special' as AchievementCategory,
      tier: 'special' as AchievementTier,
      requirement: 'Heed 10 distraction check-ins',
      progressPct: Math.min(100, Math.round((totalHeededNudges / 10) * 100)),
      qualifies: totalHeededNudges >= 10,
      progressText: `${Math.min(10, totalHeededNudges)}/10 heeded`,
    },
    {
      id: 'centurion',
      title: 'Centurion',
      description: 'Complete 50 total focus sessions.',
      iconKey: 'award' as BadgeIconKey,
      category: 'focus' as AchievementCategory,
      tier: 'gold' as AchievementTier,
      requirement: 'Complete 50 focus sessions',
      progressPct: Math.min(100, Math.round((completedSessions / 50) * 100)),
      qualifies: completedSessions >= 50,
      progressText: `${Math.min(50, completedSessions)}/50 sessions`,
    },
  ];

  return defs.map((d) => {
    const isUnlocked = d.qualifies || unlockMap.has(d.id);
    const unlockedAt = unlockMap.get(d.id);
    return {
      id: d.id,
      title: d.title,
      description: d.description,
      iconKey: d.iconKey,
      category: d.category,
      tier: d.tier,
      requirement: d.requirement,
      progressPct: isUnlocked ? 100 : d.progressPct,
      unlocked: isUnlocked,
      unlockedAt,
      progressText: d.progressText,
    };
  });
}
