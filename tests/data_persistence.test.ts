import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MemoryKV, setKV } from '../src/services/storage';
import { repo } from '../src/services/repository';
import type { SessionRecord, TaskItem, XPTransaction } from '../src/types';

setKV(new MemoryKV());

console.log('--- 1. Soft-Delete Trash & Recovery tests ---');
const t1: TaskItem = { id: 'task-keep', title: 'Keep Task', completed: false, createdAt: 1000 };
const t2: TaskItem = { id: 'task-trash', title: 'Accidentally Deleted', completed: false, createdAt: 2000 };

await repo.saveTasks([t1, t2]);
assert.equal((await repo.getTasks()).length, 2);

// Delete t2 by saving only [t1]
await repo.saveTasks([t1]);
assert.equal((await repo.getTasks()).length, 1, 'Deleted task removed from active tasks');
const trash = await repo.getTrashedTasks();
assert.equal(trash.length, 1, 'Deleted task archived in Trash');
assert.equal(trash[0].id, 'task-trash');
assert.ok(trash[0].deletedAt > 0, 'Trash item records deletedAt timestamp');

// Restore from Trash
const restored = await repo.restoreTrashedTask('task-trash');
assert.equal(restored, true, 'restoreTrashedTask returns true');
const afterRestore = await repo.getTasks();
assert.equal(afterRestore.length, 2, 'Restored task reappears in active tasks');
assert.equal((await repo.getTrashedTasks()).length, 0, 'Restored task removed from Trash');

// Permanent delete from Trash
await repo.saveTasks([t1]);
assert.equal((await repo.getTrashedTasks()).length, 1);
await repo.permanentlyDeleteTrashedTask('task-trash');
assert.equal((await repo.getTrashedTasks()).length, 0, 'Permanent delete removes item from Trash');

console.log('--- 2. Unlimited History & XP Retention tests ---');
const bulkSessions: SessionRecord[] = [];
for (let i = 0; i < 1050; i += 1) {
  bulkSessions.push({
    id: `hist-${i}`,
    goal: `Session ${i}`,
    tag: 'Deep Work',
    sensitivity: 'moderate',
    startedAt: 1000 + i,
    endedAt: 2000 + i,
    plannedMs: 1500_000,
    focusedMs: 1500_000,
    completed: true,
    nudgesShown: 0,
    nudgesHeeded: 0,
    savedMs: 0,
  });
}
await repo.importHistory(bulkSessions);
assert.equal((await repo.getHistory()).length, 1050, 'History must retain >1000 sessions without silent truncation');

const tx: XPTransaction = {
  id: 'xp-test-1',
  timestamp: Date.now(),
  amount: 50,
  reason: 'Session complete',
};
await repo.recordXPTransaction(tx);
assert.equal((await repo.getXPTransactions()).length, 1);

console.log('--- 3. Logout & Data-Safety Contract checks ---');
const root = process.cwd();
const supaSrc = fs.readFileSync(path.join(root, 'src', 'services', 'supabase.ts'), 'utf8');
assert.ok(supaSrc.includes('hasPendingLocal'), 'signOut must preserve unsynchronized offline changes');
assert.ok(supaSrc.includes('snapshotOfflineWorkspace(prevUserId)'), 'signOut must snapshot pending local changes per user');

const acctSrc = fs.readFileSync(path.join(root, 'src', 'components', 'auth', 'AccountManager.tsx'), 'utf8');
assert.ok(
  acctSrc.includes('Your FocusFlow data is saved to your account. Signing out will not delete your'),
  'AccountManager must display explicit logout data-safety message',
);

console.log('ALL DATA PERSISTENCE & RECOVERY TESTS PASSED!');
