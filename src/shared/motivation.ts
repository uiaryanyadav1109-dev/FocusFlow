import { startOfDay, summarize } from '../utils/analytics';
import { calculateLevel, calculateStreak, checkAchievements } from '../utils/gamification';
import { getLocalDateKey } from './quotes';
import { remainingMs } from '../utils/time';
import type { Session, SessionRecord, TaskItem } from '../types';

export interface MotivationContext {
  now?: number;
  session: Session | null;
  history: SessionRecord[];
  tasks: TaskItem[];
  dailyGoalMinutes: number;
}

export interface DailyEncouragement {
  headline: string;
  message: string;
  contextLine: string;
  goalPct: number;
  todayMinutes: number;
  goalMinutes: number;
  currentStreak: number;
}

export interface MilestoneEvent {
  key: string;
  title: string;
  message: string;
}

const WELCOME_MESSAGES = [
  'A fresh day. Make it count in your own way.',
  'Small steps create meaningful progress.',
  'Focus on what matters most today.',
];

const INACTIVITY_MESSAGES = [
  'Welcome back. Start where you are.',
  'No need to catch up on everything. Take the next step.',
  'Progress begins whenever you decide to continue.',
];

const TASK_COMPLETION_MESSAGES = [
  'One more step forward.',
  'Progress is built one task at a time.',
  'You turned intention into action.',
];

function getDaysSinceLastSession(history: SessionRecord[], now: number): number {
  if (history.length === 0) return 0;
  let latest = 0;
  for (const r of history) {
    const ts = r.endedAt || r.startedAt || 0;
    if (ts > latest) latest = ts;
  }
  if (!latest) return 0;
  const diffDays = Math.floor((startOfDay(now) - startOfDay(latest)) / 86_400_000);
  return Math.max(0, diffDays);
}

export function getDailyEncouragement(ctx: MotivationContext): DailyEncouragement {
  const now = ctx.now ?? Date.now();
  const goalMinutes = Math.max(1, ctx.dailyGoalMinutes || 120);
  const todayStart = startOfDay(now);
  const todaySummary = summarize(ctx.history, todayStart);
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const goalPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  const streak = calculateStreak(ctx.history, now);
  const daysSinceLast = getDaysSinceLastSession(ctx.history, now);

  const tasksCompletedToday = ctx.tasks.filter(
    (t) => t.completed && (!t.completedAt || t.completedAt >= todayStart),
  ).length;
  const pendingTasks = ctx.tasks.filter((t) => !t.completed).length;

  const dayIndex = new Date(now).getDate();

  let headline = WELCOME_MESSAGES[dayIndex % WELCOME_MESSAGES.length];
  let message = 'Consistency matters more than perfection. Progress matters more than pressure.';

  if (todayMinutes >= goalMinutes) {
    headline = "You reached today's goal. Well done.";
    message = 'You protected your attention and followed through on what mattered today.';
  } else if (ctx.session?.status === 'active') {
    headline = 'One focused session at a time.';
    message = `Stay with "${ctx.session.goal}"—your only job right now is this block.`;
  } else if (goalPct >= 75) {
    headline = "You're close. Keep your momentum.";
    message = `${Math.max(1, goalMinutes - todayMinutes)}m remaining to reach today's focus goal.`;
  } else if (todayMinutes > 0) {
    headline = "You're making progress toward today's goal.";
    message = 'Another focused session builds steady momentum without rushing.';
  } else if (ctx.history.length > 0 && daysSinceLast >= 3) {
    headline = INACTIVITY_MESSAGES[dayIndex % INACTIVITY_MESSAGES.length];
    message = 'Every return is a clean slate. Pick one small objective and begin gently.';
  } else if (pendingTasks > 0) {
    message = `You have ${pendingTasks} pending task${pendingTasks === 1 ? '' : 's'} ready when you are.`;
  }

  const parts: string[] = [`${todayMinutes} / ${goalMinutes}m today`];
  if (todaySummary.completed > 0) {
    parts.push(`${todaySummary.completed} session${todaySummary.completed === 1 ? '' : 's'} completed`);
  }
  if (tasksCompletedToday > 0) {
    parts.push(`${tasksCompletedToday} task${tasksCompletedToday === 1 ? '' : 's'} done`);
  }
  if (streak.currentStreak > 0) {
    parts.push(`${streak.currentStreak}d streak`);
  }

  return {
    headline,
    message,
    contextLine: parts.join(' · '),
    goalPct,
    todayMinutes,
    goalMinutes,
    currentStreak: streak.currentStreak,
  };
}

export function getSessionEncouragement(session: Session, now: number): string {
  if (session.status === 'reflect') {
    return "You showed up. That's progress.";
  }
  if (session.status === 'break') {
    return 'Rest is part of the work. Let your mind reset.';
  }
  if (session.status === 'paused') {
    return "Take a breath. Resume whenever you're ready.";
  }

  const rem = remainingMs(session, now);
  const progress = session.plannedMs > 0 ? 1 - rem / session.plannedMs : 0;

  if (progress < 0.15) {
    return 'One focused session at a time.';
  }
  if (progress < 0.5) {
    return 'Give this task your full attention.';
  }
  if (progress < 0.85) {
    return "Steady progress. Stay with what's in front of you.";
  }
  return 'Nearly there. Finish calmly.';
}

export function getTaskCompletionMessage(completedCount: number): string {
  return TASK_COMPLETION_MESSAGES[completedCount % TASK_COMPLETION_MESSAGES.length];
}

export function evaluateMilestones(ctx: MotivationContext): MilestoneEvent[] {
  const now = ctx.now ?? Date.now();
  const dateKey = getLocalDateKey(new Date(now));
  const goalMinutes = Math.max(1, ctx.dailyGoalMinutes || 120);
  const todaySummary = summarize(ctx.history, startOfDay(now));
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const totalCompleted = ctx.history.filter((r) => r.completed).length;
  const totalTasksCompleted = ctx.tasks.filter((t) => t.completed).length;
  const streak = calculateStreak(ctx.history, now);
  const level = calculateLevel(ctx.history);
  const badges = checkAchievements(ctx.history);

  const events: MilestoneEvent[] = [];

  if (todayMinutes >= goalMinutes) {
    events.push({
      key: `daily-goal-${dateKey}`,
      title: 'Daily Goal Reached',
      message: "You reached today's goal. Well done.",
    });
  }

  if (totalCompleted >= 1) {
    events.push({
      key: 'first-session',
      title: 'First Session Completed',
      message: "You showed up. That's progress.",
    });
  }

  if (totalCompleted >= 5) {
    events.push({
      key: 'five-sessions',
      title: '5 Sessions Completed',
      message: 'Your consistency is getting stronger.',
    });
  }

  if (totalTasksCompleted >= 1) {
    events.push({
      key: 'first-task',
      title: 'First Task Completed',
      message: 'You turned intention into action.',
    });
  }

  if (streak.currentStreak >= 3 && streak.currentStreak >= streak.longestStreak) {
    events.push({
      key: `streak-best-${streak.currentStreak}`,
      title: 'New Personal Best Streak',
      message: `${streak.currentStreak} consecutive days of meaningful focus.`,
    });
  }

  if (level.level >= 2) {
    events.push({
      key: `rank-level-${level.level}`,
      title: `Rank ${level.level}: ${level.title}`,
      message: 'Steady effort compounds over time.',
    });
  }

  for (const badge of badges) {
    if (badge.unlocked) {
      events.push({
        key: `achievement-${badge.id}`,
        title: `Milestone: ${badge.title}`,
        message: badge.description,
      });
    }
  }

  return events;
}
