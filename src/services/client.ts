import { handleMessage } from '../engine/engine';
import type { Msg, Reply } from '../types';

/**
 * Popup/dashboard -> engine. In the extension this goes through the service worker
 * (single writer). When the dashboard runs as a plain web page, it calls the engine directly.
 */
export async function send(msg: Msg): Promise<Reply> {
  if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime.sendMessage) {
    return (await chrome.runtime.sendMessage(msg)) as Reply;
  }
  return handleMessage(msg);
}
