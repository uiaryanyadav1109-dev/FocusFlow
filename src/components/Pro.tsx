import { useEffect, useState } from 'react';
import { BarChart3, Brain, FileDown, RefreshCw, Sparkles, X } from 'lucide-react';
import { getKV } from '../shared/storage';
import { Button, Card } from './ui';

const FEATURES = [
  {
    icon: RefreshCw,
    title: 'Cross-device sync',
    body: 'Your sessions, rules and streaks follow you between desktop and mobile.',
  },
  {
    icon: Brain,
    title: 'AI intention-drift detection',
    body: 'Go beyond domain lists: an LLM reads the page title and tells you when what you are reading has drifted from your objective.',
  },
  {
    icon: BarChart3,
    title: 'Deep behavioral analytics',
    body: 'Trigger sites, best hours, drift patterns over months, and what actually helps you recover.',
  },
  {
    icon: FileDown,
    title: 'Exportable PDF reports',
    body: 'Share a clean weekly or monthly focus report with a mentor, manager or study group.',
  },
];

export function ProBanner({ onOpen }: { onOpen: () => void }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    getKV()
      .get<boolean>('proDismissed')
      .then((v) => setHidden(!!v))
      .catch(() => setHidden(false));
  }, []);
  if (hidden) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-sm">
      <Sparkles size={16} className="shrink-0 text-nudge" />
      <span className="flex-1 text-ink-300">
        <span className="text-ink-100">FocusFlow Pro</span> adds cross-device sync, AI drift detection and PDF reports.
      </span>
      <Button variant="ghost" className="px-2.5 py-1.5" onClick={onOpen}>
        See what&rsquo;s coming
      </Button>
      <button
        aria-label="Dismiss"
        className="rounded p-1 text-ink-400 hover:text-ink-100"
        onClick={() => {
          setHidden(true);
          void getKV().set('proDismissed', true);
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}

export function ProPage() {
  return (
    <div className="space-y-5">
      <Card className="border-nudge/25 bg-nudge/5">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-nudge">Preview &middot; not yet available</div>
        <h2 className="font-serif text-2xl text-ink-100">FocusFlow Pro</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-300">
          Everything you see in the free version stays free and stays on your device. Pro is for people who want focus
          support that follows them everywhere. There&rsquo;s no checkout in this build.
        </p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <Card key={f.title} className="space-y-2">
            <f.icon size={18} className="text-nudge" />
            <div className="text-ink-100">{f.title}</div>
            <p className="text-sm leading-relaxed text-ink-300">{f.body}</p>
            <span className="inline-block rounded-full bg-ink-800 px-2 py-0.5 text-[11px] text-ink-400">Coming soon</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
