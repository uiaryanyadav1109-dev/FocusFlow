import { handleMessage, reconcile } from '../shared/engine';
import { repo } from '../shared/repository';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg, { tabId: sender.tab?.id }).then(sendResponse);
  return true; // async response
});

chrome.alarms.onAlarm.addListener(() => void reconcile());
chrome.runtime.onStartup.addListener(() => void reconcile());

chrome.runtime.onInstalled.addListener((details) => {
  void repo.getHistory(); // seeds sample data on first run
  void reconcile();
  if (details.reason === 'install') void chrome.runtime.openOptionsPage();
});
