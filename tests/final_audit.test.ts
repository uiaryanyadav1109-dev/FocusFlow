import assert from 'node:assert/strict';
import { fuzzyScore, searchCommands } from '../src/shared/commandRegistry';
import {
  inferColumnMapping,
  isContentSafe,
  parseCSVRows,
  validateAndMapRows,
} from '../src/shared/taskImport';
import { MemoryKV, setKV } from '../src/services/storage';
import { repo } from '../src/services/repository';
import type { TaskItem } from '../src/types';

console.log('--- 1. Command Registry & Fuzzy Search tests ---');
{
  assert.ok(fuzzyScore('Start Focus Session', 'focus') > 0);
  assert.ok(fuzzyScore('Open Analytics & Heatmap', 'oah') > 0);
  const results = searchCommands('theme');
  assert.ok(results.some((c) => c.id === 'action-toggle-theme'));
}

console.log('--- 2. Task Import CSV, Validation, Security & Duplicate tests ---');
{
  assert.equal(isContentSafe('Title,Priority\n"Task 1",high'), true);
  assert.equal(isContentSafe('<script>alert(1)</script>'), false);

  const csv = [
    'Title,Description,Priority,Due Date,Status,Category,Estimated Minutes,Project',
    '"Study Trees","Binary search trees",high,2026-12-05,todo,Study,45,"CS101"',
    '"",Missing title,low,bad-date,todo,Study,20,"CS101"',
  ].join('\n');

  const rows = parseCSVRows(csv);
  assert.equal(rows.length, 3);
  const mapping = inferColumnMapping(rows[0]);
  assert.equal(mapping[0], 'title');
  assert.equal(mapping[3], 'dueDate');

  const existing: TaskItem[] = [
    { id: 't1', title: 'Study Trees', dueDate: '2026-12-05', completed: false },
  ];
  const parsed = validateAndMapRows(rows.slice(1), mapping, existing);
  assert.equal(parsed[0].valid, true);
  assert.equal(parsed[0].isDuplicate, true);
  assert.equal(parsed[1].valid, false);
  assert.ok(parsed[1].errors.length >= 2);
}

console.log('--- 3. Account Isolation & Offline Snapshot tests ---');
{
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
  };
  setKV(new MemoryKV());

  const { authService } = await import('../src/services/supabase');

  await authService.signUp('alice@example.com', 'secret123', 'Alice');
  await repo.saveTasks([{ id: 'alice-1', title: 'Alice Secret Task', completed: false }]);
  assert.equal((await repo.getTasks()).length, 1);

  await authService.signOut();
  assert.equal((await repo.getTasks()).length, 0, 'Sign out clears active local workspace');

  await authService.signInWithPassword('bob@example.com', 'secret123');
  assert.equal((await repo.getTasks()).length, 0, 'User B cannot see User A tasks');
  await repo.saveTasks([{ id: 'bob-1', title: 'Bob Task', completed: false }]);

  await authService.signOut();
  await authService.signInWithPassword('alice@example.com', 'secret123');
  const aliceTasks = await repo.getTasks();
  assert.equal(aliceTasks.length, 1);
  assert.equal(aliceTasks[0].title, 'Alice Secret Task', 'User A offline workspace restored');
}

console.log('--- 4. Extension Bridge Connection & Honest Sync tests ---');
{
  const {
    checkExtensionConnection,
    getSavedExtensionId,
    pushWebsiteStateToExtension,
    saveExtensionId,
  } = await import('../src/services/extensionBridge');

  saveExtensionId('');
  assert.equal(getSavedExtensionId(), '');
  const disconnected = await checkExtensionConnection();
  assert.equal(disconnected.connected, false, 'Must not report connected when unpaired');

  saveExtensionId('abcdefghijklmnopabcdefghijklmnop');
  assert.equal(getSavedExtensionId(), 'abcdefghijklmnopabcdefghijklmnop');
  const pushRes = await pushWebsiteStateToExtension();
  assert.equal(pushRes.ok, false, 'Must not fake sync success without chrome.runtime');
  saveExtensionId('');
}

console.log('--- 5. Google OAuth Callback & Cancellation tests ---');
{
  const { authService } = await import('../src/services/supabase');
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    location: {
      origin: 'https://focusflow-focusly.vercel.app',
      pathname: '/',
      search: '?error=access_denied',
      hash: '',
    },
    history: {
      replaceState: () => {},
    },
  };

  assert.equal(authService.hasPendingOAuthCallback(), true, 'Detects OAuth error callback');
  const cancelled = await authService.resolvePendingOAuth();
  assert.equal(cancelled.handled, true);
  assert.equal(cancelled.session, null);
  assert.ok(cancelled.error?.includes('cancelled'), 'Returns friendly cancellation error');
  assert.ok(
    authService.consumeLastOAuthError()?.includes('cancelled'),
    'Stores last OAuth error for AuthPortalModal',
  );
  assert.equal(authService.consumeLastOAuthError(), null, 'Consumes OAuth error once');

  const unconfiguredRes = await authService.signInWithGoogle();
  assert.equal(unconfiguredRes.session, null);
  assert.ok(unconfiguredRes.error, 'Returns honest error when Supabase OAuth is unconfigured');

  if (prevWindow === undefined) {
    delete (globalThis as unknown as { window?: unknown }).window;
  } else {
    (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
}

console.log('--- 6. Cloud Sync Audio Preferences & Conflict Merge tests ---');
{
  const { gatherLocalSnapshot, mergeWorkspaceSnapshots } = await import(
    '../src/services/cloudSync'
  );
  localStorage.setItem('focusflow_audio_favorites', JSON.stringify(['rain', 'brown']));
  const local = await gatherLocalSnapshot();
  assert.deepEqual(local.audioPreferences?.favorites, ['rain', 'brown']);

  const mergedNewerRemote = mergeWorkspaceSnapshots(
    { ...local, updatedAt: 1000 },
    {
      updatedAt: 9_999_999_999_999,
      audioPreferences: { favorites: ['lofi-beats'] },
    },
  );
  assert.deepEqual(
    mergedNewerRemote.audioPreferences?.favorites,
    ['lofi-beats'],
    'Newer remote audio preferences win without stale local overwrite',
  );
}

console.log('ALL FINAL AUDIT TESTS PASSED!');
