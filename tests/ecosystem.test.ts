import assert from 'node:assert/strict';
import {
  PREDEFINED_HABITS,
  computeHabitStreak,
  getHabitPeriodProgress,
  toggleHabitCheckIn,
} from '../src/shared/habits';
import { exportJournalMarkdown, filterJournalEntries } from '../src/shared/journal';
import {
  detectShortcutConflicts,
  formatComboForPlatform,
  getEffectiveShortcuts,
} from '../src/shared/shortcuts';
import {
  createNotificationIfUnique,
  generateDueReminders,
  isWithinQuietHours,
} from '../src/shared/notifications';
import {
  exportHabitsCSV,
  exportJournalCSV,
  exportTasksCSV,
  inspectBackupPayload,
  mergeById,
} from '../src/shared/portability';
import { DEFAULT_SETTINGS } from '../src/services/repository';
import type { HabitItem, JournalEntry, TaskItem } from '../src/types';

console.log('--- 1. Habit Tracker tests ---');
{
  assert.equal(PREDEFINED_HABITS.length, 7);
  const habit: HabitItem = {
    id: 'h1',
    title: 'Read for 20 minutes',
    category: 'Learning',
    frequency: 'daily',
    targetPeriod: 'daily',
    targetCount: 1,
    createdAt: Date.now(),
  };

  // Check-in and undo check-in (no duplicates)
  const r1 = toggleHabitCheckIn([], habit.id, '2026-12-01');
  assert.equal(r1.checkedIn, true);
  assert.equal(r1.nextCheckIns.length, 1);

  const r2 = toggleHabitCheckIn(r1.nextCheckIns, habit.id, '2026-12-01');
  assert.equal(r2.checkedIn, false);
  assert.equal(r2.nextCheckIns.length, 0);

  const streakCheckIns = [
    ...toggleHabitCheckIn([], habit.id, '2026-11-29').nextCheckIns,
    ...toggleHabitCheckIn([], habit.id, '2026-11-30').nextCheckIns,
    ...toggleHabitCheckIn([], habit.id, '2026-12-01').nextCheckIns,
  ];
  const streak = computeHabitStreak(streakCheckIns, habit.id, '2026-12-01');
  assert.equal(streak.currentStreak, 3);
  assert.equal(streak.longestStreak, 3);

  const prog = getHabitPeriodProgress(habit, streakCheckIns, '2026-12-01');
  assert.equal(prog.pct, 100);
}

console.log('--- 2. Focus Journal tests ---');
{
  const entries: JournalEntry[] = [
    {
      id: 'j1',
      dateKey: '2026-12-01',
      title: 'Deep Focus Session',
      content: 'Finished algorithm practice.',
      type: 'session',
      mood: 4,
      tags: ['study', 'dsa'],
      favorite: true,
      createdAt: 1000,
      updatedAt: 1000,
    },
  ];
  assert.equal(filterJournalEntries(entries, { query: 'algorithm' }).length, 1);
  assert.equal(filterJournalEntries(entries, { favoritesOnly: true }).length, 1);
  assert.equal(filterJournalEntries(entries, { dateKey: '2026-12-02' }).length, 0);
  const md = exportJournalMarkdown(entries);
  assert.ok(md.includes('Deep Focus Session'));
}

console.log('--- 3. Keyboard Shortcuts tests ---');
{
  const list = getEffectiveShortcuts({ 'nav-planner': 'alt+1' });
  const conflicts = detectShortcutConflicts(list);
  assert.equal(conflicts.has('alt+1'), true);
  assert.equal(formatComboForPlatform('ctrl+shift+space', false), 'Ctrl + Shift + Space');
  assert.equal(formatComboForPlatform('ctrl+shift+space', true), 'Cmd + Shift + Space');
}

console.log('--- 4. Notifications & Quiet Hours tests ---');
{
  const prefs = {
    ...DEFAULT_SETTINGS.notificationPreferences,
    enabled: true,
    quietHoursEnabled: true,
    quietHoursStart: 22,
    quietHoursEnd: 7,
  };
  assert.equal(isWithinQuietHours(prefs, 23), true);
  assert.equal(isWithinQuietHours(prefs, 10), false);

  const n1 = createNotificationIfUnique([], {
    category: 'milestone',
    title: 'Goal Reached',
    body: 'Nice work',
    dedupeKey: 'goal-1',
  });
  const n2 = createNotificationIfUnique(n1, {
    category: 'milestone',
    title: 'Goal Reached',
    body: 'Nice work',
    dedupeKey: 'goal-1',
  });
  assert.equal(n2.length, 1); // duplicate prevented

  const activePrefs = { ...prefs, quietHoursEnabled: false };
  const tasks: TaskItem[] = [
    { id: 't1', title: 'Due Task', completed: false, dueDate: '2026-12-01' },
  ];
  const due = generateDueReminders(
    [],
    tasks,
    [],
    activePrefs,
    new Date(2026, 11, 1, 10, 0, 0).getTime(),
  );
  assert.equal(due.length, 1);
}

console.log('--- 5. Backup, Restore & CSV Portability tests ---');
{
  const invalid = inspectBackupPayload('not-json-object');
  assert.equal(invalid.valid, false);

  const tasks: TaskItem[] = [{ id: 't1', title: 'Task A', completed: false }];
  const preview = inspectBackupPayload(
    {
      version: 1,
      app: 'FocusFlow',
      tasks: [
        { id: 't1', title: 'Task A', completed: false },
        { id: 't2', title: 'Task B', completed: true },
      ],
      history: [],
    },
    [],
    tasks,
  );
  assert.equal(preview.valid, true);
  assert.equal(preview.duplicateTasks, 1);

  const merged = mergeById(tasks, preview.payload!.tasks!);
  assert.equal(merged.length, 2);

  assert.ok(exportTasksCSV(tasks).includes('Task A'));
  assert.ok(exportHabitsCSV([], []).includes('Habit ID'));
  assert.ok(exportJournalCSV([]).includes('Content'));
}

console.log('ALL ECOSYSTEM TESTS PASSED!');
