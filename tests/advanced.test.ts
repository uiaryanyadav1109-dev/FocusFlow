import assert from 'node:assert/strict';
import {
  computeDistractionSummary,
  exportDistractionHistoryJSON,
} from '../src/shared/distractions';
import {
  answerCoachQuestionLocally,
  generateRuleBasedCoachRecommendations,
} from '../src/shared/coach';
import {
  generateRuleBasedBreakdown,
  generateTaskBreakdown,
} from '../src/shared/taskBreakdown';
import {
  PRESET_CHALLENGES,
  computePersonalRecords,
  evaluateChallenges,
} from '../src/shared/challenges';
import type {
  ClaimedChallengeReward,
  RecoveryEvent,
  SessionRecord,
  Settings,
  TaskItem,
} from '../src/types';
import { DEFAULT_SETTINGS } from '../src/services/repository';

console.log('--- 1. Distraction Analytics tests ---');
{
  const now = new Date(2026, 11, 1, 14, 0, 0).getTime();
  const events: RecoveryEvent[] = [
    {
      id: 'd1',
      timestamp: now - 3600_000,
      sessionId: 's1',
      sessionGoal: 'Study',
      trigger: 'manual',
      action: 'resume',
      category: 'Notifications',
      resumedSuccessfully: true,
    },
    {
      id: 'd2',
      timestamp: now - 1800_000,
      sessionId: 's1',
      sessionGoal: 'Study',
      trigger: 'manual',
      action: 'break',
      category: 'Fatigue',
      resumedSuccessfully: false,
    },
  ];
  const summary = computeDistractionSummary(events, [], now);
  assert.equal(summary.totalLogged, 2);
  assert.equal(summary.recoverySuccessRatePct, 50);
  assert.equal(summary.topCategories.length, 2);
  const json = exportDistractionHistoryJSON(events);
  assert.ok(json.includes('"count": 2'));
}

console.log('--- 2. Personal Productivity Coach tests ---');
{
  const settings: Settings = { ...DEFAULT_SETTINGS, dailyGoalMinutes: 120 };
  const ctx = {
    history: [] as SessionRecord[],
    tasks: [{ id: 't1', title: 'Write Thesis', completed: false }] as TaskItem[],
    settings,
    recoveryEvents: [] as RecoveryEvent[],
    ritualHistory: [],
  };
  const recs = generateRuleBasedCoachRecommendations(ctx);
  assert.ok(recs.length >= 2);
  assert.ok(recs.every((r) => r.reasoning.length > 0));
  const answer = answerCoachQuestionLocally('What should I do with unfinished tasks?', ctx);
  assert.ok(answer.includes('Write Thesis'));
}

console.log('--- 3. Task Breakdown tests ---');
{
  const bd = generateRuleBasedBreakdown('Prepare for my Data Structures examination', false);
  assert.ok(bd.steps.length >= 4);
  assert.equal(bd.source, 'rule-based');

  const smaller = generateRuleBasedBreakdown('Build Focus App', true);
  assert.ok(smaller.steps.every((s) => s.estimatedMinutes <= 25));

  const fallback = await generateTaskBreakdown('Write project report', false);
  assert.ok(fallback.steps.length >= 3);
}

console.log('--- 4. Personal Records & Challenges tests ---');
{
  const now = new Date(2026, 11, 1, 15, 0, 0).getTime();
  const history: SessionRecord[] = [
    {
      id: 's1',
      goal: 'Deep Work',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      startedAt: now - 70 * 60_000,
      endedAt: now,
      plannedMs: 60 * 60_000,
      focusedMs: 65 * 60_000,
      completed: true,
      nudgesShown: 0,
      nudgesHeeded: 0,
      savedMs: 0,
    },
  ];
  const tasks: TaskItem[] = [
    { id: 't1', title: 'Finish PR', completed: true, completedAt: now - 1000 },
  ];
  const records = computePersonalRecords(history, tasks, [], 120);
  assert.equal(records.longestSessionMinutes, 65);
  assert.equal(records.mostTasksInOneDay, 1);
  assert.equal(records.totalCompletedSessions, 1);

  const claimed: ClaimedChallengeReward[] = [];
  const prog1 = evaluateChallenges(PRESET_CHALLENGES, history, tasks, claimed, 120, now);
  const min60 = prog1.find((p) => p.challenge.id === 'ch-daily-60-min');
  assert.ok(min60?.completed);
  assert.equal(min60?.claimed, false);

  claimed.push({
    claimKey: min60!.claimKey,
    challengeId: min60!.challenge.id,
    title: min60!.challenge.title,
    xpAwarded: min60!.challenge.xpReward,
    claimedAt: now,
  });
  const prog2 = evaluateChallenges(PRESET_CHALLENGES, history, tasks, claimed, 120, now);
  const min60After = prog2.find((p) => p.challenge.id === 'ch-daily-60-min');
  assert.equal(min60After?.claimed, true);
}

console.log('ALL ADVANCED FEATURE TESTS PASSED!');
