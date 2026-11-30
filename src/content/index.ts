import { choiceMessage, isNudgeOpen, showNudge, showToast } from '../shared/overlay';
import type { CheckResult, Msg } from '../shared/types';

type Reply = { ok: boolean; result?: CheckResult };

let busy = false;

async function check() {
  if (busy || document.visibilityState !== 'visible' || isNudgeOpen()) return;
  busy = true;
  try {
    const msg: Msg = { type: 'CHECK', hostname: location.hostname };
    const res = (await chrome.runtime.sendMessage(msg)) as Reply | undefined;
    const r = res?.result;
    if (res?.ok && r?.show) {
      const p = r.payload;
      showNudge(p, async (choice) => {
        await chrome.runtime.sendMessage({ type: 'CHOICE', choice, domain: p.domain } satisfies Msg);
        if (choice !== 'back') showToast(choiceMessage(choice, p));
      });
    }
  } catch {
    /* extension reloaded or worker asleep; the next trigger will retry */
  } finally {
    busy = false;
  }
}

void check();
document.addEventListener('visibilitychange', () => void check());
chrome.runtime.onMessage.addListener((m) => {
  if (m?.type === 'RECHECK') void check();
});
