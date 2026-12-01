import type { RecurrenceRule, RecurringSchedule, TaskItem, TaskTemplate } from '../types';
import { addDaysToDateStr, getLocalDateStr } from './planner';

export const PREDEFINED_TEMPLATES: TaskTemplate[] = [
  {
    id: 'tpl-study',
    name: 'Study Session',
    description: 'Structured review, active recall, and summary notes.',
    priority: 'high',
    estimatedMinutes: 50,
    suggestedFocusMinutes: 50,
    tag: 'Study',
    subtasks: ['Review key concepts', 'Practice active recall problems', 'Write 3-line summary'],
    isBuiltIn: true,
  },
  {
    id: 'tpl-coding',
    name: 'Coding',
    description: 'Focused implementation with tests and clean commit.',
    priority: 'high',
    estimatedMinutes: 60,
    suggestedFocusMinutes: 50,
    tag: 'Deep Work',
    subtasks: ['Define target behavior', 'Implement & refactor', 'Run tests and verify edge cases'],
    isBuiltIn: true,
  },
  {
    id: 'tpl-exam',
    name: 'Exam Preparation',
    description: 'Timed practice set and error log review.',
    priority: 'high',
    estimatedMinutes: 90,
    suggestedFocusMinutes: 50,
    tag: 'Study',
    subtasks: ['Complete timed practice questions', 'Review incorrect answers', 'Flag weak topics'],
    isBuiltIn: true,
  },
  {
    id: 'tpl-reading',
    name: 'Reading',
    description: 'Deep reading without skimming or tab switching.',
    priority: 'medium',
    estimatedMinutes: 30,
    suggestedFocusMinutes: 25,
    tag: 'Research',
    subtasks: ['Read assigned chapter/paper', 'Highlight 2–3 core takeaways'],
    isBuiltIn: true,
  },
  {
    id: 'tpl-project',
    name: 'Project Work',
    description: 'Move a core project milestone forward.',
    priority: 'high',
    estimatedMinutes: 60,
    suggestedFocusMinutes: 50,
    tag: 'Deep Work',
    subtasks: ['Clarify next deliverable', 'Execute primary milestone', 'Log next step'],
    isBuiltIn: true,
  },
  {
    id: 'tpl-deep-work',
    name: 'Deep Work',
    description: 'Single-task cognitive sprint with zero interruptions.',
    priority: 'high',
    estimatedMinutes: 50,
    suggestedFocusMinutes: 50,
    tag: 'Deep Work',
    subtasks: ['Close unrelated tabs', 'Complete core objective'],
    isBuiltIn: true,
  },
];

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Checks whether a given YYYY-MM-DD date matches a recurrence rule.
 */
export function doesDateMatchRule(rule: RecurrenceRule, dateStr: string): boolean {
  if (rule.paused) return false;
  if (dateStr < rule.startDate) return false;
  if (rule.endDate && dateStr > rule.endDate) return false;

  const target = parseLocalDate(dateStr);
  const start = parseLocalDate(rule.startDate);
  const diffDays = Math.round((target.getTime() - start.getTime()) / 86_400_000);
  if (diffDays < 0) return false;

  const interval = Math.max(1, rule.interval || 1);
  const dayOfWeek = target.getDay();

  switch (rule.frequency) {
    case 'daily':
      return diffDays % interval === 0;
    case 'weekdays':
      return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'weekly': {
      const allowedDays =
        rule.daysOfWeek && rule.daysOfWeek.length > 0 ? rule.daysOfWeek : [start.getDay()];
      if (!allowedDays.includes(dayOfWeek)) return false;
      const weeksDiff = Math.floor(diffDays / 7);
      return weeksDiff % interval === 0;
    }
    case 'monthly': {
      const monthsDiff =
        (target.getFullYear() - start.getFullYear()) * 12 +
        (target.getMonth() - start.getMonth());
      if (monthsDiff < 0 || monthsDiff % interval !== 0) return false;
      const daysInTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      const expectedDay = Math.min(start.getDate(), daysInTargetMonth);
      return target.getDate() === expectedDay;
    }
    case 'custom': {
      if (rule.daysOfWeek && rule.daysOfWeek.length > 0 && !rule.daysOfWeek.includes(dayOfWeek)) {
        return false;
      }
      return diffDays % interval === 0;
    }
    default:
      return false;
  }
}

/**
 * Calculates the next occurrence strictly after `afterDateStr` (up to 366 days ahead).
 */
export function calculateNextOccurrence(
  rule: RecurrenceRule,
  afterDateStr: string = getLocalDateStr(),
): string | null {
  if (rule.paused) return null;
  let cursor = afterDateStr < rule.startDate ? rule.startDate : addDaysToDateStr(afterDateStr, 1);

  for (let i = 0; i < 366; i += 1) {
    if (rule.endDate && cursor > rule.endDate) return null;
    if (doesDateMatchRule(rule, cursor)) return cursor;
    cursor = addDaysToDateStr(cursor, 1);
  }
  return null;
}

/**
 * Generates any due recurring task instances for `todayStr` without duplicating
 * existing tasks that already share `recurrenceSeriesId` + `occurrenceDate`.
 */
export function generateDueOccurrences(
  schedules: RecurringSchedule[],
  existingTasks: TaskItem[],
  todayStr: string = getLocalDateStr(),
): { newTasks: TaskItem[]; updatedSchedules: RecurringSchedule[] } {
  const newTasks: TaskItem[] = [];
  const updatedSchedules = schedules.map((schedule) => {
    if (schedule.rule.paused) return schedule;
    if (!doesDateMatchRule(schedule.rule, todayStr)) return schedule;

    const alreadyExists = existingTasks.some(
      (t) => t.recurrenceSeriesId === schedule.id && t.occurrenceDate === todayStr,
    );
    if (alreadyExists) {
      return { ...schedule, lastGeneratedDate: todayStr };
    }

    const instance: TaskItem = {
      id: `task-rec-${schedule.id}-${todayStr}`,
      title: schedule.title,
      description: schedule.description,
      completed: false,
      status: 'todo',
      priority: schedule.priority,
      dueDate: todayStr,
      estimatedMinutes: schedule.estimatedMinutes,
      actualMinutes: 0,
      subtasks: (schedule.subtasks || []).map((s, idx) => ({
        id: `sub-${schedule.id}-${todayStr}-${idx}`,
        title: s.title,
        completed: false,
      })),
      tag: schedule.tag,
      createdAt: Date.now(),
      recurrenceSeriesId: schedule.id,
      occurrenceDate: todayStr,
    };

    newTasks.push(instance);
    return { ...schedule, lastGeneratedDate: todayStr };
  });

  return { newTasks, updatedSchedules };
}

export function createTaskFromTemplate(
  template: TaskTemplate,
  dueDate: string = getLocalDateStr(),
): TaskItem {
  const now = Date.now();
  return {
    id: `task-${now}`,
    title: template.name,
    description: template.description,
    completed: false,
    status: 'todo',
    priority: template.priority,
    dueDate,
    estimatedMinutes: template.estimatedMinutes,
    actualMinutes: 0,
    subtasks: template.subtasks.map((title, idx) => ({
      id: `sub-${now}-${idx}`,
      title,
      completed: false,
    })),
    tag: template.tag,
    createdAt: now,
  };
}
