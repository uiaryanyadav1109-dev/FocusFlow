import type {
  FocusRitual,
  HabitCheckIn,
  HabitItem,
  InboxItem,
  JournalEntry,
  RecoveryEvent,
  RecurringSchedule,
  SessionRecord,
  Settings,
  TaskItem,
  TaskTemplate,
  TimeBlock,
  WeeklyReview,
} from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';

export type BackupCategoryKey =
  | 'settings'
  | 'history'
  | 'tasks'
  | 'habits'
  | 'journal'
  | 'schedules'
  | 'timeBlocks'
  | 'reviews'
  | 'rituals'
  | 'inbox'
  | 'recovery';

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  app: 'FocusFlow';
  categories: BackupCategoryKey[];
  settings?: Settings;
  history?: SessionRecord[];
  tasks?: TaskItem[];
  habits?: HabitItem[];
  habitCheckIns?: HabitCheckIn[];
  journalEntries?: JournalEntry[];
  recurringSchedules?: RecurringSchedule[];
  customTemplates?: TaskTemplate[];
  timeBlocks?: TimeBlock[];
  weeklyReviews?: WeeklyReview[];
  customRituals?: FocusRitual[];
  inboxItems?: InboxItem[];
  recoveryEvents?: RecoveryEvent[];
}

export interface BackupPreview {
  valid: boolean;
  error?: string;
  version: number;
  exportedAt?: string;
  counts: {
    sessions: number;
    tasks: number;
    habits: number;
    journalEntries: number;
    timeBlocks: number;
    schedules: number;
  };
  duplicateSessions: number;
  duplicateTasks: number;
  payload?: FullBackupPayload;
}

/**
 * Validates and previews an imported JSON backup without mutating existing storage.
 */
export function inspectBackupPayload(
  raw: unknown,
  existingHistory: SessionRecord[] = [],
  existingTasks: TaskItem[] = [],
): BackupPreview {
  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      error: 'Invalid backup file: expected a JSON object.',
      version: 0,
      counts: { sessions: 0, tasks: 0, habits: 0, journalEntries: 0, timeBlocks: 0, schedules: 0 },
      duplicateSessions: 0,
      duplicateTasks: 0,
    };
  }

  const b = raw as Partial<FullBackupPayload>;
  if (b.app && b.app !== 'FocusFlow') {
    return {
      valid: false,
      error: 'Unrecognized backup source: file is not a FocusFlow backup.',
      version: 0,
      counts: { sessions: 0, tasks: 0, habits: 0, journalEntries: 0, timeBlocks: 0, schedules: 0 },
      duplicateSessions: 0,
      duplicateTasks: 0,
    };
  }

  const version = typeof b.version === 'number' ? b.version : 1;
  const history = Array.isArray(b.history)
    ? b.history.filter(
        (r) => r && typeof r.id === 'string' && typeof r.goal === 'string' && typeof r.focusedMs === 'number',
      )
    : [];
  const tasks = Array.isArray(b.tasks)
    ? b.tasks.filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
    : [];
  const habits = Array.isArray(b.habits)
    ? b.habits.filter((h) => h && typeof h.id === 'string' && typeof h.title === 'string')
    : [];
  const journalEntries = Array.isArray(b.journalEntries)
    ? b.journalEntries.filter((j) => j && typeof j.id === 'string' && typeof j.dateKey === 'string')
    : [];
  const timeBlocks = Array.isArray(b.timeBlocks)
    ? b.timeBlocks.filter((tb) => tb && typeof tb.id === 'string')
    : [];
  const schedules = Array.isArray(b.recurringSchedules)
    ? b.recurringSchedules.filter((s) => s && typeof s.id === 'string')
    : [];

  if (
    history.length === 0 &&
    tasks.length === 0 &&
    habits.length === 0 &&
    journalEntries.length === 0 &&
    !b.settings
  ) {
    return {
      valid: false,
      error: 'Backup contains no recognizable FocusFlow records.',
      version,
      counts: { sessions: 0, tasks: 0, habits: 0, journalEntries: 0, timeBlocks: 0, schedules: 0 },
      duplicateSessions: 0,
      duplicateTasks: 0,
    };
  }

  const existingSessionIds = new Set(existingHistory.map((r) => r.id));
  const existingTaskIds = new Set(existingTasks.map((t) => t.id));

  const normalized: FullBackupPayload = {
    ...b,
    version: Math.max(version, CURRENT_SCHEMA_VERSION),
    exportedAt: b.exportedAt || new Date().toISOString(),
    app: 'FocusFlow',
    categories: Array.isArray(b.categories) ? b.categories : ['history', 'tasks', 'settings'],
    history,
    tasks,
    habits,
    journalEntries,
    timeBlocks,
    recurringSchedules: schedules,
  };

  return {
    valid: true,
    version,
    exportedAt: normalized.exportedAt,
    counts: {
      sessions: history.length,
      tasks: tasks.length,
      habits: habits.length,
      journalEntries: journalEntries.length,
      timeBlocks: timeBlocks.length,
      schedules: schedules.length,
    },
    duplicateSessions: history.filter((r) => existingSessionIds.has(r.id)).length,
    duplicateTasks: tasks.filter((t) => existingTaskIds.has(t.id)).length,
    payload: normalized,
  };
}

export function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const seen = new Set(existing.map((i) => i.id));
  const additions = incoming.filter((i) => i && i.id && !seen.has(i.id));
  return [...existing, ...additions];
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export function exportTasksCSV(tasks: TaskItem[]): string {
  const headers = ['ID', 'Title', 'Priority', 'Tag', 'Due Date', 'Estimated (min)', 'Completed'];
  const rows = tasks.map((t) =>
    [
      csvCell(t.id),
      csvCell(t.title),
      csvCell(t.priority || 'medium'),
      csvCell(t.tag || ''),
      csvCell(t.dueDate || ''),
      t.estimatedMinutes || 25,
      t.completed ? 'Yes' : 'No',
    ].join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function exportHabitsCSV(habits: HabitItem[], checkIns: HabitCheckIn[]): string {
  const headers = ['Habit ID', 'Title', 'Category', 'Frequency', 'Target', 'Total Check-Ins'];
  const rows = habits.map((h) => {
    const count = checkIns.filter((c) => c.habitId === h.id).length;
    return [
      csvCell(h.id),
      csvCell(h.title),
      csvCell(h.category),
      csvCell(h.frequency),
      `${h.targetCount}/${h.targetPeriod}`,
      count,
    ].join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportJournalCSV(entries: JournalEntry[]): string {
  const headers = ['ID', 'Date', 'Title', 'Type', 'Mood', 'Energy', 'Tags', 'Content'];
  const rows = entries.map((e) =>
    [
      csvCell(e.id),
      csvCell(e.dateKey),
      csvCell(e.title),
      csvCell(e.type),
      e.mood ?? '',
      e.energy ?? '',
      csvCell(e.tags.join('; ')),
      csvCell(e.content),
    ].join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
