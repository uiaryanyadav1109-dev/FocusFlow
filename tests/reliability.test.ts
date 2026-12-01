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

async function run() {
  testStorageHealthAndRecovery();
  await testConsolidatedSettingsAndMemoryKV();
  testLaunchReadinessHelpers();
  console.log('reliability.test.ts: all checks passed');
}

void run();
