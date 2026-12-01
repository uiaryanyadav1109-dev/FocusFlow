import type { SessionRecord, TaskItem } from '../types';
import { DAY, startOfDay, startOfMonth, startOfWeek } from '../utils/analytics';
import { calculateStreak } from '../utils/gamification';
import { getLocalDateStr } from './planner';

export interface DayActivityRecord {
  dateKey: string;
  timestamp: number;
  focusedMs: number;
  focusMinutes: number;
  sessionsCount: number;
  completedSessionsCount: number;
  tasksCompletedCount: number;
  intensityLevel: 0 | 1 | 2 | 3 | 4;
  sessions: SessionRecord[];
  completedTasks: TaskItem[];
}

export interface HeatmapSummary {
  currentStreak: number;
  longestStreak: number;
  totalFocusHours: number;
  totalFocusedMs: number;
  activeDays: number;
  totalCompletedSessions: number;
  totalCompletedTasks: number;
  mostProductiveDayOfWeek: string | null;
  mostProductiveHourLabel: string | null;
  thisWeekMinutes: number;
  lastWeekMinutes: number;
  thisMonthMinutes: number;
  lastMonthMinutes: number;
}

/**
 * Deduplicates session records by ID and ignores malformed entries.
 */
export function deduplicateSessions(history: SessionRecord[]): SessionRecord[] {
  const seen = new Set<string>();
  const clean: SessionRecord[] = [];
  for (const r of history) {
    if (!r || !r.id || typeof r.startedAt !== 'number' || typeof r.focusedMs !== 'number') continue;
    if (r.focusedMs < 0) continue;
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    clean.push(r);
  }
  return clean;
}

export function getIntensityLevel(focusMinutes: number): 0 | 1 | 2 | 3 | 4 {
  if (focusMinutes <= 0) return 0;
  if (focusMinutes < 30) return 1;
  if (focusMinutes < 60) return 2;
  if (focusMinutes < 120) return 3;
  return 4;
}

/**
 * Aggregates real stored sessions and completed tasks by local YYYY-MM-DD key.
 */
export function buildDailyActivityMap(
  history: SessionRecord[],
  tasks: TaskItem[] = [],
): Map<string, DayActivityRecord> {
  const map = new Map<string, DayActivityRecord>();
  const cleanHistory = deduplicateSessions(history);

  const ensureDay = (ts: number): DayActivityRecord => {
    const dayStart = startOfDay(ts);
    const key = getLocalDateStr(new Date(dayStart));
    let entry = map.get(key);
    if (!entry) {
      entry = {
        dateKey: key,
        timestamp: dayStart,
        focusedMs: 0,
        focusMinutes: 0,
        sessionsCount: 0,
        completedSessionsCount: 0,
        tasksCompletedCount: 0,
        intensityLevel: 0,
        sessions: [],
        completedTasks: [],
      };
      map.set(key, entry);
    }
    return entry;
  };

  for (const rec of cleanHistory) {
    const entry = ensureDay(rec.startedAt);
    entry.focusedMs += rec.focusedMs;
    entry.sessionsCount += 1;
    if (rec.completed) entry.completedSessionsCount += 1;
    entry.sessions.push(rec);
  }

  for (const task of tasks) {
    if (!task.completed || !task.completedAt) continue;
    const entry = ensureDay(task.completedAt);
    entry.tasksCompletedCount += 1;
    entry.completedTasks.push(task);
  }

  for (const entry of map.values()) {
    entry.focusMinutes = Math.round(entry.focusedMs / 60_000);
    entry.intensityLevel = getIntensityLevel(entry.focusMinutes);
    entry.sessions.sort((a, b) => b.startedAt - a.startedAt);
  }

  return map;
}

function formatHourRange(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export function computeHeatmapSummary(
  history: SessionRecord[],
  tasks: TaskItem[] = [],
  now: number = Date.now(),
): HeatmapSummary {
  const cleanHistory = deduplicateSessions(history);
  const dayMap = buildDailyActivityMap(cleanHistory, tasks);
  const streak = calculateStreak(cleanHistory, now);

  let totalFocusedMs = 0;
  let totalCompletedSessions = 0;
  const weekdayTotals = new Array<number>(7).fill(0);
  const hourTotals = new Array<number>(24).fill(0);

  for (const r of cleanHistory) {
    totalFocusedMs += r.focusedMs;
    if (r.completed) totalCompletedSessions += 1;
    const dt = new Date(r.startedAt);
    weekdayTotals[dt.getDay()] += r.focusedMs;
    hourTotals[dt.getHours()] += r.focusedMs;
  }

  const activeDays = Array.from(dayMap.values()).filter((d) => d.focusedMs > 0).length;
  const totalCompletedTasks = tasks.filter((t) => t.completed).length;

  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let bestDayIdx = -1;
  let bestDayMs = 0;
  weekdayTotals.forEach((ms, idx) => {
    if (ms > bestDayMs) {
      bestDayMs = ms;
      bestDayIdx = idx;
    }
  });

  let bestHourIdx = -1;
  let bestHourMs = 0;
  hourTotals.forEach((ms, idx) => {
    if (ms > bestHourMs) {
      bestHourMs = ms;
      bestHourIdx = idx;
    }
  });

  const thisWeekStart = startOfWeek(now);
  const lastWeekStart = thisWeekStart - 7 * DAY;
  const thisMonthStart = startOfMonth(now);
  const prevMonthDate = new Date(thisMonthStart);
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const lastMonthStart = prevMonthDate.getTime();

  let thisWeekMs = 0;
  let lastWeekMs = 0;
  let thisMonthMs = 0;
  let lastMonthMs = 0;

  for (const r of cleanHistory) {
    if (r.startedAt >= thisWeekStart) thisWeekMs += r.focusedMs;
    else if (r.startedAt >= lastWeekStart) lastWeekMs += r.focusedMs;

    if (r.startedAt >= thisMonthStart) thisMonthMs += r.focusedMs;
    else if (r.startedAt >= lastMonthStart) lastMonthMs += r.focusedMs;
  }

  return {
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    totalFocusHours: Math.round((totalFocusedMs / 3_600_000) * 10) / 10,
    totalFocusedMs,
    activeDays,
    totalCompletedSessions,
    totalCompletedTasks,
    mostProductiveDayOfWeek: bestDayIdx >= 0 ? WEEKDAYS[bestDayIdx] : null,
    mostProductiveHourLabel: bestHourIdx >= 0 ? formatHourRange(bestHourIdx) : null,
    thisWeekMinutes: Math.round(thisWeekMs / 60_000),
    lastWeekMinutes: Math.round(lastWeekMs / 60_000),
    thisMonthMinutes: Math.round(thisMonthMs / 60_000),
    lastMonthMinutes: Math.round(lastMonthMs / 60_000),
  };
}

export function getMonthCalendarDays(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(getLocalDateStr(new Date(year, monthIndex, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
