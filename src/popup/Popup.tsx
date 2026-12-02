import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Headphones,
  Play,
  Plus,
  Square,
  Timer,
  Zap,
} from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { SessionSetup } from '../components/SessionSetup';
import { AmbientPlayer } from '../components/AmbientPlayer';
import { startOfDay, summarize } from '../shared/analytics';
import { calculateStreak } from '../shared/gamification';
import { getLocalDateStr } from '../shared/planner';
import { send } from '../shared/client';
import { repo } from '../shared/repository';
import { dur } from '../shared/time';
import { cx } from '../components/ui';
import { BrandLogo } from '../components/BrandLogo';
import { SplashLoader } from '../components/SplashLoader';
import type { CaptureType, InboxItem, TaskItem } from '../types';

function openDashboard() {
  if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
    void chrome.runtime.openOptionsPage();
  } else {
    window.open('dashboard.html', '_blank');
  }
}

type PopupTab = 'timer' | 'tasks' | 'capture' | 'stats' | 'audio';

export function Popup() {
  const state = useFocus();
  const [tab, setTab] = useState<PopupTab>('timer');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [captureText, setCaptureText] = useState('');
  const [captureType, setCaptureType] = useState<CaptureType>('task');
  const [captureSaved, setCaptureSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    const loadTasks = async () => {
      const t = await repo.getTasks();
      if (alive) setTasks(t);
    };
    void loadTasks();
    const unsub = repo.subscribe(() => void loadTasks());
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  if (!state) return <SplashLoader compact />;
  const { session, history, settings } = state;

  const now = Date.now();
  const todayKey = getLocalDateStr();
  const today = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);
  const todayTasks = tasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate <= todayKey));

  const handleToggleTask = async (id: string) => {
    const next = tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            completed: !t.completed,
            status: (!t.completed ? 'completed' : 'todo') as TaskItem['status'],
            completedAt: !t.completed ? Date.now() : undefined,
          }
        : t,
    );
    setTasks(next);
    await repo.saveTasks(next);
  };

  const handleQuickCapture = async () => {
    const trimmed = captureText.trim();
    if (!trimmed) return;
    const existing = await repo.getInboxItems();
    const item: InboxItem = {
      id: `inbox-ext-${Date.now()}`,
      text: trimmed,
      type: captureType,
      createdAt: Date.now(),
      archived: false,
    };
    await repo.saveInboxItems([item, ...existing]);
    setCaptureText('');
    setCaptureSaved(true);
    window.setTimeout(() => setCaptureSaved(false), 2000);
  };

  return (
    <div className="w-[380px] max-w-full max-h-[580px] overflow-y-auto bg-ink-950 p-4 text-ink-100 flex flex-col justify-between">
      <div>
        {/* Header Bar */}
        <div className="mb-3 flex items-center justify-between border-b border-ink-800 pb-2.5">
          <BrandLogo size="sm" />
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
        <div
          role="tablist"
          aria-label="Popup sections"
          className="mb-4 grid grid-cols-5 gap-1 rounded-lg bg-ink-900 p-1 border border-ink-800 text-[11px]"
        >
          {(
            [
              { id: 'timer', label: 'Focus', icon: Timer },
              { id: 'tasks', label: 'Tasks', icon: CheckSquare },
              { id: 'capture', label: 'Capture', icon: Zap },
              { id: 'stats', label: 'Today', icon: BarChart3 },
              { id: 'audio', label: 'Audio', icon: Headphones },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={cx(
                  'flex flex-col items-center justify-center gap-0.5 rounded-md py-1.5 font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  tab === item.id
                    ? 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)] font-semibold shadow-sm'
                    : 'text-ink-400 hover:text-ink-200 hover:bg-white/5 border border-transparent',
                )}
              >
                <Icon size={13} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: FOCUS TIMER */}
        {tab === 'timer' && (
          <div className="space-y-3 animate-fade-in">
            {session ? (
              <ActiveSession session={session} compact={true} />
            ) : (
              <SessionSetup settings={settings} compact={true} />
            )}
          </div>
        )}

        {/* TAB 2: TODAY'S TASKS */}
        {tab === 'tasks' && (
          <div className="space-y-2.5">
            {todayTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ink-800 p-6 text-center text-xs text-ink-400">
                No pending tasks for today. Use Capture or Dashboard to add tasks.
              </div>
            ) : (
              todayTasks.slice(0, 8).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-ink-800 bg-ink-900 p-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleTask(t.id)}
                    className="flex items-center gap-2 min-w-0 text-left text-ink-100 hover:text-focus"
                  >
                    {t.completed ? (
                      <CheckCircle2 size={15} className="shrink-0 text-focus" />
                    ) : (
                      <Square size={15} className="shrink-0 text-ink-400" />
                    )}
                    <span className="truncate">{t.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void send({
                        type: 'START',
                        goal: t.title,
                        tag: t.tag || 'Deep Work',
                        minutes: t.estimatedMinutes || 25,
                        sensitivity: settings.defaultSensitivity || 'moderate',
                        tasks: [t],
                      });
                      setTab('timer');
                    }}
                    title="Start focus on task"
                    className="shrink-0 rounded-lg bg-[var(--gold-soft)] p-1.5 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--gold-foreground)] transition-colors"
                  >
                    <Play size={11} fill="currentColor" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: QUICK CAPTURE */}
        {tab === 'capture' && (
          <div className="space-y-3">
            <input
              type="text"
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleQuickCapture()}
              placeholder="Capture a thought, task, or distraction..."
              className="w-full rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {(['task', 'idea', 'note', 'reminder', 'distraction'] as const).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setCaptureType(ct)}
                  className={cx(
                    'rounded-lg px-2 py-1 text-[11px] capitalize',
                    captureType === ct
                      ? 'bg-focus/20 text-focus border border-focus/40'
                      : 'border border-ink-800 bg-ink-900 text-ink-400',
                  )}
                >
                  {ct}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleQuickCapture()}
              disabled={!captureText.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-focus py-2 text-xs font-semibold text-ink-950 disabled:opacity-40"
            >
              <Plus size={13} /> Save to Inbox
            </button>
            {captureSaved && (
              <div className="text-center text-[11px] text-focus">
                Saved to Quick Capture Inbox!
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TODAY STATS */}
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
              Open Full Dashboard &rarr;
            </button>
          </div>
        )}

        {/* TAB 5: AMBIENT AUDIO */}
        {tab === 'audio' && <AmbientPlayer compact={true} />}
      </div>

      <div className="mt-4 pt-2 border-t border-ink-800 flex items-center justify-between text-[10px] text-ink-500">
        <span>Zero Telemetry &middot; Local-First</span>
        <span>v1.0.0</span>
      </div>
    </div>
  );
}
