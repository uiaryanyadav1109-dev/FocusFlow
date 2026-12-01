import assert from 'node:assert/strict';
import {
  clearStorageHealthIssue,
  getStorageHealth,
  isQuotaExceededError,
  MemoryKV,
  recordCorruptedKey,
  recordStorageFailure,
  safeJsonParse,
} from '../src/services/storage';
import { DEFAULT_SETTINGS } from '../src/services/repository';
import {
  computeReadinessProgress,
  DEFAULT_READINESS_ITEMS,
  loadReadinessItems,
} from '../src/components/LaunchReadinessModal';
import { sanitizeSessionRecords, summarize } from '../src/utils/analytics';
import { calculateLevel, generateSessionXPTransactions } from '../src/utils/gamification';
import { generateDueReminders, isWithinQuietHours } from '../src/shared/notifications';
import { filterAvailableCommands, searchCommands } from '../src/shared/commandRegistry';
import { formatLocalClock, getDynamicGreeting } from '../src/components/DashboardLiveGreeting';
import type { SessionRecord } from '../src/types';

function testStorageHealthAndRecovery() {
  clearStorageHealthIssue();
  assert.equal(isQuotaExceededError({ name: 'QuotaExceededError' }), true);
  assert.equal(isQuotaExceededError({ code: 22 }), true);
  assert.equal(isQuotaExceededError(new Error('Network error')), false);

  recordStorageFailure('tasks', { name: 'QuotaExceededError' });
  let health = getStorageHealth();
  assert.equal(health.quotaExceeded, true);
  assert.ok(health.lastError?.includes('tasks'));

  const parsed = safeJsonParse('{bad json', { fallback: true }, 'broken_key');
  assert.deepEqual(parsed, { fallback: true });
  health = getStorageHealth();
  assert.ok(health.corruptedKeys.includes('broken_key'));

  recordCorruptedKey('other_key');
  clearStorageHealthIssue('broken_key');
  assert.deepEqual(getStorageHealth().corruptedKeys, ['other_key']);

  clearStorageHealthIssue();
  health = getStorageHealth();
  assert.equal(health.quotaExceeded, false);
  assert.deepEqual(health.corruptedKeys, []);
  assert.equal(health.lastError, null);
}

async function testConsolidatedSettingsAndMemoryKV() {
  const kv = new MemoryKV();
  await kv.set('settings', DEFAULT_SETTINGS);
  const loaded = await kv.get<typeof DEFAULT_SETTINGS>('settings');
  assert.equal(loaded?.accentColor, 'emerald');
  assert.equal(loaded?.layoutDensity, 'comfortable');
  assert.equal(loaded?.customCursorEnabled, true);
  assert.equal(loaded?.defaultTaskPriority, 'medium');
  assert.equal(loaded?.defaultTaskSort, 'priority');
  assert.equal(loaded?.defaultTaskView, 'list');
  assert.equal(loaded?.defaultSoundPreset, 'none');
  assert.equal(loaded?.defaultVolume, 60);
  assert.equal(loaded?.recordDistractionsOptIn, true);
}

function testLaunchReadinessHelpers() {
  const items = loadReadinessItems();
  assert.equal(items.length, DEFAULT_READINESS_ITEMS.length);
  assert.equal(items.length, 11);

  const initialProgress = computeReadinessProgress(items);
  assert.equal(initialProgress.passed, 0);
  assert.equal(initialProgress.percent, 0);

  const updated = items.map((item, idx) =>
    idx === 0 ? { ...item, status: 'passed' as const } : idx === 1 ? { ...item, status: 'blocked' as const } : item,
  );
  const nextProgress = computeReadinessProgress(updated);
  assert.equal(nextProgress.passed, 1);
  assert.equal(nextProgress.blocked, 1);
  assert.equal(nextProgress.pending, 9);
  assert.equal(nextProgress.percent, Math.round((1 / 11) * 100));
}

function testAnalyticsGamificationAndNotifications() {
  const now = Date.now();
  const records: SessionRecord[] = [
    {
      id: 'dup-1',
      startedAt: now - 30 * 60_000,
      endedAt: now,
      plannedMs: 25 * 60_000,
      focusedMs: 25 * 60_000,
      goal: 'Deep Work',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      nudgesShown: 1,
      nudgesHeeded: 1,
      savedMs: 60_000,
      completed: true,
    },
    {
      id: 'dup-1', // duplicate session ID must be deduplicated
      startedAt: now - 30 * 60_000,
      endedAt: now,
      plannedMs: 25 * 60_000,
      focusedMs: 25 * 60_000,
      goal: 'Deep Work',
      tag: 'Deep Work',
      sensitivity: 'moderate',
      nudgesShown: 1,
      nudgesHeeded: 1,
      savedMs: 60_000,
      completed: true,
    },
    {
      id: 'neg-1',
      startedAt: now - 10 * 60_000,
      endedAt: now,
      plannedMs: -5000,
      focusedMs: -120_000, // negative corrupted duration must clamp to 0
      goal: 'Corrupted',
      tag: 'Study',
      sensitivity: 'gentle',
      nudgesShown: -1,
      nudgesHeeded: 0,
      savedMs: -100,
      completed: false,
    },
  ];

  const clean = sanitizeSessionRecords(records);
  assert.equal(clean.length, 2);
  assert.equal(clean[1].focusedMs, 0);

  const summary = summarize(records, 0);
  assert.equal(summary.sessions, 2);
  assert.equal(summary.focusedMs, 25 * 60_000);

  const xpTxs = generateSessionXPTransactions(records);
  assert.equal(xpTxs.filter((t) => t.sourceSessionId === 'dup-1').length, 3);
  const lvl = calculateLevel(records);
  assert.equal(lvl.totalXp, 25 + 10 + 25); // 25m + 1 nudge + completion bonus, counted once

  const prefs = {
    ...DEFAULT_SETTINGS.notificationPreferences,
    quietHoursEnabled: true,
    quietHoursStart: 22,
    quietHoursEnd: 7,
  };
  assert.equal(isWithinQuietHours(prefs, 23), true);
  assert.equal(isWithinQuietHours(prefs, 6), true);
  assert.equal(isWithinQuietHours(prefs, 14), false);

  const activeSuppressed = generateDueReminders(
    [],
    [{ id: 't1', title: 'Due', completed: false, dueDate: '2026-12-01' }],
    [],
    { ...prefs, quietHoursEnabled: false },
    new Date('2026-12-01T12:00:00').getTime(),
    true,
  );
  assert.equal(activeSuppressed.length, 0);

  const idleCommands = searchCommands('', false);
  assert.ok(idleCommands.some((c) => c.id === 'action-start-focus'));
  assert.ok(!idleCommands.some((c) => c.id === 'action-toggle-focus'));

  const activeCommands = filterAvailableCommands(searchCommands('focus', true), true);
  assert.ok(!activeCommands.some((c) => c.id === 'action-start-focus'));
  assert.ok(activeCommands.some((c) => c.id === 'action-toggle-focus'));

  assert.equal(getDynamicGreeting(5), 'Good morning');
  assert.equal(getDynamicGreeting(11), 'Good morning');
  assert.equal(getDynamicGreeting(12), 'Good afternoon');
  assert.equal(getDynamicGreeting(16), 'Good afternoon');
  assert.equal(getDynamicGreeting(17), 'Good evening');
  assert.equal(getDynamicGreeting(20), 'Good evening');
  assert.equal(getDynamicGreeting(21), 'Good night');
  assert.equal(getDynamicGreeting(4), 'Good night');

  const sampleDate = new Date('2026-12-01T19:42:05');
  const clock12 = formatLocalClock(sampleDate, false);
  const clock24 = formatLocalClock(sampleDate, true);
  assert.ok(clock12.includes('42') && clock12.includes('05'));
  assert.ok(clock24.includes('19') && clock24.includes('42'));
}

async function run() {
  testStorageHealthAndRecovery();
  await testConsolidatedSettingsAndMemoryKV();
  testLaunchReadinessHelpers();
  testAnalyticsGamificationAndNotifications();
  console.log('reliability.test.ts: all checks passed');
}

void run();
