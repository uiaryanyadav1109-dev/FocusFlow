import { useEffect, useState } from 'react';
import { APP_VERSION } from '../shared/config';
import {
  BarChart3,
  Check,
  CheckCircle2,
  CheckSquare,
  Edit2,
  ExternalLink,
  Globe,
  Headphones,
  Play,
  Plus,
  Settings as SettingsIcon,
  Shield,
  ShieldOff,
  Square,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useFocusWorkspace } from '../hooks';
import { ActiveSession } from '../components/focus/ActiveSession';
import { SessionSetup } from '../components/focus/SessionSetup';
import { AmbientPlayer } from '../components/audio/AmbientPlayer';
import { startOfDay, summarize } from '../utils/analytics';
import { calculateStreak } from '../utils/gamification';
import { getLocalDateStr } from '../shared/planner';
import { send } from '../services/client';
import { repo } from '../services/repository';
import { dur } from '../utils/time';
import { isValidDomain, matchRule, normalizeDomain } from '../utils/domains';
import { cx } from '../components/ui/primitives';
import { BrandLogo } from '../components/ui/BrandLogo';
import { SplashLoader } from '../components/ui/SplashLoader';
import type { CaptureType, InboxItem, Rule, Sensitivity, TaskItem, TaskPriority } from '../types';

function openDashboard(hashRoute?: string) {
  const target = hashRoute ? `dashboard.html#app/${hashRoute}` : 'dashboard.html';
  if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
    void chrome.tabs.create({ url: chrome.runtime.getURL(target) });
  } else if (!hashRoute && typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
    void chrome.runtime.openOptionsPage();
  } else {
    window.open(target, '_blank');
  }
}

type PopupTab = 'timer' | 'tasks' | 'blocker' | 'capture' | 'stats' | 'audio';

export function Popup() {
  const { state, error: workspaceError, retry: retryWorkspace } = useFocusWorkspace();
  const [tab, setTab] = useState<PopupTab>('timer');
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  // Quick-add & edit task state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');

  // Quick capture state
  const [captureText, setCaptureText] = useState('');
  const [captureType, setCaptureType] = useState<CaptureType>('task');
  const [addToScratchpad, setAddToScratchpad] = useState(true);
  const [captureSaved, setCaptureSaved] = useState(false);

  // Active tab & blocker state
  const [currentTabInfo, setCurrentTabInfo] = useState<{
    id?: number;
    hostname: string | null;
    domain: string | null;
  }>({ hostname: null, domain: null });
  const [blockDomainInput, setBlockDomainInput] = useState('');
  const [blockerMsg, setBlockerMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    const loadTasks = async () => {
      try {
        const t = await repo.getTasks();
        if (alive) setTasks(t);
      } catch {
        /* handled by workspaceError if storage fails */
      }
    };
    void loadTasks();
    const unsub = repo.subscribe(() => void loadTasks());
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  // Sync theme to document root for light/dark support
  useEffect(() => {
    if (!state?.settings?.theme || typeof document === 'undefined') return;
    const theme =
      state.settings.theme === 'system'
        ? window.matchMedia?.('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : state.settings.theme;
    document.documentElement.dataset.theme = theme;
  }, [state?.settings?.theme]);

  // Detect active tab domain using minimal activeTab permission
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    chrome.tabs
      .query({ active: true, currentWindow: true })
      .then((tabs) => {
        const active = tabs[0];
        if (!active?.url) return;
        try {
          const parsed = new URL(active.url);
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            setCurrentTabInfo({
              id: active.id,
              hostname: parsed.hostname,
              domain: normalizeDomain(parsed.hostname),
            });
          }
        } catch {
          /* non-http tab (chrome://, newtab, etc.) */
        }
      })
      .catch(() => {});
  }, [tab]);

  if (!state) {
    return <SplashLoader compact error={workspaceError} onRetry={retryWorkspace} />;
  }

  const { session, history, settings } = state;
  const now = Date.now();
  const todayKey = getLocalDateStr();
  const today = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTodayCount = tasks.filter(
    (t) => t.completed && t.completedAt && t.completedAt >= startOfDay(now),
  ).length;
  const totalTodayRelevance = pendingTasks.length + completedTodayCount;
  const taskProgressPct =
    totalTodayRelevance > 0 ? Math.round((completedTodayCount / totalTodayRelevance) * 100) : 0;

  const masterBlockingOn = settings.masterBlockingEnabled !== false;
  const enabledRulesCount = settings.rules.filter((r) => r.enabled).length;

  const matchedCurrentRule = currentTabInfo.hostname
    ? matchRule(settings.rules, currentTabInfo.hostname)
    : undefined;
  const isCurrentSiteBlocked = Boolean(
    masterBlockingOn &&
      matchedCurrentRule &&
      matchedCurrentRule.enabled &&
      matchedCurrentRule.action !== 'allow',
  );

  const pingCurrentTab = () => {
    if (
      currentTabInfo.id != null &&
      typeof chrome !== 'undefined' &&
      chrome.tabs?.sendMessage
    ) {
      chrome.tabs.sendMessage(currentTabInfo.id, { type: 'RECHECK' }).catch(() => {});
    }
  };

  const handleAddTask = async () => {
    const title = newTaskTitle.trim();
    if (!title) return;
    const created: TaskItem = {
      id: `task-ext-${Date.now()}`,
      title,
      completed: false,
      status: 'todo',
      priority: newTaskPriority,
      dueDate: newTaskDueDate || undefined,
      createdAt: Date.now(),
    };
    const next = [created, ...tasks];
    setTasks(next);
    setNewTaskTitle('');
    setNewTaskDueDate('');
    await repo.saveTasks(next);
  };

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

  const handleSaveTaskEdit = async (id: string) => {
    const trimmed = editingTaskTitle.trim();
    if (!trimmed) {
      setEditingTaskId(null);
      return;
    }
    const next = tasks.map((t) => (t.id === id ? { ...t, title: trimmed } : t));
    setTasks(next);
    setEditingTaskId(null);
    await repo.saveTasks(next);
  };

  const handleDeleteTask = async (id: string) => {
    const next = tasks.filter((t) => t.id !== id);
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

    if (session && addToScratchpad) {
      const nextScratchpad = session.scratchpad
        ? `${session.scratchpad}\n• ${trimmed}`
        : `• ${trimmed}`;
      await send({ type: 'UPDATE_SCRATCHPAD', text: nextScratchpad });
    }

    setCaptureText('');
    setCaptureSaved(true);
    window.setTimeout(() => setCaptureSaved(false), 2000);
  };

  const handleToggleCurrentSiteBlock = async () => {
    const domain = matchedCurrentRule?.domain || currentTabInfo.domain;
    if (!domain) return;
    const exists = settings.rules.find((r) => r.domain === domain);
    let nextRules: Rule[];
    if (exists) {
      const nextEnabled = !exists.enabled;
      nextRules = settings.rules.map((r) =>
        r.domain === domain ? { ...r, enabled: nextEnabled } : r,
      );
      setBlockerMsg({
        text: nextEnabled
          ? `Rule enabled for ${domain}.`
          : `Unblocked ${domain}.`,
      });
    } else {
      nextRules = [{ domain, category: 'Custom', enabled: true, action: 'nudge' }, ...settings.rules];
      setBlockerMsg({ text: `Added ${domain} to blocklist.` });
    }
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
  };

  const handleAddBlockDomain = async () => {
    const normalized = normalizeDomain(blockDomainInput);
    if (!normalized || !isValidDomain(normalized)) {
      setBlockerMsg({ text: 'Enter a valid domain (e.g. youtube.com).', isError: true });
      return;
    }
    const exists = settings.rules.some((r) => r.domain === normalized);
    const nextRules: Rule[] = exists
      ? settings.rules.map((r) => (r.domain === normalized ? { ...r, enabled: true } : r))
      : [{ domain: normalized, category: 'Custom', enabled: true, action: 'nudge' }, ...settings.rules];
    await repo.saveSettings({ ...settings, rules: nextRules });
    setBlockDomainInput('');
    setBlockerMsg({ text: `Shield rule saved for ${normalized}.` });
    pingCurrentTab();
  };

  const handleToggleRule = async (domain: string) => {
    const nextRules = settings.rules.map((r) =>
      r.domain === domain ? { ...r, enabled: !r.enabled } : r,
    );
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
  };

  const handleDeleteRule = async (domain: string) => {
    const nextRules = settings.rules.filter((r) => r.domain !== domain);
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
  };

  const sessionStatusLabel = !session
    ? 'Ready'
    : session.status === 'active'
      ? 'Focusing'
      : session.status === 'break'
        ? 'Break'
        : session.status === 'paused'
          ? 'Paused'
          : 'Reflect';

  const inputClass =
    'rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--gold)] focus:outline-none';

  return (
    <div className="w-[380px] max-w-full max-h-[580px] overflow-y-auto bg-[var(--background)] p-3.5 text-[var(--foreground)] flex flex-col justify-between">
      <div>
        {/* Header Bar */}
        <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size="sm" />
            <span
              className={cx(
                'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                session?.status === 'active'
                  ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                  : session?.status === 'break'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
              )}
            >
              {sessionStatusLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTab('blocker')}
              title={
                masterBlockingOn
                  ? `Website Shield ON (${enabledRulesCount} active rules)`
                  : 'Website Shield OFF'
              }
              className={cx(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors',
                masterBlockingOn
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-muted)]',
              )}
            >
              {masterBlockingOn ? <Shield size={11} /> : <ShieldOff size={11} />}
              <span>{enabledRulesCount}</span>
            </button>

            <button
              type="button"
              onClick={() => openDashboard('settings')}
              title="Open FocusFlow Settings"
              aria-label="Open FocusFlow Settings"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              <SettingsIcon size={12} />
            </button>

            <button
              type="button"
              onClick={() => openDashboard()}
              title="Open Full Dashboard"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              <span>App</span>
              <ExternalLink size={11} />
            </button>
          </div>
        </div>

        {/* Compact Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Popup sections"
          className="mb-3.5 grid grid-cols-6 gap-1 rounded-xl bg-[var(--surface)] p-1 border border-[var(--border)] text-[10px]"
        >
          {(
            [
              { id: 'timer', label: 'Focus', icon: Timer },
              { id: 'tasks', label: 'Tasks', icon: CheckSquare },
              { id: 'blocker', label: 'Shield', icon: Shield },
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
                  'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]',
                  tab === item.id
                    ? 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)] font-semibold'
                    : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] border border-transparent',
                )}
              >
                <Icon size={12} />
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

            {/* Compact Today Progress Strip */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--foreground-secondary)]">
                  Sessions today:{' '}
                  <strong className="text-[var(--foreground)]">{today.completed}</strong>
                </span>
                <span className="text-[var(--foreground-secondary)]">
                  Tasks:{' '}
                  <strong className="text-[var(--foreground)]">
                    {completedTodayCount}/{totalTodayRelevance}
                  </strong>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                <div
                  className="h-full rounded-full bg-[var(--gold)] transition-all duration-300"
                  style={{ width: `${taskProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUICK TASK MANAGEMENT */}
        {tab === 'tasks' && (
          <div className="space-y-3">
            {/* Quick-Add Form */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleAddTask()}
                  placeholder="Add a task..."
                  aria-label="New task title"
                  className={cx(inputClass, 'flex-1 min-w-0')}
                />
                <button
                  type="button"
                  onClick={() => void handleAddTask()}
                  disabled={!newTaskTitle.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--gold)] px-2.5 py-1.5 text-xs font-semibold text-[var(--gold-foreground)] disabled:opacity-40 shrink-0"
                >
                  <Plus size={13} /> Add
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
                  {(['low', 'medium', 'high'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewTaskPriority(p)}
                      className={cx(
                        'rounded-md border px-2 py-0.5 capitalize transition-colors',
                        newTaskPriority === p
                          ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)] font-semibold'
                          : 'border-[var(--border)] text-[var(--foreground-muted)] hover:text-[var(--foreground)]',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  value={newTaskDueDate}
                  min={todayKey}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                  aria-label="Due date"
                  className={cx(inputClass, 'py-0.5 px-1.5 text-[10px]')}
                />
              </div>
            </div>

            {/* Task List */}
            {tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--foreground-muted)]">
                No tasks yet. Add one above or open the full task manager.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-0.5">
                {tasks.slice(0, 12).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleTask(t.id)}
                        aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                        className="shrink-0 text-[var(--foreground-secondary)] hover:text-[var(--gold)]"
                      >
                        {t.completed ? (
                          <CheckCircle2 size={15} className="text-[var(--gold)]" />
                        ) : (
                          <Square size={15} />
                        )}
                      </button>

                      {editingTaskId === t.id ? (
                        <input
                          type="text"
                          value={editingTaskTitle}
                          onChange={(e) => setEditingTaskTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleSaveTaskEdit(t.id);
                            if (e.key === 'Escape') setEditingTaskId(null);
                          }}
                          onBlur={() => void handleSaveTaskEdit(t.id)}
                          autoFocus
                          className={cx(inputClass, 'flex-1 py-0.5 px-1.5 text-xs')}
                        />
                      ) : (
                        <div className="min-w-0 flex-1">
                          <div
                            className={cx(
                              'truncate font-medium',
                              t.completed && 'line-through text-[var(--foreground-muted)]',
                            )}
                          >
                            {t.title}
                          </div>
                          {(t.priority || t.dueDate) && (
                            <div className="flex items-center gap-1.5 text-[10px] text-[var(--foreground-muted)]">
                              {t.priority && <span className="capitalize">{t.priority}</span>}
                              {t.dueDate && <span>· {t.dueDate}</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!t.completed && (
                        <button
                          type="button"
                          onClick={() => {
                            void send({
                              type: 'START',
                              goal: t.title,
                              tag: t.tag || 'Deep Work',
                              minutes: t.estimatedMinutes || settings.defaultFocusDuration || 25,
                              sensitivity: settings.defaultSensitivity || 'moderate',
                              tasks: [t],
                            });
                            setTab('timer');
                          }}
                          title="Start focus on task"
                          className="rounded-md bg-[var(--gold-soft)] p-1 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--gold-foreground)] transition-colors"
                        >
                          <Play size={11} fill="currentColor" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(t.id);
                          setEditingTaskTitle(t.title);
                        }}
                        title="Edit task"
                        className="rounded-md p-1 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(t.id)}
                        title="Delete task"
                        className="rounded-md p-1 text-[var(--foreground-muted)] hover:text-rose-400"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => openDashboard('tasks')}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-[11px] font-medium text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              Open Complete Task Manager &rarr;
            </button>
          </div>
        )}

        {/* TAB 3: SMART WEBSITE BLOCKER */}
        {tab === 'blocker' && (
          <div className="space-y-3">
            {/* Current Active Tab Quick Action */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe size={14} className="text-[var(--gold)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)]">
                      Current Website
                    </div>
                    <div className="text-xs font-semibold truncate">
                      {currentTabInfo.domain || 'No web page active'}
                    </div>
                  </div>
                </div>
                {currentTabInfo.domain && (
                  <button
                    type="button"
                    onClick={() => void handleToggleCurrentSiteBlock()}
                    className={cx(
                      'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0',
                      isCurrentSiteBlocked
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
                    )}
                  >
                    {isCurrentSiteBlocked ? 'Unblock Site' : 'Block Site'}
                  </button>
                )}
              </div>
              {currentTabInfo.domain && (
                <div className="text-[11px] text-[var(--foreground-secondary)]">
                  Status:{' '}
                  {isCurrentSiteBlocked
                    ? session?.status === 'active'
                      ? 'Actively shielded right now'
                      : 'Rule active (enforced when focus session starts)'
                    : !masterBlockingOn
                      ? 'Master Shield is disabled'
                      : 'Not blocked'}
                </div>
              )}
            </div>

            {/* Master Shield + Mode */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => void send({ type: 'TOGGLE_MASTER_BLOCKING', enabled: !masterBlockingOn })}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium',
                  masterBlockingOn
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-[var(--border)] text-[var(--foreground-muted)]',
                )}
              >
                {masterBlockingOn ? <Shield size={12} /> : <ShieldOff size={12} />}
                <span>{masterBlockingOn ? 'Shield On' : 'Shield Off'}</span>
              </button>

              <select
                value={settings.defaultSensitivity}
                onChange={(e) =>
                  void repo.saveSettings({
                    ...settings,
                    defaultSensitivity: e.target.value as Sensitivity,
                  })
                }
                aria-label="Blocking sensitivity mode"
                className={cx(inputClass, 'py-1 text-[11px]')}
              >
                <option value="gentle">Gentle Mode</option>
                <option value="moderate">Moderate Mode</option>
                <option value="strict">Strict Mode</option>
              </select>
            </div>

            {/* Add Domain */}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={blockDomainInput}
                onChange={(e) => setBlockDomainInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAddBlockDomain()}
                placeholder="Add domain (e.g. reddit.com)"
                aria-label="Domain to block"
                className={cx(inputClass, 'flex-1')}
              />
              <button
                type="button"
                onClick={() => void handleAddBlockDomain()}
                disabled={!blockDomainInput.trim()}
                className="rounded-lg bg-[var(--gold)] px-2.5 py-1.5 text-xs font-semibold text-[var(--gold-foreground)] disabled:opacity-40"
              >
                Add
              </button>
            </div>

            {blockerMsg && (
              <div
                className={cx(
                  'text-[11px] px-2 py-1 rounded-lg border',
                  blockerMsg.isError
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                    : 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]',
                )}
              >
                {blockerMsg.text}
              </div>
            )}

            {/* Blocklist */}
            <div className="space-y-1 max-h-[150px] overflow-y-auto pr-0.5">
              {settings.rules.map((r) => (
                <div
                  key={r.domain}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleRule(r.domain)}
                    className="flex items-center gap-2 min-w-0 text-left"
                  >
                    <span
                      className={cx(
                        'h-2 w-2 rounded-full shrink-0',
                        r.enabled ? 'bg-emerald-400' : 'bg-zinc-500',
                      )}
                    />
                    <span className="truncate font-medium">{r.domain}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] text-[var(--foreground-muted)]">
                      {r.enabled ? 'On' : 'Off'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRule(r.domain)}
                      aria-label={`Remove ${r.domain}`}
                      className="p-0.5 text-[var(--foreground-muted)] hover:text-rose-400"
                    >
                      <X size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: QUICK DISTRACTION CAPTURE */}
        {tab === 'capture' && (
          <div className="space-y-3">
            <input
              type="text"
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleQuickCapture()}
              placeholder="Capture a distracting thought, task, or note..."
              aria-label="Quick capture input"
              className={cx(inputClass, 'w-full py-2')}
            />
            <div className="flex flex-wrap gap-1.5">
              {(['task', 'idea', 'note', 'reminder', 'distraction'] as const).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setCaptureType(ct)}
                  className={cx(
                    'rounded-lg px-2 py-1 text-[11px] capitalize border',
                    captureType === ct
                      ? 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)] font-semibold'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
                  )}
                >
                  {ct}
                </button>
              ))}
            </div>

            {session && (
              <label className="flex items-center gap-2 text-[11px] text-[var(--foreground-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={addToScratchpad}
                  onChange={(e) => setAddToScratchpad(e.target.checked)}
                  className="accent-[var(--gold)]"
                />
                <span>Also append to active session scratchpad</span>
              </label>
            )}

            <button
              type="button"
              onClick={() => void handleQuickCapture()}
              disabled={!captureText.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--gold)] py-2 text-xs font-semibold text-[var(--gold-foreground)] disabled:opacity-40"
            >
              <Plus size={13} /> Save &amp; Return to Focus
            </button>
            {captureSaved && (
              <div className="flex items-center justify-center gap-1 text-[11px] text-[var(--gold)]">
                <Check size={12} /> Saved!
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TODAY STATS */}
        {tab === 'stats' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-xl font-semibold tabular-nums">
                  {dur(today.focusedMs)}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)]">
                  Focused Today
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="text-xl font-semibold tabular-nums text-[var(--gold)]">
                  {streak.currentStreak}d
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)]">
                  Current Streak
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs space-y-1.5">
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>Completed Sessions</span>
                <span className="font-semibold text-[var(--foreground)]">{today.completed}</span>
              </div>
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>Tasks Completed Today</span>
                <span className="font-semibold text-[var(--foreground)]">
                  {completedTodayCount}/{totalTodayRelevance}
                </span>
              </div>
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>Distractions Heeded</span>
                <span className="font-semibold text-[var(--gold)]">{today.heeded}</span>
              </div>
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>Shielded Rules</span>
                <span className="font-semibold text-[var(--foreground)]">
                  {enabledRulesCount} sites
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openDashboard()}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 text-xs font-medium text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              Open Full Dashboard &rarr;
            </button>
          </div>
        )}

        {/* TAB 6: AMBIENT AUDIO */}
        {tab === 'audio' && <AmbientPlayer compact={true} />}
      </div>

      <div className="mt-3.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--foreground-muted)]">
        <span>Local-First &middot; Zero Telemetry</span>
        <span>v{APP_VERSION}</span>
      </div>
    </div>
  );
}
