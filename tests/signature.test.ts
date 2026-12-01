import assert from 'node:assert/strict';
import {
  detectOverlappingBlockIds,
  formatMinutesAsTime,
  getBlocksForDate,
  planTasksIntoDayBlocks,
} from '../src/shared/timeBlocks';
import {
  buildWeeklySnapshot,
  formatWeeklyReviewExport,
} from '../src/shared/weeklyReview';
import { PRESET_RITUALS, getRitualTotalMinutes } from '../src/shared/rituals';
import type { RecoveryEvent, SessionRecord, TaskItem, TimeBlock } from '../src/types';

console.log('--- 1. Time Blocking Calendar tests ---');
{
  assert.equal(formatMinutesAsTime(540), '9:00 AM');
  assert.equal(formatMinutesAsTime(785), '1:05 PM');

  const blocks: TimeBlock[] = [
    {
      id: 'b1',
      title: 'Deep Code',
      date: '2026-12-01',
      startMinute: 540,
      durationMinutes: 60,
      tag: 'Deep Work',
      priority: 'high',
      status: 'scheduled',
      recurrence: 'daily',
    },
    {
      id: 'b2',
      title: 'Overlapping Review',
      date: '2026-12-01',
      startMinute: 570,
      durationMinutes: 30,
      tag: 'Study',
      priority: 'medium',
      status: 'scheduled',
      recurrence: 'none',
    },
  ];

  const dec1 = getBlocksForDate(blocks, '2026-12-01');
  assert.equal(dec1.length, 2);
  const overlaps = detectOverlappingBlockIds(dec1);
  assert.equal(overlaps.has('b1'), true);
  assert.equal(overlaps.has('b2'), true);

  const dec2 = getBlocksForDate(blocks, '2026-12-02');
  assert.equal(dec2.length, 1); // daily recurrence appears on next day

  const tasks: TaskItem[] = [
    { id: 't1', title: 'Auto Block Task', completed: false, priority: 'high', estimatedMinutes: 30 },
  ];
  const autoPlanned = planTasksIntoDayBlocks(tasks, [blocks[0]], '2026-12-01', 9, 18);
  assert.equal(autoPlanned.length, 1);
  assert.ok(autoPlanned[0].startMinute >= 600); // placed after b1 (9:00-10:00)
}

console.log('--- 2. Weekly Productivity Review tests ---');
{
  const now = new Date(2026, 11, 2, 14, 0, 0).getTime(); // Wed Dec 2, 2026
  const history: SessionRecord[] = [
    {
      id: 'w1',
      goal: 'Morning Writing',
      tag: 'Writing',
      sensitivity: 'moderate',
      startedAt: new Date(2026, 11, 1, 9, 0, 0).getTime(),
      endedAt: new Date(2026, 11, 1, 9, 50, 0).getTime(),
      plannedMs: 50 * 60_000,
      focusedMs: 50 * 60_000,
      completed: true,
      nudgesShown: 1,
      nudgesHeeded: 1,
      savedMs: 120_000,
    },
    {
      id: 'w2',
      goal: 'Afternoon Coding',
      tag: 'Deep Work',
      sensitivity: 'strict',
      startedAt: new Date(2026, 11, 2, 15, 0, 0).getTime(),
      endedAt: new Date(2026, 11, 2, 16, 0, 0).getTime(),
      plannedMs: 60 * 60_000,
      focusedMs: 60 * 60_000,
      completed: true,
      nudgesShown: 0,
      nudgesHeeded: 0,
      savedMs: 0,
    },
  ];
  const recovery: RecoveryEvent[] = [
    {
      id: 'r1',
      timestamp: now - 1000,
      sessionId: 'w2',
      sessionGoal: 'Afternoon Coding',
      trigger: 'manual',
      action: 'resume',
      resumedSuccessfully: true,
    },
  ];

  const snap = buildWeeklySnapshot(history, [], recovery, 120, 0, now);
  assert.equal(snap.totalFocusedMinutes, 110);
  assert.equal(snap.completedSessions, 2);
  assert.equal(snap.completionRatePct, 100);
  assert.equal(snap.recoveryCount, 1);
  assert.equal(snap.successfulRecoveries, 1);
  assert.equal(snap.bestDay?.focusedMinutes, 60);
  assert.equal(snap.mostProductivePeriod, 'Afternoon');

  const exported = formatWeeklyReviewExport(snap, { wentWell: 'Good focus' });
  assert.ok(exported.includes('FOCUSFLOW WEEKLY PRODUCTIVITY REVIEW'));
  assert.ok(exported.includes('Good focus'));
}

console.log('--- 3. Focus Rituals tests ---');
{
  assert.equal(PRESET_RITUALS.length, 6);
  const deepWork = PRESET_RITUALS.find((r) => r.id === 'ritual-deep-work');
  assert.ok(deepWork);
  assert.equal(getRitualTotalMinutes(deepWork), 60);
  assert.equal(deepWork.zenMode, true);
}

console.log('ALL SIGNATURE FEATURE TESTS PASSED!');
