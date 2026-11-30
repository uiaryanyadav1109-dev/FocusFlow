import { repo } from './repository';
import { matchRule, normalizeDomain } from './domains';
import { BREAK_MS, MIN, remainingMs } from './time';
import type { CheckResult, Msg, Reply, Session, SessionRecord } from './types';

/** Rough, labelled-as-estimate value of a heeded nudge. */
export const SAVED_PER_NUDGE_MS = 5 * MIN;

const COOLDOWN = { gentle: 180_000, moderate: 20_000, strict: 20_000 } as const;

const hasChrome = () => typeof chrome !== 'undefined' && !!chrome.runtime?.id;

function setAlarm(name: string, when: number) {
  if (hasChrome() && chrome.alarms) chrome.alarms.create(name, { when: Math.max(when, Date.now() + 1000) });
}
function clearAlarm(name: string) {
  if (hasChrome() && chrome.alarms) void chrome.alarms.clear(name);
}

async function notify(title: string, message: string) {
  if (!hasChrome() || !chrome.notifications) return;
  const s = await repo.getSettings();
  if (!s.notifications) return;
  chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon128.png', title, message });
}

async function pingTabs() {
  if (!hasChrome() || !chrome.tabs) return;
  try {
    const tabs = await chrome.tabs.query({ active: true });
    for (const t of tabs) {
      if (t.id != null) chrome.tabs.sendMessage(t.id, { type: 'RECHECK' }).catch(() => {});
    }
  } catch {
    /* tabs without our content script */
  }
}

const err = (error: string): Reply => ({ ok: false, error });

async function resumeInner(s: Session) {
  const now = Date.now();
  s.status = 'active';
  s.endsAt = now + s.remainingMs;
  await repo.setSession(s);
  clearAlarm('break-end');
  setAlarm('session-end', s.endsAt);
  await pingTabs();
}

async function breakInner(s: Session) {
  const now = Date.now();
  s.remainingMs = remainingMs(s, now);
  s.status = 'break';
  s.breakEndsAt = now + BREAK_MS;
  await repo.setSession(s);
  clearAlarm('session-end');
  setAlarm('break-end', s.breakEndsAt);
}

async function finalize(s: Session, completed: boolean) {
  const now = Date.now();
  const left = remainingMs(s, now);
  const focusedMs = Math.min(s.plannedMs, Math.max(0, s.plannedMs - left));
  const rec: SessionRecord = {
    id: s.id,
    goal: s.goal,
    tag: s.tag,
    sensitivity: s.sensitivity,
    mode: s.mode,
    startedAt: s.startedAt,
    endedAt: now,
    plannedMs: s.plannedMs,
    focusedMs,
    completed,
    nudgesShown: s.nudgesShown,
    nudgesHeeded: s.nudgesHeeded,
    savedMs: s.savedMs,
    tasks: s.tasks,
    scratchpad: s.scratchpad,
  };
  await repo.addRecord(rec);
  await repo.setSession(null);
  clearAlarm('session-end');
  clearAlarm('break-end');
}

/** Moves expired timers forward. Safe to call any time, from any context. */
export async function reconcile() {
  const s = await repo.getSession();
  if (!s) return;
  const now = Date.now();
  if (s.status === 'active' && s.endsAt <= now) {
    s.status = 'reflect';
    s.remainingMs = 0;
    await repo.setSession(s);
    clearAlarm('session-end');
    await notify("Time's up", `Did you finish: ${s.goal}?`);
  } else if (s.status === 'break' && s.breakEndsAt <= now) {
    await resumeInner(s);
    await notify('Break over', `Back to: ${s.goal}`);
  }
}

async function check(hostname: string, simulate: boolean): Promise<CheckResult> {
  const s = await repo.getSession();
  if (!s) return { show: false, reason: 'no-session' };
  if (s.status !== 'active') return { show: false, reason: 'not-active' };
  const settings = await repo.getSettings();
  const rule = matchRule(settings.rules, hostname);
  if (!rule) return { show: false, reason: 'not-watched' };
  const now = Date.now();
  const wl = s.whitelist.find((w) => w.domain === rule.domain && w.until > now);
  if (wl) return { show: false, reason: 'whitelisted', until: wl.until };
  const last = s.lastNudge[rule.domain] ?? 0;
  if (!simulate && now - last < COOLDOWN[s.sensitivity]) return { show: false, reason: 'cooldown' };
  s.lastNudge[rule.domain] = now;
  s.nudgesShown += 1;
  s.whitelist = s.whitelist.filter((w) => w.until > now);
  await repo.setSession(s);
  return {
    show: true,
    payload: {
      domain: rule.domain,
      goal: s.goal,
      sensitivity: s.sensitivity,
      strictCooldownSec: settings.strictCooldownSec,
      whitelistMinutes: settings.whitelistMinutes,
    },
  };
}

export async function handleMessage(msg: Msg, ctx: { tabId?: number } = {}): Promise<Reply> {
  try {
    await reconcile();
    switch (msg.type) {
      case 'START': {
        if (await repo.getSession()) return err('A session is already running.');
        const goal = msg.goal.trim();
        if (!goal) return err('Add an objective first.');
        const minutes = Math.min(240, Math.max(1, Math.round(msg.minutes)));
        const now = Date.now();
        const plannedMs = minutes * MIN;
        const s: Session = {
          id: crypto.randomUUID(),
          goal,
          tag: msg.tag,
          sensitivity: msg.sensitivity,
          mode: msg.mode,
          plannedMs,
          startedAt: now,
          status: 'active',
          endsAt: now + plannedMs,
          remainingMs: plannedMs,
          breakEndsAt: 0,
          nudgesShown: 0,
          nudgesHeeded: 0,
          savedMs: 0,
          whitelist: [],
          lastNudge: {},
          tasks: msg.tasks ?? [],
          scratchpad: '',
        };
        await repo.setSession(s);
        setAlarm('session-end', s.endsAt);
        await pingTabs();
        return { ok: true };
      }
      case 'PAUSE': {
        const s = await repo.getSession();
        if (!s || s.status !== 'active') return err('Nothing to pause.');
        s.remainingMs = remainingMs(s, Date.now());
        s.status = 'paused';
        await repo.setSession(s);
        clearAlarm('session-end');
        return { ok: true };
      }
      case 'RESUME': {
        const s = await repo.getSession();
        if (!s || (s.status !== 'paused' && s.status !== 'break')) return err('Nothing to resume.');
        await resumeInner(s);
        return { ok: true };
      }
      case 'BREAK': {
        const s = await repo.getSession();
        if (!s || s.status !== 'active') return err('Breaks start from an active session.');
        await breakInner(s);
        return { ok: true };
      }
      case 'COMPLETE': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        await finalize(s, true);
        return { ok: true };
      }
      case 'END': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        await finalize(s, msg.finished);
        return { ok: true };
      }
      case 'CHECK':
        return { ok: true, result: await check(msg.hostname, !!msg.simulate) };
      case 'CHOICE': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        if (msg.choice === 'back') {
          s.nudgesHeeded += 1;
          s.savedMs += SAVED_PER_NUDGE_MS;
          await repo.setSession(s);
          if (ctx.tabId != null && hasChrome() && chrome.tabs) {
            try {
              await chrome.tabs.update(ctx.tabId, { url: 'chrome://newtab/' });
            } catch {
              /* tab closed */
            }
          }
        } else if (msg.choice === 'relevant') {
          const settings = await repo.getSettings();
          const domain = normalizeDomain(msg.domain) ?? msg.domain;
          const until = Date.now() + settings.whitelistMinutes * MIN;
          s.whitelist = [...s.whitelist.filter((w) => w.domain !== domain), { domain, until }];
          await repo.setSession(s);
        } else if (s.status === 'active') {
          await breakInner(s);
        }
        return { ok: true };
      }
      case 'UPDATE_TASKS': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        s.tasks = msg.tasks;
        await repo.setSession(s);
        return { ok: true };
      }
      case 'UPDATE_SCRATCHPAD': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        s.scratchpad = msg.text;
        await repo.setSession(s);
        return { ok: true };
      }
      case 'RECONCILE':
        return { ok: true };
    }
  } catch (e) {
    return err(e instanceof Error ? e.message : String(e));
  }
}
