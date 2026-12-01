import { handleMessage, reconcile } from '../shared/engine';
import type { Msg } from '../types';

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
  'NOTIFY',
]);

function isValidEngineMessage(msg: unknown): msg is Msg {
  if (!msg || typeof msg !== 'object') return false;
  const candidate = msg as { type?: unknown };
  return typeof candidate.type === 'string' && VALID_MSG_TYPES.has(candidate.type);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!isValidEngineMessage(msg)) {
    sendResponse({ ok: false, error: 'Invalid message payload' });
    return false;
  }
  handleMessage(msg, { tabId: sender.tab?.id }).then(sendResponse);
  return true; // async response
});

chrome.alarms.onAlarm.addListener(() => void reconcile());
chrome.runtime.onStartup.addListener(() => void reconcile());

chrome.runtime.onInstalled.addListener((details) => {
  void reconcile();
  if (details.reason === 'install') void chrome.runtime.openOptionsPage();
});

// Web Application Sync Bridge
if (chrome.runtime?.onMessageExternal) {
  chrome.runtime.onMessageExternal.addListener((msg, _sender, sendResponse) => {
    if (msg && typeof msg === 'object' && (msg as { type?: unknown }).type === 'PING') {
      sendResponse({ ok: true, version: '1.0.0', paired: true });
      return true;
    }
    if (!isValidEngineMessage(msg)) {
      sendResponse({ ok: false, error: 'Invalid external message payload' });
      return false;
    }
    handleMessage(msg).then(sendResponse);
    return true;
  });
}
