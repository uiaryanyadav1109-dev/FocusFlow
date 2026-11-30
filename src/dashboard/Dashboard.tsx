import { useState } from 'react';
import { BarChart3, ListChecks, Sparkles, Timer, Headphones, Flame, Zap } from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { Analytics } from '../components/Analytics';
import { ProBanner, ProPage } from '../components/Pro';
import { Rules } from '../components/Rules';
import { SessionSetup } from '../components/SessionSetup';
import { Simulator } from '../components/Simulator';
import { AmbientPlayer } from '../components/AmbientPlayer';
import { Card, Label, cx } from '../components/ui';
import { startOfDay, summarize } from '../shared/analytics';
import { calculateStreak, calculateLevel } from '../shared/gamification';
import { dur } from '../shared/time';

type Tab = 'focus' | 'analytics' | 'rules' | 'sounds' | 'pro';

const NAV: { id: Tab; label: string; icon: typeof Timer }[] = [
  { id: 'focus', label: 'Focus Space', icon: Timer },
  { id: 'analytics', label: 'Analytics & Streaks', icon: BarChart3 },
  { id: 'rules', label: 'Watchlist & Rules', icon: ListChecks },
  { id: 'sounds', label: 'Ambient Sounds', icon: Headphones },
  { id: 'pro', label: 'Pro & Sync', icon: Sparkles },
];

const TITLES: Record<Tab, string> = {
  focus: 'Focus Space',
  analytics: 'Focus Analytics & Milestones',
  rules: 'Watchlist & Preferences',
  sounds: 'Ambient Soundscapes & Focus Audio',
  pro: 'FocusFlow Pro',
};

export function Dashboard() {
  const state = useFocus();
  const [tab, setTab] = useState<Tab>('focus');
  if (!state) return null;
  const { session, history, settings } = state;

  const now = Date.now();
  const today = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);
  const level = calculateLevel(history);

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl gap-8 px-5 py-8">
      {/* Desktop Sidebar */}
      <aside className="sticky top-8 hidden h-fit w-52 shrink-0 sm:block">
        <div className="mb-6 flex items-center justify-between">
          <div className="font-serif text-2xl tracking-tight text-ink-100">
            Focus<span className="text-focus font-sans font-bold">Flow</span>
          </div>
          <span className="rounded-full bg-focus/15 px-2 py-0.5 text-[10px] font-semibold text-focus">v2.0</span>
        </div>

        {/* Motivational Streak & Level Mini-Badge */}
        <div className="mb-6 rounded-xl border border-ink-800 bg-ink-900/90 p-3 shadow-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-semibold text-amber-400">
              <Flame size={14} className="animate-pulse" /> {streak.currentStreak}d streak
            </span>
            <span className="flex items-center gap-1 font-semibold text-focus">
              <Zap size={14} /> Lvl {level.level}
            </span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-ink-800">
            <div className="h-full rounded-full bg-focus" style={{ width: `${level.progressPct}%` }} />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Sections">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={cx(
                'flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                tab === id
                  ? 'bg-ink-800 text-ink-100 shadow-sm border border-ink-700/80 font-semibold'
                  : 'text-ink-300 hover:bg-ink-900 hover:text-ink-100',
              )}
            >
              <Icon size={16} className={tab === id ? 'text-focus' : 'text-ink-400'} /> {label}
            </button>
          ))}
        </nav>

        {/* Quick Ambient Player in Sidebar */}
        <div className="mt-8 pt-4 border-t border-ink-800">
          <Label>Audio Player</Label>
          <AmbientPlayer compact={true} />
        </div>

        <p className="mt-8 text-xs leading-relaxed text-ink-400">
          Everything runs locally on your machine. Zero tracking, complete privacy.
        </p>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 space-y-6">
        {/* Mobile Navigation */}
        <div className="flex gap-2 overflow-x-auto pb-1 sm:hidden">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={cx(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium',
                tab === n.id ? 'bg-ink-700 text-ink-100' : 'text-ink-300 bg-ink-900 border border-ink-800',
              )}
            >
              {n.label}
            </button>
          ))}
        </div>

        {/* Header with Title and Quick Sound Status */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-3xl text-ink-100">{TITLES[tab]}</h1>
          <div className="flex items-center gap-3">
            <AmbientPlayer compact={true} />
          </div>
        </div>

        {/* Tab Views */}
        {tab === 'focus' && (
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Card className="border-ink-700/80 bg-ink-900/90 shadow-xl backdrop-blur-md">
                {session ? (
                  <ActiveSession session={session} />
                ) : (
                  <>
                    <p className="mb-5 font-serif text-lg leading-relaxed text-ink-200">
                      Decide what &ldquo;done&rdquo; looks like, and FocusFlow will gently protect your attention.
                    </p>
                    <SessionSetup settings={settings} />
                  </>
                )}
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-2">
              <Simulator settings={settings} />

              <Card className="border-ink-700/80 bg-ink-900/90 shadow-md">
                <Label>Today&rsquo;s Overview</Label>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  {[
                    ['Focused', dur(today.focusedMs)],
                    ['Sessions', String(today.sessions)],
                    ['Heeded', String(today.heeded)],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-ink-800/80 p-2.5">
                      <div className="font-serif text-2xl text-ink-100">{v}</div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-400">{k}</div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Distraction-free tip card */}
              <div className="rounded-2xl border border-sky-500/20 bg-gradient-to-br from-ink-900 to-sky-950/15 p-4 text-xs text-ink-300 leading-relaxed shadow-sm">
                <span className="font-semibold text-sky-400 block mb-1">💡 Focus Tip</span>
                Use the <strong className="text-ink-100">Zen Mode</strong> button during active focus to eliminate all distractions with a full-screen timer and ambient soundscape.
              </div>
            </div>
          </div>
        )}

        {tab === 'analytics' && <Analytics history={history} settings={settings} />}
        {tab === 'rules' && <Rules settings={settings} />}
        {tab === 'sounds' && (
          <div className="space-y-6">
            <AmbientPlayer />
            <Card className="space-y-3">
              <Label>Science behind Ambient Audio</Label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs text-ink-300 leading-relaxed pt-1">
                <div className="rounded-xl border border-ink-800 bg-ink-800/40 p-3.5">
                  <span className="font-semibold text-ink-100 block mb-1">🧠 40Hz Gamma Waves</span>
                  Binaural beats at 40Hz synchronize cerebral hemispheres, stimulating attentiveness, working memory, and mental processing speed.
                </div>
                <div className="rounded-xl border border-ink-800 bg-ink-800/40 p-3.5">
                  <span className="font-semibold text-ink-100 block mb-1">🌧️ Filtered Pink & Rain Noise</span>
                  Consistent acoustic masking reduces the startle effect of sudden noises in shared environments by up to 70%.
                </div>
              </div>
            </Card>
          </div>
        )}
        {tab === 'pro' && <ProPage />}

        {tab !== 'pro' && <ProBanner onOpen={() => setTab('pro')} />}
      </main>
    </div>
  );
}
