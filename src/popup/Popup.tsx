import { useState } from 'react';
import { ExternalLink, Timer, BarChart3, Headphones } from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { SessionSetup } from '../components/SessionSetup';
import { AmbientPlayer } from '../components/AmbientPlayer';
import { startOfDay, summarize } from '../shared/analytics';
import { calculateStreak } from '../shared/gamification';
import { dur } from '../shared/time';
import { cx } from '../components/ui';

function openDashboard() {
  if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
    void chrome.runtime.openOptionsPage();
  } else {
    window.open('dashboard.html', '_blank');
  }
}

type PopupTab = 'timer' | 'stats' | 'audio';

export function Popup() {
  const state = useFocus();
  const [tab, setTab] = useState<PopupTab>('timer');

  if (!state) return <div className="h-40 w-[380px]" />;
  const { session, history, settings } = state;

  const now = Date.now();
  const today = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);

  return (
    <div className="w-[380px] max-h-[580px] overflow-y-auto bg-ink-950 p-4 text-ink-100 flex flex-col justify-between">
      <div>
        {/* Header Bar */}
        <div className="mb-3 flex items-center justify-between border-b border-ink-800 pb-2.5">
          <div className="font-serif text-lg tracking-tight text-ink-100">
            Focus<span className="text-focus font-sans font-bold">Flow</span>
          </div>
          <button
            type="button"
            onClick={openDashboard}
            className="flex items-center gap-1 text-xs text-ink-400 hover:text-focus transition-colors"
            title="Open Full Dashboard in new tab"
          >
            Dashboard <ExternalLink size={12} />
          </button>
        </div>

        {/* Compact Navigation Tabs */}
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-lg bg-ink-900 p-1 border border-ink-800 text-xs">
          <button
            type="button"
            onClick={() => setTab('timer')}
            className={cx(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors',
              tab === 'timer' ? 'bg-ink-800 text-ink-100 font-semibold' : 'text-ink-400 hover:text-ink-200',
            )}
          >
            <Timer size={13} /> Focus
          </button>
          <button
            type="button"
            onClick={() => setTab('stats')}
            className={cx(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors',
              tab === 'stats' ? 'bg-ink-800 text-ink-100 font-semibold' : 'text-ink-400 hover:text-ink-200',
            )}
          >
            <BarChart3 size={13} /> Today
          </button>
          <button
            type="button"
            onClick={() => setTab('audio')}
            className={cx(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors',
              tab === 'audio' ? 'bg-ink-800 text-ink-100 font-semibold' : 'text-ink-400 hover:text-ink-200',
            )}
          >
            <Headphones size={13} /> Audio
          </button>
        </div>

        {/* TAB 1: FOCUS TIMER */}
        {tab === 'timer' && (
          <div className="space-y-3">
            {session ? (
              <ActiveSession session={session} compact={true} />
            ) : (
              <SessionSetup settings={settings} compact={true} />
            )}
          </div>
        )}

        {/* TAB 2: TODAY STATS */}
        {tab === 'stats' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-ink-800 bg-ink-900 p-3">
                <div className="text-xl font-semibold tabular-nums text-ink-100">
                  {dur(today.focusedMs)}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-ink-400">Focused Today</div>
              </div>
              <div className="rounded-xl border border-ink-800 bg-ink-900 p-3">
                <div className="text-xl font-semibold tabular-nums text-amber-400">
                  {streak.currentStreak}d
                </div>
                <div className="text-[11px] uppercase tracking-wider text-ink-400">Current Streak</div>
              </div>
            </div>

            <div className="rounded-xl border border-ink-800 bg-ink-900 p-3 text-xs space-y-1.5">
              <div className="flex justify-between text-ink-300">
                <span>Sessions Completed</span>
                <span className="font-semibold text-ink-100">{today.sessions}</span>
              </div>
              <div className="flex justify-between text-ink-300">
                <span>Distractions Heeded</span>
                <span className="font-semibold text-focus">{today.heeded}</span>
              </div>
              <div className="flex justify-between text-ink-300">
                <span>Shielded Rules</span>
                <span className="font-semibold text-ink-100">
                  {settings.rules.filter((r) => r.enabled).length} sites
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={openDashboard}
              className="w-full rounded-lg border border-ink-700 bg-ink-800 py-2 text-xs font-medium text-ink-200 hover:text-ink-100 transition-colors"
            >
              Open Full Dashboard →
            </button>
          </div>
        )}

        {/* TAB 3: AUDIO */}
        {tab === 'audio' && (
          <div className="space-y-2">
            <AmbientPlayer compact={false} />
          </div>
        )}
      </div>

      {/* Footer Status */}
      <div className="mt-4 border-t border-ink-800/80 pt-2 flex items-center justify-between text-[11px] text-ink-400">
        <span>Runs locally on device</span>
        <span>Manifest V3</span>
      </div>
    </div>
  );
}
