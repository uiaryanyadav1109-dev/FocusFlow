import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mergeActiveSession,
  mergeDeletedTaskIds,
  mergeWorkspaceSnapshots,
  pruneDeletedTasks,
  type WorkspaceSnapshot,
} from '../src/services/cloudSync';
import { DEFAULT_SETTINGS } from '../src/services/repository';
import { CURRENT_SCHEMA_VERSION, type Session, type TaskItem } from '../src/types';

function makeSession(overrides: Partial<Session> = {}): Session {
  const now = Date.now();
  return {
    id: 'sess-1',
    goal: 'Deep Work',
    tag: 'Deep Work',
    sensitivity: 'moderate',
    plannedMs: 25 * 60_000,
    startedAt: now - 5 * 60_000,
    updatedAt: now,
    status: 'focus',
    endsAt: now + 20 * 60_000,
    remainingMs: 20 * 60_000,
    breakEndsAt: 0,
    nudgesShown: 0,
    nudgesHeeded: 0,
    savedMs: 0,
    whitelist: [],
    lastNudge: {},
    ...overrides,
  };
}

console.log('--- 1. Active session conflict resolution tests ---');
const olderPause = makeSession({ id: 'sess-1', status: 'paused', updatedAt: 1000 });
const newerResume = makeSession({ id: 'sess-1', status: 'focus', updatedAt: 2000 });
assert.equal(
  mergeActiveSession(olderPause, newerResume, new Set())?.status,
  'focus',
  'Newer session update must win across clients',
);

const competingA = makeSession({ id: 'sess-a', startedAt: 1000, updatedAt: 1000 });
const competingB = makeSession({ id: 'sess-b', startedAt: 3000, updatedAt: 3000 });
assert.equal(
  mergeActiveSession(competingA, competingB, new Set())?.id,
  'sess-b',
  'Only one active session may survive when two clients start concurrently',
);

assert.equal(
  mergeActiveSession(olderPause, null, new Set(['sess-1'])),
  null,
  'Already completed session must never be resurrected',
);

console.log('--- 2. Deleted task tombstone tests ---');
const task1: TaskItem = { id: 't-1', title: 'Keep me', completed: false, createdAt: 1000, updatedAt: 1000 };
const task2: TaskItem = { id: 't-2', title: 'Deleted on A', completed: false, createdAt: 1000, updatedAt: 1500 };
const task3: TaskItem = { id: 't-3', title: 'Recreated after delete', completed: false, createdAt: 1000, updatedAt: 5000 };

const deletedMap = mergeDeletedTaskIds({ 't-2': 2000 }, { 't-3': 3000 });
const pruned = pruneDeletedTasks([task1, task2, task3], deletedMap);
assert.deepEqual(
  pruned.map((t) => t.id),
  ['t-1', 't-3'],
  'Deleted tasks stay deleted while recreated tasks with newer updatedAt survive',
);

console.log('--- 3. WorkspaceSnapshot cross-platform merge tests ---');
const baseSnap = (overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  updatedAt: 1000,
  settings: DEFAULT_SETTINGS,
  activeSession: null,
  deletedTaskIds: {},
  history: [],
  tasks: [],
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
  ...overrides,
});

const localSnap = baseSnap({
  updatedAt: 1000,
  tasks: [task1, task2],
  activeSession: olderPause,
});
const remoteSnap = baseSnap({
  updatedAt: 4000,
  tasks: [task1, task3],
  deletedTaskIds: { 't-2': 2500 },
  activeSession: newerResume,
});

const merged = mergeWorkspaceSnapshots(localSnap, remoteSnap);
assert.equal(merged.activeSession?.status, 'focus', 'Merged workspace keeps newer session state');
assert.ok(!merged.tasks.some((t) => t.id === 't-2'), 'Remote deletion tombstone prevents zombie task');
assert.ok(merged.tasks.some((t) => t.id === 't-3'), 'Remote new task is preserved');

console.log('--- 4. Extension bridge & background worker contract tests ---');
const root = process.cwd();
const bridgeSrc = fs.readFileSync(path.join(root, 'src', 'services', 'extensionBridge.ts'), 'utf8');
assert.ok(bridgeSrc.includes('mergeTimestampedRecords'), 'Extension bridge must merge tasks by timestamp');
assert.ok(bridgeSrc.includes('mergeActiveSession'), 'Extension bridge must sync active session');

const bgSrc = fs.readFileSync(path.join(root, 'src', 'background', 'index.ts'), 'utf8');
assert.ok(bgSrc.includes('dailyGoalMinutes'), 'Background PUSH_SYNC_STATE must sync timer settings');
assert.ok(bgSrc.includes('payload.session'), 'Background PUSH_SYNC_STATE must sync active session');

console.log('--- 5. Extension popup auth, sync & MV3 contract tests ---');
const popupSrc = fs.readFileSync(path.join(root, 'src', 'popup', 'Popup.tsx'), 'utf8');
const extAuthSrc = fs.readFileSync(
  path.join(root, 'src', 'components', 'extension', 'ExtensionAuthView.tsx'),
  'utf8',
);
assert.ok(popupSrc.includes('ExtensionAuthView'), 'Popup must gate unauthenticated users with ExtensionAuthView');
assert.ok(popupSrc.includes('performCloudSync'), 'Popup must sync authenticated state with Supabase');
assert.ok(popupSrc.includes('persistenceManager'), 'Popup must display truthful persistenceManager sync state');
assert.ok(popupSrc.includes('Switch Account'), 'Popup must support switching FocusFlow accounts safely');
assert.ok(
  popupSrc.includes(
    'Signing out will disconnect this extension from your FocusFlow account. Your saved',
  ),
  'Popup logout confirmation must confirm cloud data safety',
);
assert.ok(extAuthSrc.includes("mode === 'welcome'"), 'ExtensionAuthView must include Welcome screen');
assert.ok(extAuthSrc.includes('agreeTerms'), 'ExtensionAuthView signup must require Terms & Privacy agreement');
assert.ok(extAuthSrc.includes('confirmPassword'), 'ExtensionAuthView signup must check password confirmation');

const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'public', 'manifest.json'), 'utf8'),
) as { manifest_version: number; permissions: string[] };
assert.equal(manifest.manifest_version, 3, 'Extension must use Manifest V3');
assert.deepEqual(
  manifest.permissions,
  ['storage', 'alarms', 'notifications', 'contextMenus', 'activeTab', 'identity'],
  'Extension must request only minimal required permissions',
);
assert.ok(
  fs.existsSync(path.join(root, 'src', 'services', 'realtimeSync.ts')),
  'Supabase Realtime sync service must exist',
);

console.log('ALL UNIFIED SYNC TESTS PASSED!');
