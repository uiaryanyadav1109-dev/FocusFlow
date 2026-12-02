import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { SupabaseUser } from '../services/supabase';
import type { GreetingPreferences } from '../types';
import { cx } from './ui';

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getDynamicGreeting(hour: number, daysSinceLastSession = 0): string {
  if (daysSinceLastSession >= 3) return 'Welcome back';
  const period = getDayPeriod(hour);
  if (period === 'morning') return 'Good morning';
  if (period === 'afternoon') return 'Good afternoon';
  if (period === 'evening') return 'Good evening';
  return 'Good night';
}

export function resolveSafeDisplayName(
  user: SupabaseUser | null | undefined,
  prefs?: GreetingPreferences,
): string {
  const candidates = [
    prefs?.preferredDisplayName,
    user?.user_metadata?.display_name,
    user?.user_metadata?.full_name,
  ];

  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (
      lower === 'undefined' ||
      lower === 'null' ||
      trimmed.includes('@') ||
      lower.startsWith('usr_') ||
      lower.startsWith('google_')
    ) {
      continue;
    }
    return trimmed;
  }
  return '';
}

const SECONDARY_MESSAGES: Record<
  DayPeriod,
  { motivational: string[]; concise: string[] }
> = {
  morning: {
    motivational: [
      'Ready to make today productive?',
      'A fresh day, a fresh opportunity.',
      "Let's start the day with focus.",
    ],
    concise: [
      'Morning focus window open.',
      'Plan one priority and begin.',
      'Ready for your first sprint.',
    ],
  },
  afternoon: {
    motivational: [
      "You're making progress. Keep going!",
      'Take a moment, refocus, and continue.',
      'Your next productive session starts here.',
    ],
    concise: [
      'Afternoon momentum check-in.',
      'Stay steady on your top task.',
      'One focused block at a time.',
    ],
  },
  evening: {
    motivational: [
      "Let's finish the day strong.",
      'Every focused minute counts.',
      "Take a look at what you've accomplished today.",
    ],
    concise: [
      'Evening wrap-up in progress.',
      'Close out remaining priorities.',
      'Review today’s focus log.',
    ],
  },
  night: {
    motivational: [
      'Wrapping up for today?',
      'Review your progress and prepare for tomorrow.',
      'Remember to give yourself some rest.',
    ],
    concise: [
      'Quiet night mode active.',
      'Wind down and note tomorrow’s goal.',
      'Rest well for tomorrow.',
    ],
  },
};

export function selectSecondaryMessage(
  period: DayPeriod,
  tone: 'concise' | 'motivational' = 'motivational',
  dayOfMonth = 1,
): string {
  const pool = SECONDARY_MESSAGES[period][tone];
  const idx = Math.abs(dayOfMonth) % pool.length;
  return pool[idx];
}

export interface GreetingActivityContext {
  todaySessions: number;
  totalLifetimeSessions: number;
  pendingTasksCount: number;
  completedTasksCount: number;
  totalTasksCount: number;
  streakDays: number;
  dailyGoalReached: boolean;
  daysSinceLastSession: number;
  activeSessionGoal?: string | null;
}

export function selectActivityMessage(ctx: GreetingActivityContext): string {
  if (ctx.activeSessionGoal) {
    return `Active focus block in progress: "${ctx.activeSessionGoal}".`;
  }
  if (ctx.daysSinceLastSession >= 3) {
    return 'Welcome back! Ready to get back into your rhythm?';
  }
  if (ctx.totalLifetimeSessions === 1 && ctx.todaySessions === 1) {
    return 'Your first focus session is complete. A great start!';
  }
  if (ctx.streakDays >= 7 && (ctx.streakDays === 7 || ctx.streakDays % 7 === 0)) {
    return `Congratulations! You've reached a ${ctx.streakDays}-day streak.`;
  }
  if (ctx.dailyGoalReached && ctx.todaySessions > 0) {
    return 'Daily focus goal reached. Excellent consistency today!';
  }
  if (ctx.todaySessions > 0) {
    return `Great work! You've completed ${ctx.todaySessions} focus session${ctx.todaySessions === 1 ? '' : 's'} today.`;
  }
  if (ctx.streakDays >= 2) {
    return `You're on a ${ctx.streakDays}-day focus streak. Keep it going!`;
  }
  if (ctx.totalTasksCount > 0 && ctx.pendingTasksCount === 0 && ctx.completedTasksCount > 0) {
    return 'Everything is done. Excellent work today!';
  }
  if (ctx.pendingTasksCount > 0) {
    return `You still have ${ctx.pendingTasksCount} task${ctx.pendingTasksCount === 1 ? '' : 's'} waiting. Let's tackle them.`;
  }
  if (ctx.totalLifetimeSessions === 0 && ctx.totalTasksCount === 0) {
    return "Welcome to FocusFlow! Let's build your productivity routine.";
  }
  return 'Your next focused session is just one click away.';
}

export function formatLocalClock(date: Date, use24Hour = false): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24Hour,
  });
}

export function formatLocalDate(
  date: Date,
  dateFormat: 'long' | 'short' | 'iso' = 'long',
): string {
  if (dateFormat === 'iso') {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (dateFormat === 'short') {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardLiveGreeting({
  displayName,
  summaryText,
  use24Hour = false,
  dateFormat = 'long',
  greetingPreferences,
  activityContext,
}: {
  displayName?: string;
  summaryText: string;
  use24Hour?: boolean;
  dateFormat?: 'long' | 'short' | 'iso';
  greetingPreferences?: GreetingPreferences;
  activityContext?: GreetingActivityContext;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const personalized = greetingPreferences?.personalizedEnabled !== false;
  const showActivity = greetingPreferences?.activityMessagesEnabled !== false;
  const animate = greetingPreferences?.animationsEnabled !== false;
  const tone = greetingPreferences?.tone ?? 'motivational';

  const dateText = now ? formatLocalDate(now, dateFormat) : '';
  const timeText = now ? formatLocalClock(now, use24Hour) : '';
  const daysAway = activityContext?.daysSinceLastSession ?? 0;
  const baseGreeting = now ? getDynamicGreeting(now.getHours(), daysAway) : 'Welcome back';
  const period = now ? getDayPeriod(now.getHours()) : 'morning';
  const secondaryText = now ? selectSecondaryMessage(period, tone, now.getDate()) : '';
  const activityMessage =
    showActivity && activityContext ? selectActivityMessage(activityContext) : summaryText;

  const safeName = personalized && displayName ? displayName.trim() : '';

  return (
    <div className={cx(animate && 'animate-hero-1 motion-reduce:animate-none')}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--primary)]">
        <Sparkles size={13} aria-hidden="true" />
        <span>{dateText || '\u00A0'}</span>
        {now && (
          <>
            <span aria-hidden="true" className="text-[var(--primary)]/60">
              &middot;
            </span>
            <time
              dateTime={now.toISOString()}
              aria-label={`Current local time ${timeText}`}
              className="font-mono tabular-nums text-[var(--primary)]"
            >
              {timeText}
            </time>
          </>
        )}
      </div>

      <h1 className="font-serif text-3xl sm:text-4xl text-[var(--foreground)] tracking-tight mt-1.5">
        {baseGreeting}
        {safeName ? (
          <>
            ,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent font-semibold">
              {safeName}
            </span>
            !
          </>
        ) : (
          '!'
        )}
      </h1>

      <p className="text-xs sm:text-sm text-[var(--foreground-secondary)] mt-1.5 leading-relaxed">
        {secondaryText ? `${secondaryText} ` : ''}
        <span className="text-[var(--foreground)]/90">{activityMessage}</span>
      </p>

      {activityContext && (activityContext.todaySessions > 0 || activityContext.pendingTasksCount > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[var(--muted-foreground)]">
          <span>
            {activityContext.todaySessions} focus session{activityContext.todaySessions === 1 ? '' : 's'} completed
          </span>
          <span aria-hidden="true">&middot;</span>
          <span>
            {activityContext.pendingTasksCount} task{activityContext.pendingTasksCount === 1 ? '' : 's'} remaining
          </span>
        </div>
      )}
    </div>
  );
}
