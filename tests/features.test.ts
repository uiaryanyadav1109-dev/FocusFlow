import assert from 'node:assert/strict';
import {
  addDaysToDateStr,
  buildDailyPlan,
  categorizePlannerTasks,
  scoreTaskUrgency,
} from '../src/shared/planner';
import {
  buildDailyActivityMap,
  computeHeatmapSummary,
  deduplicateSessions,
  getIntensityLevel,
  getMonthCalendarDays,
} from '../src/shared/heatmap';
import {
  PREDEFINED_TEMPLATES,
  calculateNextOccurrence,
  createTaskFromTemplate,
  doesDateMatchRule,
  generateDueOccurrences,
} from '../src/shared/recurrence';
import { getDailyQuote } from '../src/shared/quotes';
import { getDailyEncouragement } from '../src/shared/motivation';
import type { RecurringSchedule, SessionRecord, TaskItem } from '../src/types';

console.log('--- 1. Smart Daily Planner tests ---');
{
  const today = '2026-12-01';
  const yesterday = addDaysToDateStr(today, -1);
  const tomorrow = addDaysToDateStr(today, 1);

  const tasks: TaskItem[] = [
    { id: 't1', title: 'Overdue Task', completed: false, priority: 'medium', dueDate: yesterday, estimatedMinutes: 30 },
    { id: 't2', title: 'Today High', completed: false, priority: 'high', dueDate: today, estimatedMinutes: 50, isTodaysFocus: true },
    { id: 't3', title: 'Tomorrow Task', completed: false, priority: 'low', dueDate: tomorrow, estimatedMinutes: 25 },
    { id: 't4', title: 'Unplanned', completed: false, priority: 'low', estimatedMinutes: 20 },
  ];

  const cats = categorizePlannerTasks(tasks, today);
  assert.equal(cats.overdue.length, 1);
  assert.equal(cats.today.length, 1);
  assert.equal(cats.upcoming.length, 1);
  assert.equal(cats.unplanned.length, 1);
  assert.ok(scoreTaskUrgency(tasks[1], today) > scoreTaskUrgency(tasks[3], today));

  const plan = buildDailyPlan([tasks[0], tasks[1]], 60, today);
  assert.equal(plan.totalTaskMinutes, 80);
  assert.equal(plan.overCapacityMinutes, 20);
  assert.ok(plan.timeline.some((b) => b.type === 'break'));
}

console.log('--- 2. Focus Heatmap & Calendar tests ---');
{
  const baseTs = new Date(2026, 11, 1, 10, 0, 0).getTime();
  const records: SessionRecord[] = [
    {
      id: 's1',
      goal: 'Deep Work',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      startedAt: baseTs,
      endedAt: baseTs + 45 * 60_000,
      plannedMs: 45 * 60_000,
      focusedMs: 45 * 60_000,
      completed: true,
      nudgesShown: 0,
      nudgesHeeded: 0,
      savedMs: 0,
    },
    {
      id: 's1', // duplicate ID should be ignored
      goal: 'Deep Work',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      startedAt: baseTs,
      endedAt: baseTs + 45 * 60_000,
      plannedMs: 45 * 60_000,
      focusedMs: 45 * 60_000,
      completed: true,
      nudgesShown: 0,
      nudgesHeeded: 0,
      savedMs: 0,
    },
  ];

  const clean = deduplicateSessions(records);
  assert.equal(clean.length, 1);
  assert.equal(getIntensityLevel(0), 0);
  assert.equal(getIntensityLevel(20), 1);
  assert.equal(getIntensityLevel(45), 2);
  assert.equal(getIntensityLevel(90), 3);
  assert.equal(getIntensityLevel(150), 4);

  const dayMap = buildDailyActivityMap(clean, [
    { id: 'tk1', title: 'Done', completed: true, completedAt: baseTs + 1000 },
  ]);
  const dayEntry = dayMap.get('2026-12-01');
  assert.ok(dayEntry);
  assert.equal(dayEntry.focusMinutes, 45);
  assert.equal(dayEntry.tasksCompletedCount, 1);

  const summary = computeHeatmapSummary(clean, [], baseTs + 1000);
  assert.equal(summary.activeDays, 1);
  assert.equal(summary.currentStreak, 1);

  const cal = getMonthCalendarDays(2026, 11); // Dec 2026
  assert.equal(cal.filter(Boolean).length, 31);
}

console.log('--- 3. Recurring Tasks & Templates tests ---');
{
  const rule = {
    frequency: 'daily' as const,
    interval: 1,
    startDate: '2026-12-01',
    endDate: '2026-12-03',
  };
  assert.equal(doesDateMatchRule(rule, '2026-12-01'), true);
  assert.equal(doesDateMatchRule(rule, '2026-12-04'), false);
  assert.equal(calculateNextOccurrence(rule, '2026-12-01'), '2026-12-02');
  assert.equal(calculateNextOccurrence(rule, '2026-12-03'), null);

  const schedule: RecurringSchedule = {
    id: 'rec-1',
    title: 'Daily Review',
    priority: 'medium',
    estimatedMinutes: 25,
    tag: 'Deep Work',
    rule,
    createdAt: Date.now(),
  };

  const firstGen = generateDueOccurrences([schedule], [], '2026-12-01');
  assert.equal(firstGen.newTasks.length, 1);

  // Running again on same day must not create duplicate
  const secondGen = generateDueOccurrences(
    firstGen.updatedSchedules,
    firstGen.newTasks,
    '2026-12-01',
  );
  assert.equal(secondGen.newTasks.length, 0);

  assert.equal(PREDEFINED_TEMPLATES.length, 6);
  const tplTask = createTaskFromTemplate(PREDEFINED_TEMPLATES[0], '2026-12-01');
  assert.equal(tplTask.title, 'Study Session');
  assert.ok((tplTask.subtasks?.length || 0) > 0);
}

console.log('--- 4. Daily Quote & Motivation tests ---');
{
  const d1 = new Date(2026, 11, 1, 9, 0, 0);
  const d2 = new Date(2026, 11, 1, 22, 0, 0);
  assert.equal(getDailyQuote(d1).id, getDailyQuote(d2).id);

  const enc = getDailyEncouragement({
    now: d1.getTime(),
    session: null,
    history: [],
    tasks: [],
    dailyGoalMinutes: 120,
  });
  assert.ok(enc.headline.length > 0);
  assert.equal(enc.goalPct, 0);
}

console.log('ALL NEW FEATURE TESTS PASSED!');
