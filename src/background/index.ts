import { handleMessage, reconcile } from '../engine/engine';
import { APP_VERSION } from '../shared/config';
import { repo } from '../services/repository';
import { notificationService } from '../services/notification';
import { normalizeDomain } from '../utils/domains';
import { remainingMs } from '../utils/time';
import type { InboxItem, Msg, Rule, Sensitivity, Session, TaskItem } from '../types';

const VALID_MSG_TYPES = new Set<string>([
  'START',
  'PAUSE',
  'RESUME',
  'RESET',
  'CANCEL',
  'BREAK',
  'EXTEND_BREAK',
  'SKIP_BREAK',
  'COMPLETE',
  'END',
  'CHECK',
  'CHOICE',
  'RECONCILE',
  'UPDATE_TASKS',
  'UPDATE_SCRATCHPAD',
  'UPDATE_SCRATCHPAD_ITEMS',
  'TOGGLE_MASTER_BLOCKING',
  'SET_EMERGENCY_OVERRIDE',
  'CLEAR_EMERGENCY_OVERRIDE',
  'ADD_WHITELIST_EXCEPTION',
]);

const CONTEXT_MENU_IDS = {
  ADD_NOTE: 'focusflow-add-note',
  SAVE_TASK: 'focusflow-save-task',
  BLOCK_SITE: 'focusflow-block-site',
  START_FOCUS: 'focusflow-start-focus',
  OPEN_DASHBOARD: 'focusflow-open-dashboard',
} as const;

function isValidEngineMessage(msg: unknown): msg is Msg {
  if (!msg || typeof msg !== 'object') return false;
  const candidate = msg as { type?: unknown };
  return typeof candidate.type === 'string' && VALID_MSG_TYPES.has(candidate.type);
}

async function updateActionBadge() {
  if (!chrome.action?.setBadgeText) return;
  try {
    const s = await repo.getSession();
    if (!s || s.finalizedAt) {
      await chrome.action.setBadgeText({ text: '' });
      return;
    }
    if (s.status === 'break') {
      await chrome.action.setBadgeBackgroundColor({ color: '#10B981' });
      await chrome.action.setBadgeText({ text: 'BRK' });
      return;
    }
    if (s.status === 'paused') {
      await chrome.action.setBadgeBackgroundColor({ color: '#71717A' });
      await chrome.action.setBadgeText({ text: 'II' });
      return;
    }
    if (s.status === 'reflect') {
      await chrome.action.setBadgeBackgroundColor({ color: '#D4AF63' });
      await chrome.action.setBadgeText({ text: 'DONE' });
      return;
    }
    const mins = Math.max(1, Math.ceil(remainingMs(s, Date.now()) / 60_000));
    await chrome.action.setBadgeBackgroundColor({ color: '#D4AF63' });
    await chrome.action.setBadgeText({ text: `${mins}m` });
  } catch {
    /* ignore badge errors */
  }
}

function registerContextMenus() {
  if (!chrome.contextMenus) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.ADD_NOTE,
      title: 'Add selection to FocusFlow Notes',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.SAVE_TASK,
      title: 'Save page as FocusFlow Task',
      contexts: ['page', 'link'],
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.BLOCK_SITE,
      title: 'Block this website in FocusFlow',
      contexts: ['page'],
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.START_FOCUS,
      title: 'Start 25m Focus Session',
      contexts: ['page'],
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.OPEN_DASHBOARD,
      title: 'Open FocusFlow Dashboard',
      contexts: ['page'],
    });
  });
}

async function pingActiveTabs() {
  if (!chrome.tabs) return;
  try {
    const tabs = await chrome.tabs.query({ active: true });
    for (const t of tabs) {
      if (t.id != null) {
        chrome.tabs.sendMessage(t.id, { type: 'RECHECK' }).catch(() => {});
      }
    }
  } catch {
    /* ignore tabs without content script */
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!isValidEngineMessage(msg)) {
    sendResponse({ ok: false, error: 'Invalid message payload' });
    return false;
  }
  handleMessage(msg, { tabId: sender.tab?.id }).then(async (reply) => {
    await updateActionBadge();
    sendResponse(reply);
  });
  return true; // async response
});

chrome.alarms.onAlarm.addListener(() => {
  void reconcile().then(() => updateActionBadge());
});

chrome.runtime.onStartup.addListener(() => {
  void reconcile().then(() => updateActionBadge());
});

chrome.runtime.onInstalled.addListener((details) => {
  registerContextMenus();
  void reconcile().then(() => updateActionBadge());
  if (details.reason === 'install') void chrome.runtime.openOptionsPage();
});

chrome.storage?.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.session) {
    void updateActionBadge();
  }
  if (area === 'local' && changes.settings) {
    void pingActiveTabs();
  }
});

if (chrome.contextMenus?.onClicked) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    void (async () => {
      try {
        if (info.menuItemId === CONTEXT_MENU_IDS.OPEN_DASHBOARD) {
          await chrome.runtime.openOptionsPage();
          return;
        }

        if (info.menuItemId === CONTEXT_MENU_IDS.ADD_NOTE && info.selectionText) {
          const text = info.selectionText.trim();
          if (!text) return;
          const existing = await repo.getInboxItems();
          const item: InboxItem = {
            id: `inbox-ctx-${Date.now()}`,
            text: info.pageUrl ? `${text} (${info.pageUrl})` : text,
            type: 'note',
            createdAt: Date.now(),
            archived: false,
          };
          await repo.saveInboxItems([item, ...existing]);
          await notificationService.send('Saved to FocusFlow Notes', text.slice(0, 100));
          return;
        }

        if (info.menuItemId === CONTEXT_MENU_IDS.SAVE_TASK) {
          const targetUrl = info.linkUrl || info.pageUrl || tab?.url || '';
          const title = (tab?.title || targetUrl || 'Review saved page').trim();
          const existing = await repo.getTasks();
          const newTask: TaskItem = {
            id: `task-ctx-${Date.now()}`,
            title: title.slice(0, 140),
            description: targetUrl ? `Saved from ${targetUrl}` : undefined,
            completed: false,
            status: 'todo',
            priority: 'medium',
            createdAt: Date.now(),
          };
          await repo.saveTasks([newTask, ...existing]);
          await notificationService.send('Saved Page as Task', newTask.title);
          return;
        }

        if (info.menuItemId === CONTEXT_MENU_IDS.BLOCK_SITE) {
          const rawUrl = info.pageUrl || tab?.url || '';
          const domain = normalizeDomain(rawUrl);
          if (!domain) {
            await notificationService.send('Cannot Block Page', 'No valid website domain detected.');
            return;
          }
          const settings = await repo.getSettings();
          const existingIdx = settings.rules.findIndex((r) => r.domain === domain);
          const nextRules: Rule[] =
            existingIdx >= 0
              ? settings.rules.map((r, i) => (i === existingIdx ? { ...r, enabled: true } : r))
              : [{ domain, category: 'Custom', enabled: true, action: 'nudge' }, ...settings.rules];
          await repo.saveSettings({ ...settings, rules: nextRules });
          await pingActiveTabs();
          await notificationService.send('Website Added to Blocklist', `${domain} will be shielded during focus sessions.`);
          return;
        }

        if (info.menuItemId === CONTEXT_MENU_IDS.START_FOCUS) {
          const settings = await repo.getSettings();
          const reply = await handleMessage({
            type: 'START',
            goal: tab?.title ? `Focus: ${tab.title.slice(0, 60)}` : 'Focused Work Sprint',
            tag: 'Deep Work',
            minutes: settings.defaultFocusDuration || 25,
            sensitivity: settings.defaultSensitivity || 'moderate',
          });
          await updateActionBadge();
          if (reply.ok) {
            await notificationService.send('Focus Session Started', '25-minute Pomodoro session is active.');
          } else {
            await notificationService.send('Focus Session Active', reply.error);
          }
        }
      } catch {
        /* ignore context menu action errors */
      }
    })();
  });
}

// Web Application Sync Bridge (never exposes auth tokens or secrets)
if (chrome.runtime?.onMessageExternal) {
  chrome.runtime.onMessageExternal.addListener((msg, sender, sendResponse) => {
    const senderUrl = sender?.url || sender?.origin || '';
    const isAllowedOrigin =
      senderUrl.startsWith('https://focusflow-focusly.vercel.app/') ||
      senderUrl === 'https://focusflow-focusly.vercel.app' ||
      /^http:\/\/localhost(:\d+)?(\/|$)/.test(senderUrl);
    if (!isAllowedOrigin) {
      sendResponse({ ok: false, error: 'Unauthorized external origin' });
      return false;
    }
    if (!msg || typeof msg !== 'object') {
      sendResponse({ ok: false, error: 'Invalid external message payload' });
      return false;
    }
    const payload = msg as {
      type?: unknown;
      session?: unknown;
      tasks?: unknown;
      rules?: unknown;
      masterBlockingEnabled?: unknown;
      defaultSensitivity?: unknown;
      dailyGoalMinutes?: unknown;
      defaultFocusDuration?: unknown;
      defaultBreakDuration?: unknown;
    };

    if (payload.type === 'PING') {
      const manifest = chrome.runtime.getManifest?.();
      sendResponse({ ok: true, version: manifest?.version ?? APP_VERSION, paired: true });
      return true;
    }

    if (payload.type === 'GET_SESSION_STATE') {
      void reconcile()
        .then(() => repo.getSession())
        .then((session) => sendResponse({ ok: true, session }))
        .catch(() => sendResponse({ ok: false, error: 'Failed to read session' }));
      return true;
    }

    if (payload.type === 'GET_SYNC_STATE') {
      void (async () => {
        try {
          await reconcile();
          const [session, tasks, settings, history, inboxItems] = await Promise.all([
            repo.getSession(),
            repo.getTasks(),
            repo.getSettings(),
            repo.getHistory(),
            repo.getInboxItems(),
          ]);
          sendResponse({
            ok: true,
            data: {
              session,
              tasks,
              inboxItems,
              history,
              settings: {
                rules: settings.rules,
                masterBlockingEnabled: settings.masterBlockingEnabled,
                defaultSensitivity: settings.defaultSensitivity,
                whitelistMinutes: settings.whitelistMinutes,
                strictCooldownSec: settings.strictCooldownSec,
                dailyGoalMinutes: settings.dailyGoalMinutes,
                defaultFocusDuration: settings.defaultFocusDuration,
                defaultBreakDuration: settings.defaultBreakDuration,
              },
              syncedAt: Date.now(),
            },
          });
        } catch {
          sendResponse({ ok: false, error: 'Failed to read extension sync state' });
        }
      })();
      return true;
    }

    if (payload.type === 'PUSH_SYNC_STATE') {
      void (async () => {
        try {
          if (Array.isArray(payload.tasks)) {
            const incomingTasks: TaskItem[] = payload.tasks
              .slice(0, 2000)
              .filter(
                (t): t is TaskItem =>
                  Boolean(
                    t &&
                      typeof t === 'object' &&
                      typeof (t as TaskItem).id === 'string' &&
                      typeof (t as TaskItem).title === 'string',
                  ),
              );
            const existingTasks = await repo.getTasks();
            const taskMap = new Map<string, TaskItem>();
            for (const t of existingTasks) taskMap.set(t.id, t);
            for (const t of incomingTasks) {
              const prev = taskMap.get(t.id);
              const prevTs = prev ? (prev.updatedAt ?? prev.completedAt ?? prev.createdAt ?? 0) : -1;
              const nextTs = t.updatedAt ?? t.completedAt ?? t.createdAt ?? 0;
              if (!prev || nextTs >= prevTs) {
                taskMap.set(t.id, t);
              }
            }
            await repo.saveTasks(Array.from(taskMap.values()));
          }
          if (payload.session === null || (payload.session && typeof payload.session === 'object')) {
            const incomingSession = payload.session as Session | null;
            const currentSession = await repo.getSession();
            if (!incomingSession) {
              if (currentSession && !currentSession.finalizedAt) {
                // Keep active local session if newer than epoch
                const currTs = currentSession.updatedAt ?? currentSession.startedAt ?? 0;
                if (currTs === 0) await repo.setSession(null);
              }
            } else if (typeof incomingSession.id === 'string') {
              const currTs = currentSession ? (currentSession.updatedAt ?? currentSession.startedAt ?? 0) : -1;
              const nextTs = incomingSession.updatedAt ?? incomingSession.startedAt ?? 0;
              if (!currentSession || nextTs >= currTs) {
                await repo.setSession(incomingSession.finalizedAt ? null : incomingSession);
              }
            }
          }
          const currentSettings = await repo.getSettings();
          let settingsChanged = false;
          const nextSettings = { ...currentSettings };

          if (Array.isArray(payload.rules)) {
            const validRules: Rule[] = payload.rules
              .slice(0, 500)
              .filter(
                (r): r is Rule =>
                  Boolean(r && typeof r === 'object' && typeof (r as Rule).domain === 'string'),
              );
            nextSettings.rules = validRules;
            settingsChanged = true;
          }
          if (typeof payload.masterBlockingEnabled === 'boolean') {
            nextSettings.masterBlockingEnabled = payload.masterBlockingEnabled;
            settingsChanged = true;
          }
          if (
            payload.defaultSensitivity === 'gentle' ||
            payload.defaultSensitivity === 'moderate' ||
            payload.defaultSensitivity === 'strict'
          ) {
            nextSettings.defaultSensitivity = payload.defaultSensitivity as Sensitivity;
            settingsChanged = true;
          }
          if (typeof payload.dailyGoalMinutes === 'number' && payload.dailyGoalMinutes > 0) {
            nextSettings.dailyGoalMinutes = payload.dailyGoalMinutes;
            settingsChanged = true;
          }
          if (typeof payload.defaultFocusDuration === 'number' && payload.defaultFocusDuration > 0) {
            nextSettings.defaultFocusDuration = payload.defaultFocusDuration;
            settingsChanged = true;
          }
          if (typeof payload.defaultBreakDuration === 'number' && payload.defaultBreakDuration > 0) {
            nextSettings.defaultBreakDuration = payload.defaultBreakDuration;
            settingsChanged = true;
          }
          if (settingsChanged) {
            await repo.saveSettings(nextSettings);
            await pingActiveTabs();
          }
          await updateActionBadge();
          sendResponse({ ok: true, syncedAt: Date.now() });
        } catch {
          sendResponse({ ok: false, error: 'Failed to apply sync state to extension' });
        }
      })();
      return true;
    }

    if (!isValidEngineMessage(msg)) {
      sendResponse({ ok: false, error: 'Invalid external message payload' });
      return false;
    }
    handleMessage(msg).then(async (reply) => {
      await updateActionBadge();
      sendResponse(reply);
    });
    return true;
  });
}
