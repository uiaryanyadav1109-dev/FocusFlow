import { repo } from '../services/repository';
import { matchRule, normalizeDomain, isWithinSchedule } from '../utils/domains';
import { MIN, remainingMs } from '../utils/time';
import { audioEngine } from '../services/audio';
import { notificationService } from '../services/notification';
import type { CheckResult, Msg, Reply, Session, SessionRecord, Rule } from '../types';

/** Rough, labelled-as-estimate value of a heeded nudge. */
export const SAVED_PER_NUDGE_MS = 5 * MIN;

const COOLDOWN = { gentle: 180_000, moderate: 20_000, strict: 20_000 } as const;

const hasChrome = () => typeof chrome !== 'undefined' && !!chrome.runtime?.id;

function setAlarm(name: string, when: number) {
  if (hasChrome() && chrome.alarms) {
    chrome.alarms.create(name, { when: Math.max(when, Date.now() + 1000) });
  }
}

function clearAlarm(name: string) {
  if (hasChrome() && chrome.alarms) {
    void chrome.alarms.clear(name);
  }
}

async function notify(title: string, message: string, eventType?: any) {
  await notificationService.send(title, message, eventType);
}

async function pingTabs() {
  if (!hasChrome() || !chrome.tabs) return;
  try {
    const tabs = await chrome.tabs.query({ active: true });
    for (const t of tabs) {
      if (t.id != null) chrome.tabs.sendMessage(t.id, { type: 'RECHECK' }).catch(() => {});
    }
  } catch {
    /* tabs without content script */
  }
}

const err = (error: string): Reply => ({ ok: false, error });

/**
 * Resumes an active focus session safely from paused or break status.
 */
async function resumeInner(s: Session) {
  const now = Date.now();
  const safeRemaining = Math.max(0, Math.min(s.plannedMs, s.remainingMs));
  s.status = 'active';
  s.endsAt = now + safeRemaining;
  s.remainingMs = safeRemaining;
  s.breakEndsAt = 0;
  await repo.setSession(s);
  clearAlarm('break-end');
  setAlarm('session-end', s.endsAt);
  await pingTabs();
}

/**
 * Transitions active session into a timed break.
 */
async function breakInner(s: Session, minutes = 5) {
  const now = Date.now();
  const left = remainingMs(s, now);
  s.remainingMs = Math.max(0, left);
  s.status = 'break';
  const durationMs = Math.max(1, Math.min(30, minutes)) * MIN;
  s.breakEndsAt = now + durationMs;
  await repo.setSession(s);
  clearAlarm('session-end');
  setAlarm('break-end', s.breakEndsAt);
  await notify('Break started', `Take a stretch and rest your eyes for ${minutes} minutes.`, 'breakStart');
}

/**
 * Finalizes session atomically to prevent duplicate completion records.
 */
async function finalize(s: Session, completed: boolean) {
  if (s.finalizedAt) return;
  s.finalizedAt = Date.now();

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
    scratchpadItems: s.scratchpadItems,
  };

  await repo.addRecord(rec);
  await repo.setSession(null);
  clearAlarm('session-end');
  clearAlarm('break-end');

  const settings = await repo.getSettings();
  if (settings.soundEnabled !== false) {
    audioEngine.playChime();
  }
}

/**
 * Cancels the session without saving it to history.
 */
async function cancelSession(_s: Session) {
  clearAlarm('session-end');
  clearAlarm('break-end');
  await repo.setSession(null);
  await pingTabs();
}

/**
 * Resets the current session back to full planned time.
 */
async function resetSession(s: Session) {
  const now = Date.now();
  s.status = 'paused';
  s.startedAt = now;
  s.endsAt = now + s.plannedMs;
  s.remainingMs = s.plannedMs;
  s.breakEndsAt = 0;
  clearAlarm('session-end');
  clearAlarm('break-end');
  await repo.setSession(s);
  await pingTabs();
}

/**
 * Reconciles state after browser suspension, tab close, or device sleep.
 */
export async function reconcile() {
  const s = await repo.getSession();
  if (!s || s.finalizedAt) return;
  const now = Date.now();

  if (s.status === 'active' && s.endsAt <= now) {
    s.status = 'reflect';
    s.remainingMs = 0;
    await repo.setSession(s);
    clearAlarm('session-end');
    await notify('Focus session completed', `Great work! Reflect on: ${s.goal}`, 'sessionComplete');
  } else if (s.status === 'break' && s.breakEndsAt <= now) {
    if (s.remainingMs > 0) {
      await resumeInner(s);
      await notify('Break concluded', `Resuming your focus on: ${s.goal}`, 'breakComplete');
    } else {
      s.status = 'reflect';
      s.remainingMs = 0;
      await repo.setSession(s);
      clearAlarm('break-end');
    }
  }
}

/**
 * Evaluates whether a given domain should trigger an intervention.
 */
async function check(hostname: string, simulate: boolean): Promise<CheckResult> {
  const settings = await repo.getSettings();

  // 1. Master enable/disable control
  if (settings.masterBlockingEnabled === false) {
    return { show: false, reason: 'master-disabled' };
  }

  // 2. Emergency Override check
  const now = Date.now();
  if (settings.emergencyOverrideUntil && settings.emergencyOverrideUntil > now) {
    return { show: false, reason: 'emergency-override', until: settings.emergencyOverrideUntil };
  }

  // 3. Global schedule check
  if (settings.schedule && !isWithinSchedule(settings.schedule, now)) {
    return { show: false, reason: 'out-of-schedule' };
  }

  // 4. Session state check
  const s = await repo.getSession();
  if (!s) return { show: false, reason: 'no-session' };
  if (s.status !== 'active') return { show: false, reason: 'not-active' };

  // 5. Combine global rules with session-specific blocked domains
  const combinedRules: Rule[] = [...settings.rules];
  if (s.sessionBlockedDomains && s.sessionBlockedDomains.length > 0) {
    for (const d of s.sessionBlockedDomains) {
      if (!combinedRules.some((r) => r.domain === d)) {
        combinedRules.push({ domain: d, category: 'Custom', enabled: true, action: 'nudge' });
      }
    }
  }

  const rule = matchRule(combinedRules, hostname);
  if (!rule) return { show: false, reason: 'not-watched' };
  if (!rule.enabled) return { show: false, reason: 'rule-disabled' };
  if (rule.action === 'allow') return { show: false, reason: 'allowed-action' };

  // Rule specific schedule check if configured
  if (rule.schedule && !isWithinSchedule(rule.schedule, now)) {
    return { show: false, reason: 'out-of-schedule' };
  }

  // 6. Whitelist / Temporary Exception check
  const wl = s.whitelist.find((w) => w.domain === rule.domain && w.until > now);
  if (wl) return { show: false, reason: 'whitelisted', until: wl.until };

  // 7. Sensitivity cooldown check
  const last = s.lastNudge[rule.domain] ?? 0;
  if (!simulate && now - last < COOLDOWN[s.sensitivity]) {
    return { show: false, reason: 'cooldown' };
  }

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
      action: rule.action ?? 'nudge',
    },
  };
}

export async function handleMessage(msg: Msg, ctx: { tabId?: number } = {}): Promise<Reply> {
  try {
    await reconcile();
    switch (msg.type) {
      case 'START': {
        const existing = await repo.getSession();
        if (existing && existing.status !== 'reflect') {
          return err('A session is already running.');
        }
        const goal = msg.goal.trim();
        if (!goal) return err('Please enter an objective first.');
        const minutes = Math.min(240, Math.max(1, Math.round(msg.minutes)));
        const now = Date.now();
        const plannedMs = minutes * MIN;
        const s: Session = {
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
          goal,
          tag: msg.tag,
          sensitivity: msg.sensitivity,
          mode: msg.mode ?? 'pomodoro',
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
          sessionBlockedDomains: msg.sessionBlockedDomains ?? [],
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
      case 'RESET': {
        const s = await repo.getSession();
        if (!s) return err('No active session to reset.');
        await resetSession(s);
        return { ok: true };
      }
      case 'CANCEL': {
        const s = await repo.getSession();
        if (!s) return err('No session to cancel.');
        await cancelSession(s);
        return { ok: true };
      }
      case 'BREAK': {
        const s = await repo.getSession();
        if (!s || s.status !== 'active') return err('Breaks start from an active session.');
        await breakInner(s, msg.minutes ?? 5);
        return { ok: true };
      }
      case 'EXTEND_BREAK': {
        const s = await repo.getSession();
        if (!s || s.status !== 'break') return err('No active break to extend.');
        const extraMs = Math.max(1, Math.min(15, msg.minutes)) * MIN;
        s.breakEndsAt += extraMs;
        await repo.setSession(s);
        setAlarm('break-end', s.breakEndsAt);
        return { ok: true };
      }
      case 'SKIP_BREAK': {
        const s = await repo.getSession();
        if (!s || s.status !== 'break') return err('No active break to skip.');
        await resumeInner(s);
        return { ok: true };
      }
      case 'COMPLETE': {
        const s = await repo.getSession();
        if (!s) return err('No session to complete.');
        await finalize(s, true);
        return { ok: true };
      }
      case 'END': {
        const s = await repo.getSession();
        if (!s) return err('No session to end.');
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
              const dest = chrome.runtime.getURL('dashboard.html');
              await chrome.tabs.update(ctx.tabId, { url: dest });
            } catch {
              /* tab closed or navigation handled */
            }
          }
        } else if (msg.choice === 'relevant') {
          const settings = await repo.getSettings();
          const domain = normalizeDomain(msg.domain) ?? msg.domain;
          const until = Date.now() + settings.whitelistMinutes * MIN;
          s.whitelist = [...s.whitelist.filter((w) => w.domain !== domain), { domain, until }];
          await repo.setSession(s);
        } else if (msg.choice === 'override') {
          const settings = await repo.getSettings();
          settings.emergencyOverrideUntil = Date.now() + 15 * MIN;
          await repo.saveSettings(settings);
          await pingTabs();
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
      case 'UPDATE_SCRATCHPAD_ITEMS': {
        const s = await repo.getSession();
        if (!s) return err('No session.');
        s.scratchpadItems = msg.items;
        await repo.setSession(s);
        return { ok: true };
      }
      case 'TOGGLE_MASTER_BLOCKING': {
        const settings = await repo.getSettings();
        settings.masterBlockingEnabled = msg.enabled;
        await repo.saveSettings(settings);
        await pingTabs();
        return { ok: true };
      }
      case 'SET_EMERGENCY_OVERRIDE': {
        const settings = await repo.getSettings();
        const mins = Math.max(1, Math.min(120, msg.minutes));
        settings.emergencyOverrideUntil = Date.now() + mins * MIN;
        await repo.saveSettings(settings);
        await pingTabs();
        return { ok: true };
      }
      case 'CLEAR_EMERGENCY_OVERRIDE': {
        const settings = await repo.getSettings();
        settings.emergencyOverrideUntil = 0;
        await repo.saveSettings(settings);
        await pingTabs();
        return { ok: true };
      }
      case 'ADD_WHITELIST_EXCEPTION': {
        const s = await repo.getSession();
        if (!s) return err('No active session.');
        const domain = normalizeDomain(msg.domain);
        if (!domain) return err('Invalid domain.');
        const mins = Math.max(1, Math.min(60, msg.minutes));
        const until = Date.now() + mins * MIN;
        s.whitelist = [...s.whitelist.filter((w) => w.domain !== domain), { domain, until }];
        await repo.setSession(s);
        await pingTabs();
        return { ok: true };
      }
      case 'RECONCILE':
        return { ok: true };
      default:
        return err('Unhandled message type.');
    }
  } catch (e) {
    return err(e instanceof Error ? e.message : String(e));
  }
}
