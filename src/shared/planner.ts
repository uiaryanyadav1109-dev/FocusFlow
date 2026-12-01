import type { TaskItem, TaskPriority } from '../types';

export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateStr(dt);
}

export interface CategorizedPlannerTasks {
  overdue: TaskItem[];
  today: TaskItem[];
  upcoming: TaskItem[];
  unplanned: TaskItem[];
  completedToday: TaskItem[];
}

export function categorizePlannerTasks(
  tasks: TaskItem[],
  todayStr: string = getLocalDateStr(),
): CategorizedPlannerTasks {
  const overdue: TaskItem[] = [];
  const today: TaskItem[] = [];
  const upcoming: TaskItem[] = [];
  const unplanned: TaskItem[] = [];
  const completedToday: TaskItem[] = [];

  for (const task of tasks) {
    if (task.completed) {
      const completedDate = task.completedAt ? getLocalDateStr(new Date(task.completedAt)) : undefined;
      if (completedDate === todayStr || task.dueDate === todayStr) {
        completedToday.push(task);
      }
      continue;
    }

    if (!task.dueDate) {
      unplanned.push(task);
    } else if (task.dueDate < todayStr) {
      overdue.push(task);
    } else if (task.dueDate === todayStr) {
      today.push(task);
    } else {
      upcoming.push(task);
    }
  }

  const sortByOrderThenScore = (a: TaskItem, b: TaskItem) => {
    if (a.isTodaysFocus && !b.isTodaysFocus) return -1;
    if (!a.isTodaysFocus && b.isTodaysFocus) return 1;
    if (typeof a.plannerOrder === 'number' && typeof b.plannerOrder === 'number') {
      return a.plannerOrder - b.plannerOrder;
    }
    return scoreTaskUrgency(b, todayStr) - scoreTaskUrgency(a, todayStr);
  };

  overdue.sort(sortByOrderThenScore);
  today.sort(sortByOrderThenScore);
  upcoming.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  unplanned.sort(sortByOrderThenScore);

  return { overdue, today, upcoming, unplanned, completedToday };
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  high: 30,
  medium: 18,
  low: 8,
};

/**
 * Transparent rule-based urgency & importance score.
 * Considers: Today's Focus pin, overdue status, due today, priority, and duration fit.
 */
export function scoreTaskUrgency(task: TaskItem, todayStr: string = getLocalDateStr()): number {
  let score = 0;
  if (task.isTodaysFocus) score += 50;
  if (task.dueDate) {
    if (task.dueDate < todayStr) score += 40;
    else if (task.dueDate === todayStr) score += 25;
  }
  score += PRIORITY_WEIGHT[task.priority || 'medium'];
  const est = task.estimatedMinutes || 25;
  if (est <= 30) score += 4;
  return score;
}

export interface TimelineBlock {
  id: string;
  type: 'task' | 'break';
  title: string;
  minutes: number;
  task?: TaskItem;
  fitsInBudget: boolean;
}

export interface DailyPlanSummary {
  timeline: TimelineBlock[];
  totalTaskMinutes: number;
  totalBreakMinutes: number;
  totalScheduledMinutes: number;
  availableMinutes: number;
  overCapacityMinutes: number;
  realisticTaskCount: number;
}

/**
 * Builds a realistic daily completion plan with suggested breaks between longer tasks.
 */
export function buildDailyPlan(
  scheduledTasks: TaskItem[],
  availableMinutes: number,
  todayStr: string = getLocalDateStr(),
): DailyPlanSummary {
  const ordered = [...scheduledTasks]
    .filter((t) => !t.completed)
    .sort((a, b) => {
      if (a.isTodaysFocus && !b.isTodaysFocus) return -1;
      if (!a.isTodaysFocus && b.isTodaysFocus) return 1;
      if (typeof a.plannerOrder === 'number' && typeof b.plannerOrder === 'number') {
        return a.plannerOrder - b.plannerOrder;
      }
      return scoreTaskUrgency(b, todayStr) - scoreTaskUrgency(a, todayStr);
    });

  const timeline: TimelineBlock[] = [];
  let runningMinutes = 0;
  let totalTaskMinutes = 0;
  let totalBreakMinutes = 0;
  let realisticTaskCount = 0;

  ordered.forEach((task, idx) => {
    const mins = Math.max(5, task.estimatedMinutes || 25);
    const fits = runningMinutes + mins <= availableMinutes;
    if (fits) realisticTaskCount += 1;
    runningMinutes += mins;
    totalTaskMinutes += mins;

    timeline.push({
      id: `block-${task.id}`,
      type: 'task',
      title: task.title,
      minutes: mins,
      task,
      fitsInBudget: fits,
    });

    // Suggest a break after tasks >= 45m or between consecutive focus blocks
    const hasNext = idx < ordered.length - 1;
    if (hasNext && mins >= 25) {
      const breakMins = mins >= 45 ? 10 : 5;
      const breakFits = runningMinutes + breakMins <= availableMinutes;
      runningMinutes += breakMins;
      totalBreakMinutes += breakMins;
      timeline.push({
        id: `break-after-${task.id}`,
        type: 'break',
        title: mins >= 45 ? 'Recovery Break (stretch & hydrate)' : 'Short Reset Break',
        minutes: breakMins,
        fitsInBudget: breakFits,
      });
    }
  });

  const totalScheduledMinutes = totalTaskMinutes + totalBreakMinutes;
  const overCapacityMinutes = Math.max(0, totalTaskMinutes - availableMinutes);

  return {
    timeline,
    totalTaskMinutes,
    totalBreakMinutes,
    totalScheduledMinutes,
    availableMinutes,
    overCapacityMinutes,
    realisticTaskCount,
  };
}
