import type { DistractionCategory, RecoveryEvent, SessionRecord } from '../types';
import { DAY, startOfDay } from '../utils/analytics';

export const DISTRACTION_CATEGORIES: DistractionCategory[] = [
  'Social Media',
  'Notifications',
  'Browsing',
  'Environment',
  'Fatigue',
  'Multitasking',
  'Other',
];

export interface DistractionSummary {
  totalLogged: number;
  weeklyCount: number;
  monthlyCount: number;
  recoverySuccessRatePct: number;
  interruptionFrequencyPerSession: number;
  topCategories: { category: DistractionCategory; count: number; pct: number }[];
  timeOfDayCounts: { period: 'Morning' | 'Afternoon' | 'Evening' | 'Night'; count: number }[];
  blockerCheckIns: number;
  blockerHeeded: number;
  blockerSavedMs: number;
  suggestions: string[];
}

export function computeDistractionSummary(
  events: RecoveryEvent[],
  history: SessionRecord[],
  now: number = Date.now(),
): DistractionSummary {
  const weekAgo = startOfDay(now) - 6 * DAY;
  const monthAgo = startOfDay(now) - 29 * DAY;

  const weeklyEvents = events.filter((e) => e.timestamp >= weekAgo);
  const monthlyEvents = events.filter((e) => e.timestamp >= monthAgo);

  const resumedCount = events.filter((e) => e.resumedSuccessfully).length;
  const recoverySuccessRatePct =
    events.length > 0 ? Math.round((resumedCount / events.length) * 100) : 0;

  const catCounts = new Map<DistractionCategory, number>();
  const tod = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };

  for (const e of events) {
    const cat: DistractionCategory = e.category || 'Other';
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);

    const h = new Date(e.timestamp).getHours();
    if (h >= 5 && h < 12) tod.Morning += 1;
    else if (h >= 12 && h < 17) tod.Afternoon += 1;
    else if (h >= 17 && h < 22) tod.Evening += 1;
    else tod.Night += 1;
  }

  const topCategories = Array.from(catCounts.entries())
    .map(([category, count]) => ({
      category,
      count,
      pct: events.length > 0 ? Math.round((count / events.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const timeOfDayCounts = (['Morning', 'Afternoon', 'Evening', 'Night'] as const).map(
    (period) => ({ period, count: tod[period] }),
  );

  const blockerCheckIns = history.reduce((sum, r) => sum + (r.nudgesShown || 0), 0);
  const blockerHeeded = history.reduce((sum, r) => sum + (r.nudgesHeeded || 0), 0);
  const blockerSavedMs = history.reduce((sum, r) => sum + (r.savedMs || 0), 0);

  const interruptionFrequencyPerSession =
    history.length > 0 ? Math.round((events.length / history.length) * 100) / 100 : 0;

  const suggestions: string[] = [];
  if (events.length === 0) {
    suggestions.push(
      'Log distractions manually or via Focus Recovery Mode to spot patterns without any background browsing tracking.',
    );
  } else {
    const top = topCategories[0];
    if (top) {
      if (top.category === 'Social Media' || top.category === 'Browsing') {
        suggestions.push(
          `${top.category} accounts for ${top.pct}% of logged interruptions. Try Strict shielding or a Focus Ritual before starting.`,
        );
      } else if (top.category === 'Notifications') {
        suggestions.push(
          `Notifications caused ${top.pct}% of interruptions. Consider silencing non-essential alerts during 25–50m sprints.`,
        );
      } else if (top.category === 'Fatigue') {
        suggestions.push(
          `Fatigue appears in ${top.pct}% of logs. Shorter 25m blocks with 5m movement breaks can help sustain energy.`,
        );
      } else {
        suggestions.push(
          `Most frequent trigger: ${top.category} (${top.pct}%). A quick pre-session checklist can reduce friction.`,
        );
      }
    }

    const peakTod = [...timeOfDayCounts].sort((a, b) => b.count - a.count)[0];
    if (peakTod && peakTod.count > 0) {
      suggestions.push(
        `Most distractions occur in the ${peakTod.period}. Schedule lighter or shorter tasks during that window.`,
      );
    }
  }

  return {
    totalLogged: events.length,
    weeklyCount: weeklyEvents.length,
    monthlyCount: monthlyEvents.length,
    recoverySuccessRatePct,
    interruptionFrequencyPerSession,
    topCategories,
    timeOfDayCounts,
    blockerCheckIns,
    blockerHeeded,
    blockerSavedMs,
    suggestions,
  };
}

export function exportDistractionHistoryJSON(events: RecoveryEvent[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNote: 'Exported from FocusFlow local storage. Zero third-party telemetry.',
      count: events.length,
      events,
    },
    null,
    2,
  );
}
