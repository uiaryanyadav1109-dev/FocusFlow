import type { NudgeChoice, NudgePayload } from './types';

const HOST_ID = 'focusflow-root';
const TOAST_ID = 'focusflow-toast';

const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.ff{font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#E6EAF0;pointer-events:auto}
.backdrop{position:fixed;inset:0;background:rgba(8,11,15,.74);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;animation:fade .18s ease-out}
.card{width:min(460px,calc(100vw - 32px));background:#141920;border:1px solid #2A323D;border-radius:16px;padding:28px;box-shadow:0 24px 80px rgba(0,0,0,.5);animation:rise .22s ease-out}
.toast .card,.toast.card{width:340px}
.toast{position:fixed;right:20px;bottom:20px;width:360px;background:#141920;border:1px solid #2A323D;border-left:3px solid #F59E0B;border-radius:14px;padding:18px;box-shadow:0 16px 48px rgba(0,0,0,.45);animation:rise .22s ease-out}
.eyebrow{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#F59E0B;font-weight:600}
.dot{width:8px;height:8px;border-radius:50%;background:#F59E0B}
h2{margin:12px 0 8px;font:600 24px/1.2 Georgia,'Iowan Old Style',serif;color:#F4F6F9}
.toast h2{font-size:18px;margin:8px 0 6px}
p{margin:0 0 20px;font-size:15px;line-height:1.55;color:#9AA4B2}
.toast p{font-size:13.5px;margin-bottom:14px}
.goal,.site{color:#E6EAF0;font-weight:500}
.stack{display:flex;flex-direction:column;gap:8px}
.btn{appearance:none;border:1px solid #2A323D;background:#1E242D;color:#E6EAF0;border-radius:10px;padding:11px 14px;font:500 14px/1.2 inherit;font-family:inherit;cursor:pointer;text-align:center;transition:background .15s,border-color .15s}
.btn:hover:not(:disabled){background:#2A323D}
.btn.primary{background:#10B981;border-color:#10B981;color:#04110C;font-weight:600}
.btn.primary:hover:not(:disabled){background:#34D399}
.btn:disabled{opacity:.45;cursor:not-allowed}
.btn:focus-visible{outline:2px solid #F59E0B;outline-offset:2px}
.toast .btn{padding:9px 12px;font-size:13px}
.hint{margin-top:14px;font-size:12px;color:#6B7686;text-align:center}
.msg{position:fixed;right:20px;bottom:20px;background:#141920;border:1px solid #2A323D;border-left:3px solid #10B981;border-radius:12px;padding:12px 16px;font-size:13.5px;color:#E6EAF0;box-shadow:0 12px 36px rgba(0,0,0,.4);animation:rise .2s ease-out;pointer-events:auto;max-width:340px}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function mount(id: string) {
  document.getElementById(id)?.remove();
  const host = document.createElement('div');
  host.id = id;
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = CSS;
  root.appendChild(style);
  document.documentElement.appendChild(host);
  return { host, root };
}

export function isNudgeOpen(): boolean {
  return !!document.getElementById(HOST_ID);
}

/** Renders the check-in. Gentle = corner toast; moderate/strict = centered overlay. */
export function showNudge(p: NudgePayload, onChoice: (c: NudgeChoice) => void): () => void {
  const { host, root } = mount(HOST_ID);
  const gentle = p.sensitivity === 'gentle';
  const timers: number[] = [];
  const dispose = () => {
    timers.forEach((t) => clearInterval(t));
    host.remove();
  };
  const choose = (c: NudgeChoice) => {
    dispose();
    onChoice(c);
  };

  const wrap = h('div', 'ff ' + (gentle ? 'toast' : 'backdrop'));
  const card = gentle ? wrap : h('div', 'card');
  if (!gentle) wrap.appendChild(card);

  const eyebrow = h('div', 'eyebrow');
  eyebrow.append(h('span', 'dot'), 'FocusFlow check-in');

  const body = h('p');
  body.append(
    'You set out to: ',
    h('span', 'goal', `“${p.goal}”`),
    '. Does visiting ',
    h('span', 'site', p.domain),
    ' support this right now?',
  );

  const back = h('button', 'btn primary', 'Get Back on Track');
  const relevant = h('button', 'btn', 'Yes, this is relevant');
  const brk = h('button', 'btn', 'I need a 5-minute break');
  back.onclick = () => choose('back');
  relevant.onclick = () => choose('relevant');
  brk.onclick = () => choose('break');

  const stack = h('div', 'stack');
  stack.append(back, relevant, brk);
  card.append(eyebrow, h('h2', undefined, 'Pause and Check In'), body, stack);

  if (p.sensitivity === 'strict') {
    let left = p.strictCooldownSec;
    const hint = h('div', 'hint');
    card.appendChild(hint);
    const paint = () => {
      const locked = left > 0;
      relevant.toggleAttribute('disabled', locked);
      brk.toggleAttribute('disabled', locked);
      hint.textContent = locked
        ? `Take a breath — the other options unlock in ${left}s.`
        : 'No judgment. You decide.';
    };
    paint();
    timers.push(
      window.setInterval(() => {
        left -= 1;
        paint();
        if (left <= 0) clearInterval(timers[0]);
      }, 1000),
    );
  } else if (gentle) {
    timers.push(window.setTimeout(dispose, 20_000) as unknown as number);
  }

  root.appendChild(wrap);
  back.focus();
  return dispose;
}

export function showToast(message: string, ms = 3800) {
  const { host, root } = mount(TOAST_ID);
  const el = h('div', 'ff msg', message);
  root.appendChild(el);
  window.setTimeout(() => host.remove(), ms);
}

export function choiceMessage(c: NudgeChoice, p: NudgePayload): string {
  if (c === 'back') return 'Good call. That was a small win for your focus.';
  if (c === 'relevant') return `Okay — ${p.domain} is allowed for ${p.whitelistMinutes} min under this objective.`;
  return 'Enjoy your 5-minute break. Your timer is paused.';
}
