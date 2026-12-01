import type {
  AppNotification,
  AppNotificationCategory,
  HabitItem,
  NotificationPreferences,
  TaskItem,
} from '../types';
import { getLocalDateStr } from './planner';

export function isWithinQuietHours(
  prefs: NotificationPreferences,
  hour: number = new Date().getHours(),
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const start = prefs.quietHoursStart;
  const end = prefs.quietHoursEnd;
  if (start === end) return false;
  if (start < end) {
    return hour >= start && hour < end;
  }
  // Wraps midnight (e.g., 22 -> 7)
  return hour >= start || hour < end;
}

export function createNotificationIfUnique(
  existing: AppNotification[],
  draft: Omit<AppNotification, 'id' | 'createdAt' | 'read'>,
): AppNotification[] {
  if (draft.dedupeKey && existing.some((n) => n.dedupeKey === draft.dedupeKey)) {
    return existing;
  }
  const next: AppNotification = {
    ...draft,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
    read: false,
  };
  return [next, ...existing].slice(0, 200);
}

/**
 * Requests desktop notification permission ONLY when triggered by explicit user action.
 */
export async function requestDesktopNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function dispatchDesktopNotificationIfPermitted(
  title: string,
  body: string,
  prefs: NotificationPreferences,
): boolean {
  if (!prefs.enabled || isWithinQuietHours(prefs)) return false;
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, { body, icon: '/icons/icon128.png' });
    return true;
  } catch {
    return false;
  }
}

export function generateDueReminders(
  existing: AppNotification[],
  tasks: TaskItem[],
  habits: HabitItem[],
  prefs: NotificationPreferences,
  now: number = Date.now(),
  isFocusActive: boolean = false,
): AppNotification[] {
  if (!prefs.enabled || isFocusActive || isWithinQuietHours(prefs, new Date(now).getHours())) {
    return existing;
  }

  const todayKey = getLocalDateStr(new Date(now));
  let updated = existing;

  // Upcoming task deadlines due today
  const dueToday = tasks.filter((t) => !t.completed && t.dueDate === todayKey);
  if (dueToday.length > 0) {
    updated = createNotificationIfUnique(updated, {
      category: 'deadline',
      title: `${dueToday.length} task${dueToday.length === 1 ? '' : 's'} due today`,
      body: dueToday[0].title,
      dedupeKey: `deadline-${todayKey}`,
      targetRoute: 'planning',
    });
  }

  // Active habit reminders
  const currentHHMM = new Date(now).toTimeString().slice(0, 5);
  for (const h of habits) {
    if (h.paused || h.archived || !h.reminderTime) continue;
    if (currentHHMM >= h.reminderTime) {
      updated = createNotificationIfUnique(updated, {
        category: 'habit',
        title: `Habit Reminder: ${h.title}`,
        body: 'Check in when you complete this habit today.',
        dedupeKey: `habit-${h.id}-${todayKey}`,
        targetRoute: 'habits',
      });
    }
  }

  return updated;
}

export const NOTIFICATION_CATEGORY_LABELS: Record<AppNotificationCategory, string> = {
  session: 'Focus Sessions',
  break: 'Breaks',
  deadline: 'Task Deadlines',
  planning: 'Daily Planning',
  habit: 'Habit Reminders',
  weekly: 'Weekly Review',
  milestone: 'Goal Milestones',
  achievement: 'Achievements',
  schedule: 'Scheduled Blocks',
};
