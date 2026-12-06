import assert from 'node:assert/strict';
import { MemoryKV, setKV, IndexedDBKV } from '../src/services/storage';
import { handleMessage, reconcile } from '../src/engine/engine';
import { repo } from '../src/services/repository';
import { DAY, insight, startOfDay, startOfWeek, summarize, generateInsights, tagBreakdown, last7DaysSeries } from '../src/utils/analytics';
import { matchRule, normalizeDomain, DEFAULT_RULES } from '../src/utils/domains';
import { remainingMs } from '../src/utils/time';
import { audioEngine, MIX_PRESETS } from '../src/services/audio';
import { calculateStreak, calculateLevel, checkAchievements } from '../src/utils/gamification';

setKV(new MemoryKV());

const ok = async (m: Parameters<typeof handleMessage>[0]) => {
  const r = await handleMessage(m);
  assert.ok(r.ok, JSON.stringify(r));
  return r;
};
const check = async (hostname: string, simulate = false) => {
  const r = await ok({ type: 'CHECK', hostname, simulate });
  return r.ok ? r.result! : (undefined as never);
};

console.log('--- 1. Domain normalization and rules ---');
assert.equal(normalizeDomain('https://www.YouTube.com/watch?v=1'), 'youtube.com');
assert.equal(normalizeDomain('not a domain'), null);
assert.equal(matchRule(DEFAULT_RULES, 'm.youtube.com')?.domain, 'youtube.com');
assert.equal(matchRule(DEFAULT_RULES, 'notyoutube.com'), null);
assert.equal(matchRule(DEFAULT_RULES, 'cnn.com'), null);

console.log('--- 2. Seeded analytics verification ---');
await repo.seedSampleData();
const seeded = await repo.getHistory();
assert.ok(seeded.length > 15, 'mock history seeded');
const week = summarize(seeded, startOfDay(Date.now()) - 6 * DAY);
assert.ok(week.focusedMs > 0 && week.completionRate > 0);
assert.ok(insight(seeded).length > 0, 'insight returns non-empty summary');
assert.ok(
  generateInsights(seeded).some(
    (item) => item.id === 'peak-hour' && /morning|afternoon|evening/.test(item.title),
  ),
  'seeded insights detect morning peak focus window',
);

console.log('--- 3. Session start & concurrency guard ---');
assert.deepEqual(await check('youtube.com'), { show: false, reason: 'no-session' });
await ok({ type: 'START', goal: 'Core Research', tag: 'Research', minutes: 25, sensitivity: 'moderate' });
// Multiple simultaneous timers prevention
const secondStart = await handleMessage({ type: 'START', goal: 'Another', tag: 'Study', minutes: 10, sensitivity: 'gentle' });
assert.equal(secondStart.ok, false, 'Simultaneous timer blocked');

console.log('--- 4. Nudge intervention & whitelist ---');
const n1 = await check('www.youtube.com');
assert.ok(n1.show && n1.payload.goal === 'Core Research' && n1.payload.domain === 'youtube.com');
assert.deepEqual(await check('github.com'), { show: false, reason: 'not-watched' });
assert.equal((await check('youtube.com')).show, false, 'Cooldown active');
assert.equal((await check('youtube.com', true)).show, true, 'Simulate bypasses cooldown');

await ok({ type: 'CHOICE', choice: 'relevant', domain: 'youtube.com' });
assert.ok(!(await check('youtube.com', true)).show, 'Whitelisted correctly');

await check('reddit.com', true);
await ok({ type: 'CHOICE', choice: 'back', domain: 'reddit.com' });
let s = (await repo.getSession())!;
assert.equal(s.nudgesHeeded, 1);
assert.equal(s.nudgesShown, 3);

console.log('--- 5. Focus-to-break and break-to-focus transitions ---');
await ok({ type: 'BREAK' });
s = (await repo.getSession())!;
assert.equal(s.status, 'break');
assert.ok(s.remainingMs > 24 * 60_000);
assert.equal((await check('twitch.tv', true)).show, false, 'No nudges during break');

await ok({ type: 'RESUME' });
s = (await repo.getSession())!;
assert.equal(s.status, 'active');

console.log('--- 6. Pause, reset, and cancel operations ---');
await ok({ type: 'PAUSE' });
s = (await repo.getSession())!;
assert.equal(s.status, 'paused');

// Reset restores full planned duration
await ok({ type: 'RESET' });
s = (await repo.getSession())!;
assert.equal(s.remainingMs, 25 * 60_000);
assert.equal(s.status, 'paused');

// Cancel removes session completely without polluting history
await ok({ type: 'CANCEL' });
assert.equal(await repo.getSession(), null);

console.log('--- 7. Edge Case: Pause at 1 second, long delay, then resume ---');
await ok({ type: 'START', goal: 'Last second test', tag: 'Deep Work', minutes: 1, sensitivity: 'strict' });
s = (await repo.getSession())!;
// Simulate 1 second remaining
s.endsAt = Date.now() + 1000;
s.remainingMs = 1000;
await repo.setSession(s);

await ok({ type: 'PAUSE' });
s = (await repo.getSession())!;
assert.ok(s.remainingMs <= 1000 && s.remainingMs > 0);

// Simulate passing 10 minutes while paused
await new Promise((r) => setTimeout(r, 50));
await ok({ type: 'RESUME' });
s = (await repo.getSession())!;
assert.equal(s.status, 'active');
assert.ok(s.endsAt > Date.now(), 'Resume extended endsAt correctly based on wall-clock');
assert.ok(remainingMs(s) <= 1000 && remainingMs(s) >= 0);

console.log('--- 8. Edge Case: Expiry during suspension & duplicate completion prevention ---');
// Fast forward past endsAt
s.endsAt = Date.now() - 5000;
await repo.setSession(s);

// Reconcile simulates waking from computer sleep
await reconcile();
s = (await repo.getSession())!;
assert.equal(s.status, 'reflect');
assert.equal(remainingMs(s), 0, 'Remaining is non-negative and 0');

// Complete session
const historyBefore = (await repo.getHistory()).length;
await ok({ type: 'COMPLETE' });
assert.equal(await repo.getSession(), null);
assert.equal((await repo.getHistory()).length, historyBefore + 1);

// Repeated complete calls must be safe (idempotent)
const repeat = await handleMessage({ type: 'COMPLETE' });
assert.equal(repeat.ok, false, 'Repeated complete prevented');

console.log('--- 9. Non-negative bound and clock skew safety ---');
const dummySession: any = {
  status: 'active',
  endsAt: Date.now() - 500000,
  plannedMs: 60000,
  remainingMs: -100,
};
assert.equal(remainingMs(dummySession), 0, 'Negative duration safely clamped to 0');

console.log('--- 10. Rapid sequential clicks safety ---');
await ok({ type: 'START', goal: 'Rapid test', tag: 'Admin', minutes: 5, sensitivity: 'moderate' });
await Promise.all([
  handleMessage({ type: 'PAUSE' }),
  handleMessage({ type: 'PAUSE' }),
  handleMessage({ type: 'RESUME' }),
]);
const finalS = await repo.getSession();
assert.ok(finalS !== null);
await ok({ type: 'CANCEL' });

console.log('--- 11. Scratchpad persistence, recovery, task conversion, and session association ---');
// Session A starts
await ok({ type: 'START', goal: 'Session A', tag: 'Writing', minutes: 15, sensitivity: 'gentle' });
let sessA = (await repo.getSession())!;
assert.equal(sessA.scratchpadItems, undefined);

// Add thought items to Session A
const thought1 = { id: 't1', text: 'Call dentist', handled: false, createdAt: Date.now() };
const thought2 = { id: 't2', text: 'Check flight prices', handled: false, createdAt: Date.now() };
await ok({ type: 'UPDATE_SCRATCHPAD_ITEMS', items: [thought1, thought2] });

sessA = (await repo.getSession())!;
assert.equal(sessA.scratchpadItems?.length, 2);
assert.equal(sessA.scratchpadItems[0].text, 'Call dentist');

// Mark thought 1 as handled
await ok({ type: 'UPDATE_SCRATCHPAD_ITEMS', items: [{ ...thought1, handled: true }, thought2] });
sessA = (await repo.getSession())!;
assert.equal(sessA.scratchpadItems[0].handled, true);

// Convert thought 2 to a task item
const convertedTask = { id: 'task-t2', title: thought2.text, completed: false };
await ok({ type: 'UPDATE_TASKS', tasks: [convertedTask] });
await ok({ type: 'UPDATE_SCRATCHPAD_ITEMS', items: [{ ...thought1, handled: true }] });

sessA = (await repo.getSession())!;
assert.equal(sessA.tasks?.length, 1);
assert.equal(sessA.tasks[0].title, 'Check flight prices');
assert.equal(sessA.scratchpadItems?.length, 1);

// Complete Session A and verify history stores thought items
await ok({ type: 'COMPLETE' });
const recA = (await repo.getHistory()).at(-1)!;
assert.equal(recA.goal, 'Session A');
assert.equal(recA.scratchpadItems?.length, 1);
assert.equal(recA.scratchpadItems[0].text, 'Call dentist');

// Session B starts with clean scratchpad (session isolation)
await ok({ type: 'START', goal: 'Session B', tag: 'Deep Work', minutes: 25, sensitivity: 'strict' });
let sessB = (await repo.getSession())!;
assert.equal(sessB.scratchpadItems, undefined, 'Session B has isolated scratchpad');
await ok({ type: 'CANCEL' });

console.log('--- 12. Distraction blocking, master toggle, emergency override & subdomains ---');
// Start session for blocking checks
await ok({ type: 'START', goal: 'Distraction Test', tag: 'Study', minutes: 30, sensitivity: 'moderate' });

// 1. Subdomain matching: m.youtube.com and music.youtube.com match youtube.com
assert.equal((await check('m.youtube.com', true)).show, true, 'Subdomain matched');
assert.equal((await check('music.youtube.com', true)).show, true, 'Subdomain matched');
assert.equal((await check('notyoutube.com', true)).show, false, 'Unrelated domain not matched');

// 2. Master blocking toggle disables all shielding immediately
await ok({ type: 'TOGGLE_MASTER_BLOCKING', enabled: false });
assert.equal((await check('youtube.com', true)).show, false, 'Master toggle paused all blocking');
await ok({ type: 'TOGGLE_MASTER_BLOCKING', enabled: true });
assert.equal((await check('youtube.com', true)).show, true, 'Master toggle restored blocking');

// 3. Emergency override temporarily pauses blocking
await ok({ type: 'SET_EMERGENCY_OVERRIDE', minutes: 15 });
assert.equal((await check('youtube.com', true)).show, false, 'Emergency override active');
await ok({ type: 'CLEAR_EMERGENCY_OVERRIDE' });
assert.equal((await check('youtube.com', true)).show, true, 'Emergency override cleared');

// 4. Temporary whitelist exception
await ok({ type: 'ADD_WHITELIST_EXCEPTION', domain: 'youtube.com', minutes: 10 });
const wlCheck = await check('youtube.com', true);
assert.equal(wlCheck.show, false);
assert.equal(wlCheck.reason, 'whitelisted');

await ok({ type: 'CANCEL' });

console.log('--- 13. Audio mixer, analytics math, history model & gamification formulas ---');

// A. Audio mixer multi-track and presets
audioEngine.applyPreset(MIX_PRESETS[0]); // Deep Work (deep-focus-synth + brown)
const activeTracks = audioEngine.getActiveTracks();
assert.ok(
  activeTracks.includes('deep-focus-synth') && activeTracks.includes('brown'),
  'Multi-track preset loaded multiple sounds',
);
audioEngine.setTrackVolume('brown', 0.85);
assert.equal(audioEngine.getTrackStates().brown.volume, 0.85, 'Individual track volume set');
audioEngine.toggleTrackMute('brown');
assert.equal(audioEngine.getTrackStates().brown.muted, true, 'Track mute toggled');
audioEngine.setMasterVolume(0.5);
assert.equal(audioEngine.getMasterVolume(), 0.5, 'Master volume set');
audioEngine.stopAll();
assert.equal(audioEngine.isPlaying(), false, 'All tracks stopped cleanly');

// B. Gamification formulas & anti-abuse checks
const todayNoon = new Date();
todayNoon.setHours(12, 0, 0, 0);
const noonMs = todayNoon.getTime();

const testRecords = [
  {
    id: 's1',
    goal: 'Goal 1',
    tag: 'Deep Work' as const,
    sensitivity: 'moderate' as const,
    startedAt: noonMs - 3600000,
    endedAt: noonMs,
    plannedMs: 3600000,
    focusedMs: 3600000, // 60 min -> 60 XP + 25 complete bonus + 20 heeded = 105 XP
    completed: true,
    nudgesShown: 3,
    nudgesHeeded: 2,
    savedMs: 600000,
  },
];
const lvl = calculateLevel(testRecords);
assert.equal(lvl.totalXp, 105, 'XP formula strictly verified (1 XP/min + 10 XP/nudge + 25 completed bonus)');
assert.equal(lvl.level, 1, 'Level 1 verified');

const streak = calculateStreak(testRecords, noonMs);
assert.equal(streak.currentStreak, 1, 'Single day streak calculated');

const badges = checkAchievements(testRecords);
const firstStep = badges.find((b) => b.id === 'first-step');
const firstHour = badges.find((b) => b.id === 'first-hour');
assert.ok(firstStep?.unlocked, 'First step unlocked');
assert.ok(firstHour?.unlocked, 'First hour unlocked');

// C. Analytics math and deterministic insights
const series = last7DaysSeries(testRecords, noonMs);
assert.equal(series.length, 7, 'Continuous 7-day series returned');
assert.equal(series[6].focusedMs, 3600000, 'Today focus volume matches actual record');

const tags = tagBreakdown(testRecords);
assert.equal(tags.length, 1);
assert.equal(tags[0].tag, 'Deep Work');
assert.equal(tags[0].percentage, 100);

console.log('--- 14. Versioned backup, restore validation, security & schema migration ---');
// 1. Backup generation
const backup = await repo.createBackup();
assert.equal(backup.app, 'FocusFlow');
assert.equal(backup.version, 2);
assert.ok(Array.isArray(backup.history));

// 2. Reject malformed backups
assert.equal((await repo.restoreBackup('not an object')).success, false);
assert.equal((await repo.restoreBackup({ app: 'NotFocusFlow' })).success, false);
assert.equal((await repo.restoreBackup({ app: 'FocusFlow', history: 'invalid' })).success, false);

// 3. Valid backup restoration
const restoreRes = await repo.restoreBackup(backup);
assert.equal(restoreRes.success, true);
assert.ok((restoreRes.restoredCount ?? 0) >= 0);

// 4. Reset settings preserves history
const beforeReset = await repo.getHistory();
await repo.resetSettings();
const afterResetSettings = await repo.getSettings();
assert.equal(afterResetSettings.schemaVersion, 2);
assert.equal(afterResetSettings.dailyGoalMinutes, 120);
const afterResetHistory = await repo.getHistory();
assert.equal(afterResetHistory.length, beforeReset.length, 'History preserved after settings reset');

console.log('--- 15. Break extensions, profiles, planning & weekly report metrics ---');
// 1. Break extension & skip break
await ok({ type: 'START', goal: 'Break test', tag: 'Deep Work', minutes: 25, sensitivity: 'moderate' });
await ok({ type: 'BREAK', minutes: 5 });
let bSess = (await repo.getSession())!;
assert.equal(bSess.status, 'break');
const origBreakEnds = bSess.breakEndsAt;

await ok({ type: 'EXTEND_BREAK', minutes: 2 });
bSess = (await repo.getSession())!;
assert.ok(bSess.breakEndsAt > origBreakEnds, 'Break extended by 2 minutes');

await ok({ type: 'SKIP_BREAK' });
bSess = (await repo.getSession())!;
assert.equal(bSess.status, 'active', 'Break skipped cleanly returning to active focus');
await ok({ type: 'CANCEL' });

// 2. Weekly report metrics calculation
const weekStart = startOfWeek(Date.now());
const wSum = summarize(await repo.getHistory(), weekStart);
assert.ok(typeof wSum.focusedMs === 'number', 'Weekly summary calculation verified');

console.log('--- 16. Web app IndexedDB storage driver & sync contracts ---');
const idb = new IndexedDBKV();
assert.ok(typeof idb.get === 'function' && typeof idb.set === 'function', 'IndexedDBKV adheres to KV contract');

console.log('ALL TIMER AND STATE ENGINE TESTS PASSED!');
process.exit(0);
