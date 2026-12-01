import assert from 'node:assert/strict';
import {
  mergeTimestampedRecords,
  mergeWorkspaceSnapshots,
  type WorkspaceSnapshot,
} from '../src/services/cloudSync';
import {
  dedupeCalendarEvents,
  findAvailableGaps,
} from '../src/shared/calendarIntegration';
import { runGlobalSearch } from '../src/shared/search';
import {
  PROJECT_TEMPLATES,
  WORKSPACE_CATEGORIES,
  computeProjectMetrics,
} from '../src/shared/projects';
import { DEFAULT_SETTINGS } from '../src/services/repository';
import type { ExternalCalendarEvent, ProjectItem, SessionRecord, TaskItem } from '../src/types';

console.log('--- 1. Cloud Sync conflict resolution tests ---');
{
  const localTasks: TaskItem[] = [
    { id: 't1', title: 'Old Local', completed: false, createdAt: 1000 },
    { id: 't2', title: 'Local Only', completed: false, createdAt: 2000 },
  ];
  const remoteTasks: TaskItem[] = [
    { id: 't1', title: 'Newer Remote', completed: true, createdAt: 5000 },
    { id: 't3', title: 'Remote Only', completed: false, createdAt: 3000 },
  ];

  const merged = mergeTimestampedRecords(localTasks, remoteTasks);
  assert.equal(merged.length, 3);
  assert.equal(merged.find((t) => t.id === 't1')?.title, 'Newer Remote');

  const baseSnap: WorkspaceSnapshot = {
    schemaVersion: 2,
    updatedAt: 1000,
    settings: DEFAULT_SETTINGS,
    history: [],
    tasks: localTasks,
    habits: [],
    habitCheckIns: [],
    journalEntries: [],
    projects: [],
    timeBlocks: [],
    recurringSchedules: [],
    weeklyReviews: [],
    customRituals: [],
    customTemplates: [],
    inboxItems: [],
    recoveryEvents: [],
  };
  const snapMerged = mergeWorkspaceSnapshots(baseSnap, {
    updatedAt: 5000,
    tasks: remoteTasks,
  });
  assert.equal(snapMerged.tasks.length, 3);
  assert.equal(snapMerged.tasks.find((t) => t.id === 't1')?.completed, true);
}

console.log('--- 2. Calendar Integration gap & dedupe tests ---');
{
  const dateStr = '2026-12-01';
  const [y, m, d] = dateStr.split('-').map(Number);
  const events: ExternalCalendarEvent[] = [
    {
      id: 'ev1',
      calendarId: 'primary',
      title: 'Standup',
      startTime: new Date(y, m - 1, d, 9, 0).getTime(),
      endTime: new Date(y, m - 1, d, 9, 30).getTime(),
    },
    {
      id: 'ev1', // duplicate
      calendarId: 'primary',
      title: 'Standup',
      startTime: new Date(y, m - 1, d, 9, 0).getTime(),
      endTime: new Date(y, m - 1, d, 9, 30).getTime(),
    },
  ];
  const deduped = dedupeCalendarEvents(events);
  assert.equal(deduped.length, 1);

  const gaps = findAvailableGaps(deduped, dateStr, 8, 12, 30);
  assert.equal(gaps.length, 2); // 8:00-9:00 and 9:30-12:00
  assert.equal(gaps[0].durationMinutes, 60);
  assert.equal(gaps[1].durationMinutes, 150);
}

console.log('--- 3. Global Search tests ---');
{
  const results = runGlobalSearch({
    query: 'algorithms',
    tasks: [
      {
        id: 't1',
        title: 'Study Algorithms',
        completed: false,
        subtasks: [{ id: 's1', title: 'Review graph algorithms', completed: false }],
      },
    ],
    projects: [],
    history: [],
    inboxItems: [],
    journalEntries: [],
    habits: [],
    customTemplates: [],
    favoriteQuoteIds: [],
    settings: DEFAULT_SETTINGS,
  });
  assert.equal(results.length, 2); // matches both Task and Subtask
}

console.log('--- 4. Projects & Workspaces tests ---');
{
  assert.equal(WORKSPACE_CATEGORIES.length, 5);
  assert.equal(PROJECT_TEMPLATES.length, 3);
  const proj: ProjectItem = {
    id: 'p1',
    name: 'FocusFlow v2',
    workspace: 'Projects',
    color: '#34d399',
    priority: 'high',
    status: 'active',
    milestones: [],
    createdAt: 1000,
    updatedAt: 1000,
  };
  const tasks: TaskItem[] = [
    { id: 't1', title: 'Build UI', completed: true, project: 'FocusFlow v2' },
    { id: 't2', title: 'Write Tests', completed: false, project: 'FocusFlow v2' },
  ];
  const history: SessionRecord[] = [
    {
      id: 'h1',
      goal: 'Build UI',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      startedAt: 1000,
      endedAt: 2000,
      plannedMs: 30 * 60_000,
      focusedMs: 30 * 60_000,
      completed: true,
      nudgesShown: 0,
      nudgesHeeded: 0,
      savedMs: 0,
    },
  ];
  const metrics = computeProjectMetrics(proj, tasks, history);
  assert.equal(metrics.totalTasks, 2);
  assert.equal(metrics.completedTasks, 1);
  assert.equal(metrics.progressPct, 50);
  assert.equal(metrics.focusedMinutes, 30);
}

console.log('ALL FINAL FEATURE TESTS PASSED!');
