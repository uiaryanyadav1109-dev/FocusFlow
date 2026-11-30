import { ExternalLink } from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { SessionSetup } from '../components/SessionSetup';
import { startOfDay, summarize } from '../shared/analytics';
import { dur } from '../shared/time';

function openDashboard() {
  if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) void chrome.runtime.openOptionsPage();
  else window.open('dashboard.html', '_blank');
}

export function Popup() {
  const state = useFocus();
  if (!state) return <div className="h-40 w-[380px]" />;
  const today = summarize(state.history, startOfDay(Date.now()));
  return (
    <div className="w-[380px] p-4">
      <header className="mb-4 flex items-center justify-between">
        <div className="font-serif text-lg text-ink-100">
          Focus<span className="text-focus">Flow</span>
        </div>
        <button onClick={openDashboard} className="flex items-center gap-1.5 text-xs text-ink-300 hover:text-ink-100">
          Dashboard <ExternalLink size={12} />
        </button>
      </header>
      {state.session ? (
        <ActiveSession session={state.session} compact />
      ) : (
        <SessionSetup settings={state.settings} compact />
      )}
      <footer className="mt-4 border-t border-ink-700 pt-3 text-center text-xs text-ink-400">
        Today: {dur(today.focusedMs)} focused · {today.sessions} {today.sessions === 1 ? 'session' : 'sessions'}
      </footer>
    </div>
  );
}
