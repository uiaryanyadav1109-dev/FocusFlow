import assert from 'node:assert/strict';
import { MemoryKV, setKV } from '../src/shared/storage';
import { handleMessage } from '../src/shared/engine';
import { repo } from '../src/shared/repository';
import { DAY, insight, startOfDay, summarize } from '../src/shared/analytics';
import { matchRule, normalizeDomain, DEFAULT_RULES } from '../src/shared/domains';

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

// domains
assert.equal(normalizeDomain('https://www.YouTube.com/watch?v=1'), 'youtube.com');
assert.equal(normalizeDomain('not a domain'), null);
assert.equal(matchRule(DEFAULT_RULES, 'm.youtube.com')?.domain, 'youtube.com');
assert.equal(matchRule(DEFAULT_RULES, 'notyoutube.com'), null);
assert.equal(matchRule(DEFAULT_RULES, 'cnn.com'), null); // disabled by default

// seeded analytics
const seeded = await repo.getHistory();
assert.ok(seeded.length > 15, 'mock history seeded');
const week = summarize(seeded, startOfDay(Date.now()) - 6 * DAY);
assert.ok(week.focusedMs > 0 && week.completionRate > 0);
assert.match(insight(seeded), /morning/);

// no session -> no nudge
assert.deepEqual(await check('youtube.com'), { show: false, reason: 'no-session' });

// start a session
await ok({ type: 'START', goal: 'Finish OS notes', tag: 'Study', minutes: 25, sensitivity: 'moderate' });
assert.equal((await handleMessage({ type: 'START', goal: 'x', tag: 'Study', minutes: 5, sensitivity: 'gentle' })).ok, false);

// nudge fires for watched site, not for others
const n1 = await check('www.youtube.com');
assert.ok(n1.show && n1.payload.goal === 'Finish OS notes' && n1.payload.domain === 'youtube.com');
assert.deepEqual(await check('github.com'), { show: false, reason: 'not-watched' });
// repeat within cooldown is quiet, simulate bypasses it
assert.equal((await check('youtube.com')).show, false);
assert.equal((await check('youtube.com', true)).show, true);

// "relevant" whitelists
await ok({ type: 'CHOICE', choice: 'relevant', domain: 'youtube.com' });
const wl = await check('youtube.com', true);
assert.ok(!wl.show && wl.reason === 'whitelisted');

// "back" is logged
await check('reddit.com', true);
await ok({ type: 'CHOICE', choice: 'back', domain: 'reddit.com' });
let s = (await repo.getSession())!;
assert.equal(s.nudgesHeeded, 1);
assert.equal(s.nudgesShown, 3);

// break pauses the timer, resume restores it
await ok({ type: 'BREAK' });
s = (await repo.getSession())!;
assert.equal(s.status, 'break');
assert.ok(s.remainingMs > 24 * 60_000);
assert.equal((await check('twitch.tv', true)).show, false); // no nudges on break
await ok({ type: 'RESUME' });
assert.equal((await repo.getSession())!.status, 'active');

// pause/resume
await ok({ type: 'PAUSE' });
assert.equal((await repo.getSession())!.status, 'paused');
await ok({ type: 'RESUME' });

// complete -> record saved, session cleared, analytics updated
const before = (await repo.getHistory()).length;
await ok({ type: 'COMPLETE' });
assert.equal(await repo.getSession(), null);
const after = await repo.getHistory();
assert.equal(after.length, before + 1);
const rec = after[after.length - 1];
assert.ok(rec.completed && rec.nudgesHeeded === 1 && rec.nudgesShown === 3 && rec.goal === 'Finish OS notes');
assert.equal(summarize(after, startOfDay(Date.now())).sessions, 1);

// timer expiry -> reflect -> end early with reflection
await ok({ type: 'START', goal: 'Quick one', tag: 'Admin', minutes: 1, sensitivity: 'strict' });
const sess = (await repo.getSession())!;
sess.endsAt = Date.now() - 1000;
await repo.setSession(sess);
await ok({ type: 'RECONCILE' });
assert.equal((await repo.getSession())!.status, 'reflect');
await ok({ type: 'END', finished: false });
const last = (await repo.getHistory()).at(-1)!;
assert.ok(!last.completed && last.focusedMs === 60_000);

// clearing sample data keeps real sessions
await repo.clearSampleData();
const real = await repo.getHistory();
assert.equal(real.length, 2);

console.log('engine tests passed');
