import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { send } from '../../services/client';
import { normalizeDomain } from '../../utils/domains';
import { choiceMessage, showNudge, showToast } from '../../engine/overlay';
import type { Settings } from '../../types';
import { Button, Card, Chip, cx } from '../ui/primitives';

type Note = { tone: 'warn' | 'info' | 'ok'; text: string };

export function Simulator({ settings }: { settings: Settings }) {
  const [value, setValue] = useState('youtube.com');
  const [note, setNote] = useState<Note | null>(null);

  const chips = [...settings.rules.filter((r) => r.enabled).map((r) => r.domain).slice(0, 5), 'github.com'];

  async function run(v: string) {
    const host = normalizeDomain(v);
    if (!host) {
      setNote({ tone: 'info', text: 'That doesn’t look like a domain. Try youtube.com.' });
      return;
    }
    const r = await send({ type: 'CHECK', hostname: host, simulate: true });
    if (!r.ok || !r.result) {
      setNote({ tone: 'info', text: r.ok ? 'Nothing happened.' : r.error });
      return;
    }
    const res = r.result;
    if (res.show) {
      const p = res.payload;
      setNote({ tone: 'warn', text: `Check-in fired for ${p.domain} (${p.sensitivity}).` });
      showNudge(p, async (choice) => {
        await send({ type: 'CHOICE', choice, domain: p.domain });
        showToast(choiceMessage(choice, p));
      });
      return;
    }
    const until = res.until ? new Date(res.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    const text: Record<string, string> = {
      'no-session': 'No active session. Start one first, then try again.',
      'not-active': 'The session is paused or on a break, so nothing fires.',
      'not-watched': `${host} isn’t on your watchlist (or is switched off), so there’s no nudge.`,
      whitelisted: `${host} is allowed for this objective until ${until}.`,
      cooldown: 'A check-in for this site just fired, so FocusFlow is staying quiet for a moment.',
    };
    setNote({ tone: res.reason === 'whitelisted' ? 'ok' : 'info', text: text[res.reason] });
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-ink-100">
        <FlaskConical size={16} className="text-nudge" /> Distraction simulator
      </div>
      <p className="text-sm leading-relaxed text-ink-300">
        Type a site and press Visit to see exactly what the extension does when you open it mid-session. Real tabs run
        the same logic.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(value);
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Site to visit"
          placeholder="reddit.com"
          className="min-w-0 flex-1 rounded-lg border border-ink-600 bg-ink-800 px-3 py-2.5 text-sm text-ink-100 placeholder:text-ink-400"
        />
        <Button type="submit" variant="amber">
          Visit
        </Button>
      </form>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <Chip
            key={c}
            active={false}
            onClick={() => {
              setValue(c);
              void run(c);
            }}
          >
            {c}
          </Chip>
        ))}
      </div>
      {note && (
        <div
          role="status"
          className={cx(
            'rounded-lg border px-3 py-2.5 text-sm',
            note.tone === 'warn' && 'border-nudge/30 bg-nudge/10 text-nudge',
            note.tone === 'ok' && 'border-focus/30 bg-focus/10 text-focus',
            note.tone === 'info' && 'border-ink-600 bg-ink-800 text-ink-200',
          )}
        >
          {note.text}
        </div>
      )}
    </Card>
  );
}
