import type { SessionRecord, Tag } from '../types';

export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

export const startOfDay = (ts: number): number => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const startOfWeek = (ts: number): number => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  return d.getTime();
};

export const startOfMonth = (ts: number): number => {
  const d = new Date(ts);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export interface Summary {
  sessions: number;
  focusedMs: number;
  plannedMs: number;
  shown: number;
  heeded: number;
  completed: number;
  completionRate: number;
  savedMs: number;
  avgDurationMs: number;
}

const MAX_SINGLE_SESSION_MS = 24 * HOUR;

/**
 * Deduplicates session records by ID and clamps negative or corrupted durations.
 */
export function sanitizeSessionRecords(records: SessionRecord[]): SessionRecord[] {
  const seen = new Set<string>();
  const clean: SessionRecord[] = [];
  for (const r of records) {
    if (!r || typeof r.id !== 'string' || seen.has(r.id)) continue;
    seen.add(r.id);
    clean.push({
      ...r,
      focusedMs: Math.max(0, Math.min(Number(r.focusedMs) || 0, MAX_SINGLE_SESSION_MS)),
      plannedMs: Math.max(0, Math.min(Number(r.plannedMs) || 0, MAX_SINGLE_SESSION_MS)),
      savedMs: Math.max(0, Number(r.savedMs) || 0),
      nudgesShown: Math.max(0, Number(r.nudgesShown) || 0),
      nudgesHeeded: Math.max(0, Number(r.nudgesHeeded) || 0),
    });
  }
  return clean;
}

export function summarize(records: SessionRecord[], from: number, to = Infinity): Summary {
  const rs = sanitizeSessionRecords(records).filter(
    (r) => r.startedAt >= from && r.startedAt < to,
  );
  const sum = (f: (r: SessionRecord) => number) => rs.reduce((a, r) => a + f(r), 0);
  const completed = rs.filter((r) => r.completed).length;
  const focusedMs = sum((r) => r.focusedMs);

  return {
    sessions: rs.length,
    focusedMs,
    plannedMs: sum((r) => r.plannedMs),
    shown: sum((r) => r.nudgesShown),
    heeded: sum((r) => r.nudgesHeeded),
    completed,
    completionRate: rs.length ? completed / rs.length : 0,
    savedMs: sum((r) => r.savedMs),
    avgDurationMs: rs.length ? Math.round(focusedMs / rs.length) : 0,
  };
}

export interface DayFocusPoint {
  date: string;
  dayLabel: string;
  focusedMs: number;
  sessions: number;
}

/**
 * Generates continuous 7-day focus series ending today (DST-safe calendar boundaries).
 */
export function last7DaysSeries(records: SessionRecord[], now = Date.now()): DayFocusPoint[] {
  const cleanRecords = sanitizeSessionRecords(records);
  const anchor = new Date(now);
  const points: DayFocusPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const startDate = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - i);
    const endDate = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - i + 1);
    const dayStart = startDate.getTime();
    const dayEnd = endDate.getTime();
    const dayRecords = cleanRecords.filter((r) => r.startedAt >= dayStart && r.startedAt < dayEnd);
    const focusedMs = dayRecords.reduce((a, r) => a + r.focusedMs, 0);

    const dayLabel = startDate.toLocaleDateString('en-US', { weekday: 'short' });
    const dateStr = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    points.push({
      date: dateStr,
      dayLabel,
      focusedMs,
      sessions: dayRecords.length,
    });
  }

  return points;
}

export interface TagBreakdown {
  tag: Tag | 'Other';
  focusedMs: number;
  sessions: number;
  percentage: number;
}

/**
 * Breakdown by tag or category.
 */
export function tagBreakdown(records: SessionRecord[]): TagBreakdown[] {
  if (records.length === 0) return [];
  const map: Record<string, { focusedMs: number; sessions: number }> = {};
  let totalFocused = 0;

  for (const r of records) {
    const tag = r.tag || 'Other';
    if (!map[tag]) map[tag] = { focusedMs: 0, sessions: 0 };
    map[tag].focusedMs += r.focusedMs;
    map[tag].sessions += 1;
    totalFocused += r.focusedMs;
  }

  return Object.entries(map).map(([tag, data]) => ({
    tag: tag as Tag | 'Other',
    focusedMs: data.focusedMs,
    sessions: data.sessions,
    percentage: totalFocused > 0 ? Math.round((data.focusedMs / totalFocused) * 100) : 0,
  }));
}

/**
 * Hourly distribution (0 - 23 hours).
 */
export function hourlyDistribution(records: SessionRecord[]): number[] {
  const hours = new Array(24).fill(0);
  for (const r of records) {
    const h = new Date(r.startedAt).getHours();
    hours[h] += r.focusedMs;
  }
  return hours;
}

export interface ProductivityInsight {
  id: string;
  title: string;
  message: string;
  type: 'positive' | 'neutral' | 'trend';
  evidence: string;
}

/**
 * Generates deterministic, evidence-based productivity insights.
 * Never fabricates numbers or claims psychological conclusions.
 */
export function generateInsights(records: SessionRecord[], dailyGoalMinutes = 120, now = Date.now()): ProductivityInsight[] {
  if (records.length < 3) return [];
  const insights: ProductivityInsight[] = [];

  // 1. Weekly comparison (This week vs Last week)
  const thisWeekStart = startOfWeek(now);
  const lastWeekStart = thisWeekStart - 7 * DAY;
  const thisWeek = summarize(records, thisWeekStart);
  const lastWeek = summarize(records, lastWeekStart, thisWeekStart);

  if (lastWeek.focusedMs > 0) {
    const diffMs = thisWeek.focusedMs - lastWeek.focusedMs;
    const diffMinutes = Math.round(Math.abs(diffMs) / MIN);
    if (diffMs > 15 * MIN) {
      insights.push({
        id: 'week-increase',
        title: 'Weekly Focus Increased',
        message: `You have completed ${diffMinutes}m more focus time this week than during the same window last week.`,
        type: 'positive',
        evidence: `This week: ${Math.round(thisWeek.focusedMs / MIN)}m vs Last week: ${Math.round(lastWeek.focusedMs / MIN)}m.`,
      });
    } else if (diffMs < -30 * MIN && new Date(now).getDay() > 3) {
      insights.push({
        id: 'week-decrease',
        title: 'Focus Volume Below Previous Week',
        message: `You are currently ${diffMinutes}m behind last week's focus volume.`,
        type: 'neutral',
        evidence: `This week: ${Math.round(thisWeek.focusedMs / MIN)}m vs Last week: ${Math.round(lastWeek.focusedMs / MIN)}m.`,
      });
    }
  }

  // 2. Daily Goal Consistency (Past 7 days)
  const last7Days = last7DaysSeries(records, now);
  const targetMs = dailyGoalMinutes * MIN;
  const daysHitTarget = last7Days.filter((d) => d.focusedMs >= targetMs).length;

  if (daysHitTarget >= 4) {
    insights.push({
      id: 'target-consistency',
      title: 'Strong Goal Consistency',
      message: `You achieved your daily target of ${dailyGoalMinutes}m on ${daysHitTarget} of the past 7 days.`,
      type: 'positive',
      evidence: `${daysHitTarget}/7 days exceeded ${dailyGoalMinutes}m threshold.`,
    });
  }

  // 3. Most Productive Time of Day
  const hours = hourlyDistribution(records);
  let bestHour = 0;
  let maxHourMs = 0;
  for (let h = 0; h < 24; h++) {
    if (hours[h] > maxHourMs) {
      maxHourMs = hours[h];
      bestHour = h;
    }
  }

  if (maxHourMs >= 45 * MIN) {
    const period = bestHour < 12 ? 'morning' : bestHour < 17 ? 'afternoon' : 'evening';
    const formattedHour = `${bestHour % 12 || 12}${bestHour < 12 ? 'am' : 'pm'}`;
    insights.push({
      id: 'peak-hour',
      title: `Peak Focus Window: ${period}`,
      message: `Your highest focus concentration historically occurs around ${formattedHour}.`,
      type: 'trend',
      evidence: `${Math.round(maxHourMs / MIN)}m logged in the ${formattedHour} window.`,
    });
  }

  // 4. Primary Work Category
  const tags = tagBreakdown(records);
  if (tags.length > 0 && tags[0].percentage >= 40) {
    insights.push({
      id: 'primary-category',
      title: `Focus Centered on ${tags[0].tag}`,
      message: `${tags[0].percentage}% of your logged focus time was dedicated to "${tags[0].tag}".`,
      type: 'neutral',
      evidence: `${Math.round(tags[0].focusedMs / MIN)}m recorded across ${tags[0].sessions} sessions.`,
    });
  }

  return insights;
}

export function insight(records: SessionRecord[]): string {
  const insights = generateInsights(records);
  if (insights.length === 0) return 'Log a few more focus sessions to unlock personalized productivity trends.';
  return `${insights[0].title}: ${insights[0].message}`;
}

