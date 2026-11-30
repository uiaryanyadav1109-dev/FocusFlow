import type { SessionRecord, Tag } from '../types';

// Deterministic PRNG so the sample data looks the same for everyone.
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SLOTS = [
  { hour: 9, ratio: [0.88, 1.0], done: 0.85, maxNudges: 2 },
  { hour: 14, ratio: [0.7, 0.9], done: 0.62, maxNudges: 4 },
  { hour: 20, ratio: [0.5, 0.78], done: 0.42, maxNudges: 4 },
];
const TAG_POOL: Tag[] = ['Study', 'Study', 'Deep Work', 'Deep Work', 'Writing', 'Research', 'Admin'];
const PLANNED = [25, 25, 50, 50, 15, 90];
const GOALS: Record<Tag, string[]> = {
  Study: ['Operating Systems notes, ch. 3', 'Revise linear algebra problem set', 'Flashcards: networking'],
  'Deep Work': ['Refactor the billing module', 'Draft system design doc', 'Ship the onboarding flow'],
  Writing: ['Outline essay on urban planning', 'Rewrite intro section', 'Weekly newsletter draft'],
  Research: ['Read 3 papers on caching', 'Compare vector DB options', 'Literature scan: sleep & memory'],
  Admin: ['Clear inbox to zero', 'File expense reports', 'Plan next week'],
};

export function makeMockHistory(now = Date.now()): SessionRecord[] {
  const r = rng(2026);
  const out: SessionRecord[] = [];
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  for (let ago = 13; ago >= 1; ago--) {
    const day = new Date(base);
    day.setDate(day.getDate() - ago);
    const dow = day.getDay();
    const weekend = dow === 0 || dow === 6;
    const count = weekend ? (r() < 0.5 ? 1 : 0) : 1 + Math.floor(r() * 3);
    for (let i = 0; i < count; i++) {
      const pick = r();
      const slot = pick < 0.4 ? SLOTS[0] : pick < 0.75 ? SLOTS[1] : SLOTS[2];
      const tag = TAG_POOL[Math.floor(r() * TAG_POOL.length)];
      const goals = GOALS[tag];
      const planned = PLANNED[Math.floor(r() * PLANNED.length)] * 60_000;
      const ratio = slot.ratio[0] + r() * (slot.ratio[1] - slot.ratio[0]);
      const focusedMs = Math.round(planned * ratio);
      const startedAt = day.getTime() + slot.hour * 3_600_000 + Math.floor(r() * 30) * 60_000;
      const shown = Math.floor(r() * slot.maxNudges) + (r() < 0.3 ? 1 : 0);
      const heeded = Math.floor(shown * (0.4 + r() * 0.5));
      out.push({
        id: `mock-${ago}-${i}`,
        goal: goals[Math.floor(r() * goals.length)],
        tag,
        sensitivity: 'moderate',
        startedAt,
        endedAt: startedAt + focusedMs + 60_000,
        plannedMs: planned,
        focusedMs,
        completed: r() < slot.done,
        nudgesShown: shown,
        nudgesHeeded: heeded,
        savedMs: heeded * 5 * 60_000,
      });
    }
  }
  return out;
}
