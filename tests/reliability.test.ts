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
import { DEFAULT_SETTINGS, LocalRepository } from '../src/services/repository';
import { setKV } from '../src/services/storage';
import { persistenceManager } from '../src/services/persistenceManager';
import { mergeWorkspaceSnapshots, type WorkspaceSnapshot } from '../src/services/cloudSync';
import {
  computeReadinessProgress,
  DEFAULT_READINESS_ITEMS,
  loadReadinessItems,
} from '../src/components/layout/LaunchReadinessModal';
import { sanitizeSessionRecords, summarize } from '../src/utils/analytics';
import { calculateLevel, generateSessionXPTransactions } from '../src/utils/gamification';
import { generateDueReminders, isWithinQuietHours } from '../src/shared/notifications';
import { filterAvailableCommands, searchCommands } from '../src/shared/commandRegistry';
import {
  formatLocalClock,
  getDayPeriod,
  getDynamicGreeting,
  resolveSafeDisplayName,
  selectActivityMessage,
  selectSecondaryMessage,
} from '../src/components/dashboard/DashboardLiveGreeting';
import { evaluatePasswordStrength } from '../src/components/auth/AuthPortalModal';
import {
  ALL_WIDGET_IDS,
  applyLayoutPreset,
  LAYOUT_PRESETS,
  LAYOUT_SCHEMA_VERSION,
  normalizeLayoutConfig,
  reorderWidgets,
} from '../src/shared/dashboardLayout';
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

function testDashboardLayoutSystem() {
  const def = applyLayoutPreset('default');
  assert.equal(def.version, LAYOUT_SCHEMA_VERSION);
  assert.equal(def.preset, 'default');
  assert.deepEqual(def.order, ALL_WIDGET_IDS);
  assert.equal(ALL_WIDGET_IDS.every((id) => def.visible[id]), true);

  const focus = applyLayoutPreset('focus');
  assert.equal(focus.preset, 'focus');
  assert.equal(focus.order[0], 'hero');
  assert.equal(focus.sizes.hero, 'expanded');
  assert.equal(focus.visible.analytics, false);

  const minimal = applyLayoutPreset('minimal');
  assert.equal(minimal.preset, 'minimal');
  assert.equal(minimal.compact, true);
  assert.equal(minimal.visible.hero, true);
  assert.equal(minimal.visible.tasks, true);
  assert.equal(minimal.visible.motivation, false);

  const prod = applyLayoutPreset('productivity');
  assert.equal(prod.preset, 'productivity');
  assert.equal(prod.order[0], 'tasks');
  assert.equal(Object.keys(LAYOUT_PRESETS).length, 4);

  const reordered = reorderWidgets(ALL_WIDGET_IDS, 0, 2);
  assert.equal(reordered[2], ALL_WIDGET_IDS[0]);
  assert.equal(reordered.length, ALL_WIDGET_IDS.length);
  assert.deepEqual(reorderWidgets(ALL_WIDGET_IDS, -1, 2), ALL_WIDGET_IDS);

  // Legacy 5-widget config migration
  const migrated = normalizeLayoutConfig({
    visible: { kpis: false, motivation: true, habits: true, tasks: true, analytics: false },
    order: ['tasks', 'kpis', 'habits'],
    compact: true,
  });
  assert.equal(migrated.version, LAYOUT_SCHEMA_VERSION);
  assert.equal(migrated.preset, 'custom');
  assert.equal(migrated.compact, true);
  assert.equal(migrated.visible.kpis, false);
  assert.equal(migrated.visible.hero, true);
  assert.equal(migrated.visible.insights, true);
  assert.equal(migrated.order.length, ALL_WIDGET_IDS.length);
  assert.equal(migrated.order[0], 'tasks');

  // Corrupted or non-object payload fallback
  const fallback = normalizeLayoutConfig('corrupted-json-payload');
  assert.deepEqual(fallback, applyLayoutPreset('default'));
}

async function testAutoSaveSyncAndRecovery() {
  const mem = new MemoryKV();
  setKV(mem);
  const testRepo = new LocalRepository();

  // 1. Task persistence & completion restoration
  await testRepo.saveTasks([
    {
      id: 'task-1',
      title: 'Write tests',
      completed: false,
      priority: 'high',
      createdAt: 1000,
      updatedAt: 1000,
    },
  ]);
  const loadedTasks = await testRepo.getTasks();
  assert.equal(loadedTasks.length, 1);
  assert.equal(loadedTasks[0].completed, false);

  await testRepo.saveTasks([{ ...loadedTasks[0], completed: true, updatedAt: 2000 }]);
  const completedTasks = await testRepo.getTasks();
  assert.equal(completedTasks[0].completed, true);

  // 2. Duplicate session & XP prevention
  const rec: SessionRecord = {
    id: 'sess-dup-1',
    goal: 'Deep Focus',
    tag: 'Deep Work',
    sensitivity: 'moderate',
    mode: 'countdown',
    startedAt: 1000,
    endedAt: 2000,
    plannedMs: 1500_000,
    focusedMs: 1500_000,
    completed: true,
    nudgesShown: 0,
    nudgesHeeded: 0,
    savedMs: 0,
  };
  await testRepo.addRecord(rec);
  await testRepo.addRecord(rec);
  const history = await testRepo.getHistory();
  assert.equal(history.filter((h) => h.id === 'sess-dup-1').length, 1);

  await testRepo.recordXPTransaction({
    id: 'xp-sess-dup-1',
    amount: 25,
    source: 'session_complete',
    createdAt: 2000,
  });
  await testRepo.recordXPTransaction({
    id: 'xp-sess-dup-1',
    amount: 25,
    source: 'session_complete',
    createdAt: 2000,
  });
  assert.equal((await testRepo.getXPTransactions()).length, 1);

  // 3. Preference-only reset preserves history & tasks
  await testRepo.saveSettings({ ...DEFAULT_SETTINGS, theme: 'light' });
  await testRepo.resetSettings();
  assert.equal((await testRepo.getSettings()).theme, DEFAULT_SETTINGS.theme);
  assert.equal((await testRepo.getHistory()).length, 1);
  assert.equal((await testRepo.getTasks()).length, 1);

  // 4. Save status error propagation (never falsely claims saved)
  let threw = false;
  try {
    await persistenceManager.trackLocalSave('test-fail', async () => {
      throw new Error('Disk full');
    });
  } catch {
    threw = true;
  }
  assert.equal(threw, true);
  assert.equal(persistenceManager.getSnapshot().state, 'error');

  // 5. Sync handler & conflict resolution
  let syncCalls = 0;
  persistenceManager.registerSyncHandlers({
    isAuthenticated: () => true,
    executeSync: async () => {
      syncCalls += 1;
      return { status: 'synced', syncedAt: 9999, message: 'ok' };
    },
  });
  const syncRes = await persistenceManager.triggerSyncNow();
  assert.equal(syncRes.status, 'synced');
  assert.equal(syncCalls, 1);
  assert.equal(persistenceManager.getSnapshot().pendingSync, false);

  // 6. Snapshot merge preserves newer local tasks & guards against null remote
  const localSnap: WorkspaceSnapshot = {
    schemaVersion: 2,
    updatedAt: 5000,
    settings: DEFAULT_SETTINGS,
    history: [rec],
    tasks: [{ id: 't-new', title: 'Local newer', completed: true, priority: 'medium', createdAt: 1000, updatedAt: 9000 }],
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
  assert.deepEqual(mergeWorkspaceSnapshots(localSnap, null), localSnap);
  const merged = mergeWorkspaceSnapshots(localSnap, {
    updatedAt: 2000,
    tasks: [{ id: 't-new', title: 'Remote older', completed: false, priority: 'low', createdAt: 1000, updatedAt: 1500 }],
  });
  assert.equal(merged.tasks[0].title, 'Local newer');
  assert.equal(merged.tasks[0].completed, true);
}

async function testSmartGreetingAndAuthValidation() {
  // 1. Safe display name never leaks email, null, undefined, or technical IDs
  assert.equal(
    resolveSafeDisplayName(
      { id: 'usr_123', email: 'aryan@example.com', user_metadata: { display_name: 'Aryan' } },
      { personalizedEnabled: true, activityMessagesEnabled: true, animationsEnabled: true, tone: 'motivational', preferredDisplayName: 'Ari' },
    ),
    'Ari',
  );
  assert.equal(
    resolveSafeDisplayName({ id: 'usr_123', email: 'aryan@example.com', user_metadata: { full_name: 'aryan@example.com' } }),
    '',
  );
  assert.equal(
    resolveSafeDisplayName({ id: 'usr_123', email: 'aryan@example.com', user_metadata: { full_name: 'usr_999' } }),
    '',
  );
  assert.equal(resolveSafeDisplayName(null), '');

  // 2. Time-based & returning-user greetings
  assert.equal(getDayPeriod(6), 'morning');
  assert.equal(getDayPeriod(14), 'afternoon');
  assert.equal(getDayPeriod(19), 'evening');
  assert.equal(getDayPeriod(23), 'night');
  assert.equal(getDynamicGreeting(9, 4), 'Welcome back');

  // 3. Controlled secondary & real activity-based messages
  assert.ok(selectSecondaryMessage('morning', 'motivational', 1).length > 0);
  assert.ok(selectSecondaryMessage('night', 'concise', 2).length > 0);
  assert.equal(
    selectActivityMessage({
      todaySessions: 1,
      totalLifetimeSessions: 1,
      pendingTasksCount: 0,
      completedTasksCount: 0,
      totalTasksCount: 0,
      streakDays: 1,
      dailyGoalReached: false,
      daysSinceLastSession: 0,
    }),
    'Your first focus session is complete. A great start!',
  );
  assert.equal(
    selectActivityMessage({
      todaySessions: 0,
      totalLifetimeSessions: 0,
      pendingTasksCount: 2,
      completedTasksCount: 0,
      totalTasksCount: 2,
      streakDays: 0,
      dailyGoalReached: false,
      daysSinceLastSession: 0,
    }),
    "You still have 2 tasks waiting. Let's tackle them.",
  );

  // 4. Password strength evaluation
  assert.equal(evaluatePasswordStrength('short').label, 'Too short');
  assert.equal(evaluatePasswordStrength('Abcd1234!').label, 'Strong');
}

async function run() {
  testStorageHealthAndRecovery();
  await testConsolidatedSettingsAndMemoryKV();
  testLaunchReadinessHelpers();
  testAnalyticsGamificationAndNotifications();
  testDashboardLayoutSystem();
  await testAutoSaveSyncAndRecovery();
  await testSmartGreetingAndAuthValidation();
  console.log('reliability.test.ts: all checks passed');
}

void run();
