import { handleMessage, reconcile } from '../shared/engine';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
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
    if (msg?.type === 'PING') {
      sendResponse({ ok: true, version: '1.0.0', paired: true });
      return true;
    }
    handleMessage(msg).then(sendResponse);
    return true;
  });
}
