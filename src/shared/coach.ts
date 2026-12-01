import type {
  RecoveryEvent,
  RitualCompletion,
  SessionRecord,
  Settings,
  TaskItem,
} from '../types';
import { DAY, MIN, startOfDay } from '../utils/analytics';
import { PRESET_RITUALS } from './rituals';

export interface CoachRecommendation {
  id: string;
  title: string;
  message: string;
  reasoning: string;
  category: 'scheduling' | 'breaks' | 'workload' | 'rituals' | 'goals';
}

export interface CoachContext {
  history: SessionRecord[];
  tasks: TaskItem[];
  settings: Settings;
  recoveryEvents: RecoveryEvent[];
  ritualHistory: RitualCompletion[];
  now?: number;
}

export function generateRuleBasedCoachRecommendations(ctx: CoachContext): CoachRecommendation[] {
  const now = ctx.now ?? Date.now();
  const recs: CoachRecommendation[] = [];
  const totalSessions = ctx.history.length;
  const completedSessions = ctx.history.filter((r) => r.completed).length;
  const avgMinutes =
    totalSessions > 0
      ? Math.round(ctx.history.reduce((s, r) => s + r.focusedMs, 0) / totalSessions / MIN)
      : 0;

  // 1. Realistic focus duration & break timing
  if (totalSessions >= 3) {
    const completionRate = Math.round((completedSessions / totalSessions) * 100);
    if (completionRate < 70 && avgMinutes > 25) {
      recs.push({
        id: 'coach-shorter-blocks',
        title: 'Adjust Block Length to Match Real Rhythm',
        message: 'Try 25-minute focus blocks with 5-minute breaks instead of longer sessions.',
        reasoning: `Based on ${totalSessions} logged sessions: average focus duration is ${avgMinutes}m with a ${completionRate}% completion rate.`,
        category: 'breaks',
      });
    } else {
      recs.push({
        id: 'coach-break-cadence',
        title: 'Protect Energy with Structured Breaks',
        message: `Pair your ${Math.max(25, avgMinutes)}m blocks with a 5–10 minute reset away from screens.`,
        reasoning: `Your average completed session is ${avgMinutes}m across ${totalSessions} sessions (${completionRate}% completion).`,
        category: 'breaks',
      });
    }
  } else {
    recs.push({
      id: 'coach-start-small',
      title: 'Build Momentum with Achievable Blocks',
      message: 'Start with one 15m or 25m sprint today rather than planning a full-day schedule.',
      reasoning: `You currently have ${totalSessions} logged session${totalSessions === 1 ? '' : 's'}. Small wins establish baseline data.`,
      category: 'goals',
    });
  }

  // 2. Overplanning & repeatedly unfinished tasks
  const overdueTasks = ctx.tasks.filter(
    (t) => !t.completed && t.dueDate && new Date(t.dueDate).getTime() < startOfDay(now),
  );
  if (overdueTasks.length >= 2) {
    recs.push({
      id: 'coach-smaller-tasks',
      title: 'Break Down Repeatedly Unfinished Tasks',
      message: `Split "${overdueTasks[0].title}" into 2–3 smaller 15–25 minute steps.`,
      reasoning: `You have ${overdueTasks.length} overdue tasks. Large or vague tasks are harder to start.`,
      category: 'workload',
    });
  }

  // 3. Peak scheduling window
  if (totalSessions >= 4) {
    const periods = { Morning: 0, Afternoon: 0, Evening: 0 };
    for (const r of ctx.history) {
      const h = new Date(r.startedAt).getHours();
      if (h < 12) periods.Morning += r.focusedMs;
      else if (h < 17) periods.Afternoon += r.focusedMs;
      else periods.Evening += r.focusedMs;
    }
    const best = Object.entries(periods).sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] > 0) {
      recs.push({
        id: 'coach-peak-window',
        title: `Schedule Priority Work in the ${best[0]}`,
        message: `Reserve your ${best[0].toLowerCase()} hours for your top 1–2 high-priority tasks.`,
        reasoning: `Most of your verified focus time (${Math.round(best[1] / MIN)}m) was logged in the ${best[0].toLowerCase()}.`,
        category: 'scheduling',
      });
    }
  }

  // 4. Ritual suggestion based on top tag
  const tagCounts = new Map<string, number>();
  for (const r of ctx.history) {
    tagCounts.set(r.tag, (tagCounts.get(r.tag) || 0) + 1);
  }
  const topTag = Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
  const matchedRitual =
    PRESET_RITUALS.find((rit) => rit.tag === topTag) || PRESET_RITUALS[2];
  recs.push({
    id: 'coach-ritual-fit',
    title: `Try the "${matchedRitual.name}" Ritual`,
    message: `Use a ${matchedRitual.focusMinutes}m routine with pre-set shielding and intention to reduce startup friction.`,
    reasoning: topTag
      ? `Your most frequent session category is ${topTag}, and you've completed ${ctx.ritualHistory.length} rituals so far.`
      : 'Routines shorten the transition into focused work.',
    category: 'rituals',
  });

  // 5. Achievable goal check
  const last7DaysStart = startOfDay(now) - 6 * DAY;
  const weekFocusedMin = Math.round(
    ctx.history
      .filter((r) => r.startedAt >= last7DaysStart)
      .reduce((s, r) => s + r.focusedMs, 0) / MIN,
  );
  const dailyAvgMin = Math.round(weekFocusedMin / 7);
  if (ctx.settings.dailyGoalMinutes > dailyAvgMin + 60 && totalSessions >= 5) {
    const suggestedGoal = Math.max(30, Math.round((dailyAvgMin + 20) / 15) * 15);
    recs.push({
      id: 'coach-achievable-goal',
      title: 'Calibrate Your Daily Focus Target',
      message: `Consider setting your daily target near ${suggestedGoal}m for a steady, sustainable streak.`,
      reasoning: `Your 7-day average is ${dailyAvgMin}m/day compared to your current target of ${ctx.settings.dailyGoalMinutes}m/day.`,
      category: 'goals',
    });
  }

  return recs;
}

export function answerCoachQuestionLocally(question: string, ctx: CoachContext): string {
  const q = question.toLowerCase();
  const recs = generateRuleBasedCoachRecommendations(ctx);
  const totalMin = Math.round(ctx.history.reduce((s, r) => s + r.focusedMs, 0) / MIN);
  const pending = ctx.tasks.filter((t) => !t.completed);
  const completed = ctx.tasks.filter((t) => t.completed);

  if (q.includes('break') || q.includes('tired') || q.includes('fatigue')) {
    const breakRec = recs.find((r) => r.category === 'breaks');
    return breakRec
      ? `${breakRec.message} (${breakRec.reasoning})`
      : 'Take a 5-minute break every 25–50 minutes to step away from the screen and hydrate.';
  }
  if (q.includes('task') || q.includes('unfinished') || q.includes('procrastinat')) {
    if (pending.length === 0) {
      return `You have 0 pending tasks and ${completed.length} completed tasks. Add one clear outcome when you are ready.`;
    }
    return `You have ${pending.length} pending tasks (${completed.length} completed). Start with "${pending[0].title}"—if it feels large, use Task Breakdown to split it into 15–25m steps.`;
  }
  if (q.includes('goal') || q.includes('target')) {
    const goalRec = recs.find((r) => r.category === 'goals');
    return goalRec
      ? `${goalRec.message} (${goalRec.reasoning})`
      : `Your current daily goal is ${ctx.settings.dailyGoalMinutes}m. Consistency matters more than high targets.`;
  }
  if (q.includes('distract') || q.includes('recover')) {
    const totalRecov = ctx.recoveryEvents.length;
    const resumed = ctx.recoveryEvents.filter((e) => e.resumedSuccessfully).length;
    return totalRecov === 0
      ? 'No distraction or recovery events logged yet. Use "I got distracted" during a session whenever you need a gentle reset.'
      : `You logged ${totalRecov} recovery events and successfully resumed ${resumed} times. Notice which category occurs most in Distraction Analytics.`;
  }

  return `Across ${ctx.history.length} verified sessions (${totalMin}m total) and ${completed.length} completed tasks: ${recs[0]?.message || 'Keep focusing on one meaningful block at a time.'} (${recs[0]?.reasoning || ''})`;
}

/**
 * Optional secure server-side AI endpoint integration (never stores API keys in client code).
 * Falls back cleanly to deterministic rule-based answers if unconfigured or unavailable.
 */
export async function askProductivityCoach(
  question: string,
  ctx: CoachContext,
): Promise<{ answer: string; source: 'server-ai' | 'rule-based' }> {
  const endpoint = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_AI_COACH_ENDPOINT;
  if (!endpoint) {
    return { answer: answerCoachQuestionLocally(question, ctx), source: 'rule-based' };
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        question,
        summary: {
          sessionsCount: ctx.history.length,
          pendingTasksCount: ctx.tasks.filter((t) => !t.completed).length,
          dailyGoalMinutes: ctx.settings.dailyGoalMinutes,
          recoveryCount: ctx.recoveryEvents.length,
        },
      }),
    });
    window.clearTimeout(timeout);
    if (!res.ok) throw new Error('Coach endpoint unavailable');
    const data = (await res.json()) as { answer?: string };
    if (data && typeof data.answer === 'string' && data.answer.trim()) {
      return { answer: data.answer.trim(), source: 'server-ai' };
    }
  } catch {
    /* Fall back gracefully to local rule-based coach */
  }

  return { answer: answerCoachQuestionLocally(question, ctx), source: 'rule-based' };
}
