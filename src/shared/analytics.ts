import type { SessionRecord, Tag } from './types';

export const DAY = 86_400_000;

export const startOfDay = (ts: number) => {
  const d = new Date(ts);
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
}

export function summarize(records: SessionRecord[], from: number, to = Infinity): Summary {
  const rs = records.filter((r) => r.startedAt >= from && r.startedAt < to);
  const sum = (f: (r: SessionRecord) => number) => rs.reduce((a, r) => a + f(r), 0);
  const completed = rs.filter((r) => r.completed).length;
  return {
    sessions: rs.length,
    focusedMs: sum((r) => r.focusedMs),
    plannedMs: sum((r) => r.plannedMs),
    shown: sum((r) => r.nudgesShown),
    heeded: sum((r) => r.nudgesHeeded),
    completed,
    completionRate: rs.length ? completed / rs.length : 0,
    savedMs: sum((r) => r.savedMs),
  };
}

export interface DayPoint {
  label: string;
  focusedMs: number;
  plannedMs: number;
}

export function dailySeries(records: SessionRecord[], now: number, days = 7): DayPoint[] {
  const today = startOfDay(now);
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const from = d.getTime();
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const s = summarize(records, from, next.getTime());
    out.push({
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      focusedMs: s.focusedMs,
      plannedMs: s.plannedMs,
    });
  }
  return out;
}

export function tagBreakdown(records: SessionRecord[]): { tag: Tag; ms: number }[] {
  const m = new Map<Tag, number>();
  for (const r of records) m.set(r.tag, (m.get(r.tag) ?? 0) + r.focusedMs);
  return [...m.entries()].map(([tag, ms]) => ({ tag, ms })).sort((a, b) => b.ms - a.ms);
}

const BUCKETS = ['morning', 'afternoon', 'evening'] as const;
type Bucket = (typeof BUCKETS)[number];
const bucketOf = (hour: number): Bucket => (hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');

export function insight(records: SessionRecord[]): string {
  if (records.length < 4) return 'Complete a few more sessions and FocusFlow will start spotting your best time of day.';
  const groups: Record<Bucket, number[]> = { morning: [], afternoon: [], evening: [] };
  for (const r of records) groups[bucketOf(new Date(r.startedAt).getHours())].push(r.focusedMs);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  let best: { b: Bucket; pct: number } | null = null;
  for (const b of BUCKETS) {
    const mine = groups[b];
    const others = BUCKETS.filter((o) => o !== b).flatMap((o) => groups[o]);
    if (!mine.length || !others.length) continue;
    const pct = Math.round((avg(mine) / avg(others) - 1) * 100);
    if (!best || pct > best.pct) best = { b, pct };
  }
  if (best && best.pct >= 5) {
    return `You stay focused ${best.pct}% longer during ${best.b} sessions. Try scheduling your hardest objective then.`;
  }
  return 'Your focus is steady across the day. Nice — consistency is the hard part.';
}
