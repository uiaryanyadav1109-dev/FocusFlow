import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  CheckSquare,
  Cloud,
  CloudOff,
  Edit2,
  ExternalLink,
  Globe,
  Headphones,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  Play,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  Shield,
  ShieldOff,
  Square,
  Sun,
  Timer,
  Trash2,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import { APP_VERSION, PRODUCTION_APP_URL } from '../shared/config';
import { useFocusWorkspace } from '../hooks';
import { ActiveSession } from '../components/focus/ActiveSession';
import { SessionSetup } from '../components/focus/SessionSetup';
const AmbientPlayer = lazy(() =>
  import('../components/audio/AmbientPlayer').then((m) => ({ default: m.AmbientPlayer })),
);
import { ExtensionAuthView } from '../components/extension/ExtensionAuthView';
import { startOfDay, summarize } from '../utils/analytics';
import { calculateStreak } from '../utils/gamification';
import { send } from '../services/client';
import { repo } from '../services/repository';
import { authService, isSupabaseConfigured, type SupabaseSession } from '../services/supabase';
import { performCloudSync } from '../services/cloudSync';
import { subscribeRealtimeSync } from '../services/realtimeSync';
import { persistenceManager, type SaveStatusSnapshot } from '../services/persistenceManager';
import { dur } from '../utils/time';
import { isValidDomain, matchRule, normalizeDomain } from '../utils/domains';
import { cx } from '../components/ui/primitives';
import { BrandLogo } from '../components/ui/BrandLogo';
import { SplashLoader } from '../components/ui/SplashLoader';
import type {
  CaptureType,
  InboxItem,
  Rule,
  Settings,
  TaskItem,
  TaskPriority,
} from '../types';

function openExternalUrl(url: string) {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    void chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

function openExtensionDashboard(hashRoute?: string) {
  const target = hashRoute ? `dashboard.html#app/${hashRoute}` : 'dashboard.html';
  if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
    void chrome.tabs.create({ url: chrome.runtime.getURL(target) });
  } else if (!hashRoute && typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
    void chrome.runtime.openOptionsPage();
  } else {
    window.open(target, '_blank');
  }
}

type PopupTab = 'overview' | 'timer' | 'tasks' | 'blocker' | 'capture' | 'settings';

export function Popup() {
  const [authSession, setAuthSession] = useState<SupabaseSession | null>(() =>
    authService.getSession(),
  );
  const [authInitialMode, setAuthInitialMode] = useState<'welcome' | 'login'>('welcome');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { state, error: workspaceError, retry: retryWorkspace } = useFocusWorkspace();
  const [tab, setTab] = useState<PopupTab>('overview');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [showAudioDrawer, setShowAudioDrawer] = useState(false);

  // Sync & online status
  const [saveSnapshot, setSaveSnapshot] = useState<SaveStatusSnapshot>(() =>
    persistenceManager.getSnapshot(),
  );
  const [syncingNow, setSyncingNow] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  // Quick-add & edit task state (existing TaskItem model)
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');

  // Quick capture state
  const [captureText, setCaptureText] = useState('');
  const [captureType, setCaptureType] = useState<CaptureType>('distraction');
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

  // Subscribe to auth state changes
  useEffect(() => {
    const unsub = authService.onAuthStateChange((s) => {
      setAuthSession(s);
    });
    return unsub;
  }, []);

  // Refresh expiring token on popup open
  useEffect(() => {
    const s = authService.getSession();
    if (!s || !isSupabaseConfigured) return;
    const nowSec = Math.floor(Date.now() / 1000);
    if ((s.expires_at ?? 0) <= nowSec + 60) {
      void authService.refreshSession();
    }
  }, []);

  // Subscribe to persistenceManager & online/offline status
  useEffect(() => {
    const unsub = persistenceManager.subscribe((snap) => {
      setSaveSnapshot(snap);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const triggerSync = useCallback(async (manual = false) => {
    if (!authService.getSession() || !isSupabaseConfigured) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (manual) setSyncFeedback('Offline — changes queued locally.');
      return;
    }
    setSyncingNow(true);
    if (manual) setSyncFeedback(null);
    try {
      const res = await performCloudSync();
      if (manual) {
        setSyncFeedback(res.message);
        window.setTimeout(() => setSyncFeedback(null), 3500);
      }
    } finally {
      setSyncingNow(false);
    }
  }, []);

  // Sync on open, reconnect, realtime changes, or when popup regains visibility
  useEffect(() => {
    if (authSession && isOnline && isSupabaseConfigured) {
      void triggerSync(false);
    }
    const unsubRealtime =
      authSession && isOnline && isSupabaseConfigured
        ? subscribeRealtimeSync(() => void triggerSync(false))
        : () => {};
    const onVisible = () => {
      if (document.visibilityState === 'visible' && authSession && isOnline && isSupabaseConfigured) {
        void triggerSync(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubRealtime();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authSession?.user?.id, isOnline, triggerSync]);

  // Load tasks & subscribe to repo changes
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
  }, [authSession?.user?.id]);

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

  // Require authenticated FocusFlow account
  if (!authSession) {
    return (
      <ExtensionAuthView
        initialMode={authInitialMode}
        onAuthenticated={() => {
          setAuthSession(authService.getSession());
          setAuthInitialMode('welcome');
          retryWorkspace();
        }}
        onOpenWebsite={(url) => openExternalUrl(url || PRODUCTION_APP_URL)}
      />
    );
  }

  if (!state) {
    return <SplashLoader compact error={workspaceError} onRetry={retryWorkspace} />;
  }

  const { session, history, settings } = state;
  const now = Date.now();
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

  const userDisplayName =
    authSession.user.user_metadata?.display_name ||
    authSession.user.user_metadata?.full_name ||
    authSession.user.email?.split('@')[0] ||
    'Focus User';

  const pingCurrentTab = () => {
    if (
      currentTabInfo.id != null &&
      typeof chrome !== 'undefined' &&
      chrome.tabs?.sendMessage
    ) {
      chrome.tabs.sendMessage(currentTabInfo.id, { type: 'RECHECK' }).catch(() => {});
    }
  };

  const handleQuickStartFocus = async () => {
    await send({
      type: 'START',
      goal: pendingTasks[0]?.title || 'Focused Work Sprint',
      tag: 'Deep Work',
      minutes: settings.defaultFocusDuration || 25,
      sensitivity: settings.defaultSensitivity || 'moderate',
    });
    setTab('timer');
    void triggerSync(false);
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const next = [created, ...tasks];
    setTasks(next);
    setNewTaskTitle('');
    await repo.saveTasks(next);
    void triggerSync(false);
  };

  const handleToggleTask = async (id: string) => {
    const ts = Date.now();
    const next = tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            completed: !t.completed,
            status: (!t.completed ? 'completed' : 'todo') as TaskItem['status'],
            completedAt: !t.completed ? ts : undefined,
            updatedAt: ts,
          }
        : t,
    );
    setTasks(next);
    await repo.saveTasks(next);
    void triggerSync(false);
  };

  const handleSaveTaskEdit = async (id: string) => {
    const trimmed = editingTaskTitle.trim();
    if (!trimmed) {
      setEditingTaskId(null);
      return;
    }
    const next = tasks.map((t) =>
      t.id === id ? { ...t, title: trimmed, updatedAt: Date.now() } : t,
    );
    setTasks(next);
    setEditingTaskId(null);
    await repo.saveTasks(next);
    void triggerSync(false);
  };

  const handleDeleteTask = async (id: string) => {
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    await repo.saveTasks(next);
    void triggerSync(false);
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
    void triggerSync(false);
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
        text: `${domain} ${nextEnabled ? 'shielded' : 'unshielded'}.`,
      });
    } else {
      nextRules = [{ domain, category: 'Custom', enabled: true, action: 'nudge' }, ...settings.rules];
      setBlockerMsg({ text: `Added ${domain} to Website Shield.` });
    }
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
    void triggerSync(false);
    window.setTimeout(() => setBlockerMsg(null), 2500);
  };

  const handleAddRule = async () => {
    const raw = blockDomainInput.trim();
    const dom = normalizeDomain(raw);
    if (!dom || !isValidDomain(dom)) {
      setBlockerMsg({ text: 'Enter a valid domain (e.g. youtube.com).', isError: true });
      return;
    }
    if (settings.rules.some((r) => r.domain === dom)) {
      setBlockerMsg({ text: `${dom} is already in your blocklist.`, isError: true });
      return;
    }
    const nextRules: Rule[] = [
      { domain: dom, category: 'Custom', enabled: true, action: 'nudge' },
      ...settings.rules,
    ];
    await repo.saveSettings({ ...settings, rules: nextRules });
    setBlockDomainInput('');
    setBlockerMsg({ text: `Added ${dom} to Website Shield.` });
    pingCurrentTab();
    void triggerSync(false);
    window.setTimeout(() => setBlockerMsg(null), 2500);
  };

  const handleToggleRule = async (domain: string) => {
    const nextRules = settings.rules.map((r) =>
      r.domain === domain ? { ...r, enabled: !r.enabled } : r,
    );
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
    void triggerSync(false);
  };

  const handleDeleteRule = async (domain: string) => {
    const nextRules = settings.rules.filter((r) => r.domain !== domain);
    await repo.saveSettings({ ...settings, rules: nextRules });
    pingCurrentTab();
    void triggerSync(false);
  };

  const handleUpdateTheme = async (theme: Settings['theme']) => {
    await repo.saveSettings({ ...settings, theme });
    void triggerSync(false);
  };

  const handleToggleNotifications = async () => {
    await repo.saveSettings({ ...settings, notifications: !settings.notifications });
    void triggerSync(false);
  };

  const handleSignOut = async (scope: 'local' | 'global' = 'local', switchAccount = false) => {
    if (saveSnapshot.pendingSync && isOnline && isSupabaseConfigured) {
      await triggerSync(false);
    }
    await authService.signOut(scope);
    setLogoutConfirmOpen(false);
    setAuthInitialMode(switchAccount ? 'login' : 'welcome');
    setAuthSession(null);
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

  const syncBadgeLabel = !isOnline
    ? 'Offline'
    : syncingNow || saveSnapshot.state === 'syncing'
      ? 'Syncing...'
      : saveSnapshot.state === 'error'
        ? 'Sync Error'
        : !isSupabaseConfigured
          ? 'Local'
          : saveSnapshot.pendingSync
            ? 'Pending'
            : 'Synced';

  const inputClass =
    'rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--gold)] focus:outline-none';

  return (
    <div className="w-[400px] max-w-full max-h-[580px] overflow-y-auto bg-[var(--background)] p-3.5 text-[var(--foreground)] flex flex-col justify-between">
      <div>
        {/* Header Bar */}
        <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2.5 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size="sm" />
            <span
              className={cx(
                'rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0',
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
              onClick={() => void triggerSync(true)}
              title={`Cloud sync status: ${syncBadgeLabel}. Click to sync now.`}
              className={cx(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors',
                !isOnline || saveSnapshot.state === 'error'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              {!isOnline ? (
                <CloudOff size={10} />
              ) : (
                <Cloud size={10} className={syncingNow ? 'animate-pulse text-[var(--gold)]' : ''} />
              )}
              <span>{syncBadgeLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              title={`Signed in as ${userDisplayName}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] max-w-[96px]"
            >
              <UserIcon size={10} className="shrink-0 text-[var(--gold)]" />
              <span className="truncate">{userDisplayName}</span>
            </button>

            <button
              type="button"
              onClick={() => openExternalUrl(`${PRODUCTION_APP_URL}#app/overview`)}
              title="Open Full FocusFlow Website"
              aria-label="Open Full FocusFlow Website"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              <ExternalLink size={11} />
            </button>
          </div>
        </div>

        {/* 6-Tab Navigation */}
        <div
          role="tablist"
          aria-label="Popup sections"
          className="mb-3.5 grid grid-cols-6 gap-1 rounded-xl bg-[var(--surface)] p-1 border border-[var(--border)] text-[10px]"
        >
          {(
            [
              { id: 'overview', label: 'Home', icon: LayoutDashboard },
              { id: 'timer', label: 'Focus', icon: Timer },
              { id: 'tasks', label: 'Tasks', icon: CheckSquare },
              { id: 'blocker', label: 'Shield', icon: Shield },
              { id: 'capture', label: 'Capture', icon: Zap },
              { id: 'settings', label: 'Account', icon: SettingsIcon },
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

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-2.5 animate-fade-in">
            {/* Active Session or Quick Start Card */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-[var(--foreground-muted)] font-semibold">
                  {session ? `Active · ${sessionStatusLabel}` : 'Focus Workspace'}
                </span>
                <span
                  className={cx(
                    'inline-flex items-center gap-1 text-[10px] font-medium',
                    masterBlockingOn ? 'text-emerald-400' : 'text-[var(--foreground-muted)]',
                  )}
                >
                  {masterBlockingOn ? <Shield size={10} /> : <ShieldOff size={10} />}
                  {masterBlockingOn ? `${enabledRulesCount} shielded` : 'Shield off'}
                </span>
              </div>

              {session ? (
                <ActiveSession session={session} compact={true} />
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {pendingTasks[0]?.title || 'Ready for deep work'}
                    </div>
                    <div className="text-[11px] text-[var(--foreground-secondary)]">
                      {settings.defaultFocusDuration || 25}m Pomodoro sprint
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleQuickStartFocus()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-3 py-1.5 text-xs font-semibold text-[var(--gold-foreground)] shrink-0"
                  >
                    <Play size={11} /> Start
                  </button>
                </div>
              )}
            </div>

            {/* Today's Productivity Summary */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
                <div className="text-sm font-semibold tabular-nums">{dur(today.focusedMs)}</div>
                <div className="text-[10px] text-[var(--foreground-muted)]">Focused</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
                <div className="text-sm font-semibold tabular-nums">
                  {completedTodayCount}/{totalTodayRelevance}
                </div>
                <div className="text-[10px] text-[var(--foreground-muted)]">Tasks</div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
                <div className="text-sm font-semibold tabular-nums text-[var(--gold)]">
                  {streak.currentStreak}d
                </div>
                <div className="text-[10px] text-[var(--foreground-muted)]">Streak</div>
              </div>
            </div>

            {/* Quick Navigation Shortcuts */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => openExternalUrl(`${PRODUCTION_APP_URL}#app/overview`)}
                className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                <span>Open Dashboard</span>
                <ExternalLink size={11} />
              </button>
              <button
                type="button"
                onClick={() => openExternalUrl(`${PRODUCTION_APP_URL}#app/analytics`)}
                className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                <span className="inline-flex items-center gap-1">
                  <BarChart3 size={11} /> Analytics
                </span>
                <ExternalLink size={11} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: FOCUS TIMER */}
        {tab === 'timer' && (
          <div className="space-y-3 animate-fade-in">
            {session ? (
              <ActiveSession session={session} compact={true} />
            ) : (
              <SessionSetup settings={settings} compact={true} />
            )}

            <button
              type="button"
              onClick={() => setShowAudioDrawer((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Headphones size={12} className="text-[var(--gold)]" />
                Ambient Sound Studio
              </span>
              <span className="text-[10px]">{showAudioDrawer ? 'Hide' : 'Show'}</span>
            </button>

            {showAudioDrawer && (
              <Suspense
                fallback={
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center text-[11px] text-[var(--foreground-muted)]">
                    Loading Ambient Studio...
                  </div>
                }
              >
                <AmbientPlayer compact={true} />
              </Suspense>
            )}
          </div>
        )}

        {/* TAB 3: EXISTING TASKS */}
        {tab === 'tasks' && (
          <div className="space-y-2.5 animate-fade-in">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAddTask()}
                placeholder="Add a task..."
                aria-label="New task title"
                className={cx(inputClass, 'flex-1')}
              />
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                aria-label="New task priority"
                className={cx(inputClass, 'px-1.5')}
              >
                <option value="high">High</option>
                <option value="medium">Med</option>
                <option value="low">Low</option>
              </select>
              <button
                type="button"
                onClick={() => void handleAddTask()}
                disabled={!newTaskTitle.trim()}
                aria-label="Add task"
                className="rounded-lg bg-[var(--gold)] px-2.5 py-1.5 text-xs font-semibold text-[var(--gold-foreground)] disabled:opacity-40"
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full rounded-full bg-[var(--gold)] transition-all duration-300"
                style={{ width: `${taskProgressPct}%` }}
              />
            </div>

            {tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--foreground-muted)]">
                No tasks yet. Add one above or sync with the website.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-0.5">
                {tasks.slice(0, 20).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => void handleToggleTask(t.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      {t.completed ? (
                        <CheckCircle2 size={14} className="shrink-0 text-[var(--gold)]" />
                      ) : (
                        <Square size={14} className="shrink-0 text-[var(--foreground-muted)]" />
                      )}
                      {editingTaskId === t.id ? (
                        <input
                          type="text"
                          value={editingTaskTitle}
                          onChange={(e) => setEditingTaskTitle(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleSaveTaskEdit(t.id);
                            if (e.key === 'Escape') setEditingTaskId(null);
                          }}
                          onBlur={() => void handleSaveTaskEdit(t.id)}
                          autoFocus
                          className={cx(inputClass, 'py-0.5 w-full')}
                        />
                      ) : (
                        <span
                          className={cx(
                            'truncate',
                            t.completed && 'line-through text-[var(--foreground-muted)]',
                          )}
                        >
                          {t.title}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(t.id);
                          setEditingTaskTitle(t.title);
                        }}
                        aria-label={`Edit ${t.title}`}
                        className="p-1 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(t.id)}
                        aria-label={`Delete ${t.title}`}
                        className="p-1 text-[var(--foreground-muted)] hover:text-rose-400"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: WEBSITE BLOCKER */}
        {tab === 'blocker' && (
          <div className="space-y-2.5 animate-fade-in">
            {/* Master Blocking Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <div className="text-xs">
                <div className="font-semibold">Website Shield</div>
                <div className="text-[10px] text-[var(--foreground-muted)]">
                  {masterBlockingOn ? `${enabledRulesCount} active rules` : 'Paused across browser'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void send({ type: 'TOGGLE_MASTER_BLOCKING', enabled: !masterBlockingOn });
                  pingCurrentTab();
                }}
                className={cx(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-semibold',
                  masterBlockingOn
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                )}
              >
                {masterBlockingOn ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Active Tab Domain */}
            {currentTabInfo.domain && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe size={13} className="shrink-0 text-[var(--gold)]" />
                  <span className="truncate font-medium">{currentTabInfo.domain}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleCurrentSiteBlock()}
                  className={cx(
                    'rounded-lg px-2.5 py-1 text-[11px] font-semibold shrink-0',
                    isCurrentSiteBlocked
                      ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      : 'bg-[var(--gold)] text-[var(--gold-foreground)]',
                  )}
                >
                  {isCurrentSiteBlocked ? 'Unshield' : 'Shield Site'}
                </button>
              </div>
            )}

            {/* Add Domain */}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={blockDomainInput}
                onChange={(e) => setBlockDomainInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAddRule()}
                placeholder="Add domain (e.g. x.com)"
                aria-label="Block domain input"
                className={cx(inputClass, 'flex-1')}
              />
              <button
                type="button"
                onClick={() => void handleAddRule()}
                className="rounded-lg bg-[var(--gold)] px-2.5 py-1.5 text-xs font-semibold text-[var(--gold-foreground)]"
              >
                <Plus size={14} />
              </button>
            </div>

            {blockerMsg && (
              <div
                role="status"
                aria-live="polite"
                className={cx(
                  'text-[11px] px-2.5 py-1.5 rounded-lg border',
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
                  <div className="flex items-center gap-1.5 shrink-0">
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

        {/* TAB 5: QUICK DISTRACTION CAPTURE */}
        {tab === 'capture' && (
          <div className="space-y-3 animate-fade-in">
            <input
              type="text"
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                  void handleQuickCapture();
                }
              }}
              placeholder="Capture a distracting thought, note, or task..."
              aria-label="Quick capture input"
              className={cx(inputClass, 'w-full py-2')}
            />
            <div className="flex flex-wrap gap-1.5">
              {(['distraction', 'task', 'idea', 'note', 'reminder'] as const).map((ct) => (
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
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-center gap-1 text-[11px] text-[var(--gold)]"
              >
                <Check size={12} /> Saved to your account!
              </div>
            )}
          </div>
        )}

        {/* TAB 6: ACCOUNT & SETTINGS */}
        {tab === 'settings' && (
          <div className="space-y-2.5 animate-fade-in">
            {/* Account Card */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{userDisplayName}</div>
                  <div className="text-[11px] text-[var(--foreground-muted)] truncate">
                    {authSession.user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void triggerSync(true)}
                  disabled={syncingNow}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--gold-border)] disabled:opacity-50 shrink-0"
                >
                  <RefreshCw size={11} className={syncingNow ? 'animate-spin' : ''} />
                  <span>{syncingNow ? 'Syncing' : 'Sync Now'}</span>
                </button>
              </div>
              <div className="text-[10px] text-[var(--foreground-muted)]">
                {saveSnapshot.lastSyncedAt
                  ? `Last synced: ${new Date(saveSnapshot.lastSyncedAt).toLocaleTimeString()}`
                  : isSupabaseConfigured
                    ? 'Connected to FocusFlow Cloud'
                    : 'Local workspace mode'}
              </div>
              {syncFeedback && (
                <div role="status" aria-live="polite" className="text-[11px] text-[var(--gold)]">
                  {syncFeedback}
                </div>
              )}
            </div>

            {/* Theme Preference */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--foreground-secondary)]">
                Theme (Account)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'system', label: 'System', icon: Monitor },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void handleUpdateTheme(item.id)}
                      className={cx(
                        'inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px]',
                        settings.theme === item.id
                          ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
                      )}
                    >
                      <Icon size={11} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notification Preference */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <Bell size={12} className="text-[var(--gold)]" />
                <span>Desktop Notifications</span>
              </span>
              <button
                type="button"
                onClick={() => void handleToggleNotifications()}
                className={cx(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-semibold',
                  settings.notifications
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-muted)]',
                )}
              >
                {settings.notifications ? 'On' : 'Off'}
              </button>
            </div>

            {/* Links & Sign Out */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => openExtensionDashboard('settings')}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                Extension Options
              </button>
              <button
                type="button"
                onClick={() => openExternalUrl(`${PRODUCTION_APP_URL}#app/settings`)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
              >
                Web Settings
              </button>
            </div>

            {!logoutConfirmOpen ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleSignOut('local', true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--gold-border)]"
                >
                  <UserIcon size={12} /> Switch Account
                </button>
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/15"
                >
                  <LogOut size={12} /> Sign Out
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-2.5 text-xs">
                <p className="text-[11px] text-[var(--foreground)] leading-relaxed">
                  Signing out will disconnect this extension from your FocusFlow account. Your saved
                  productivity data will remain safely associated with your account.
                </p>
                {saveSnapshot.pendingSync && !isOnline && (
                  <p className="text-[10px] text-amber-400">
                    Offline pending changes are preserved locally for this account.
                  </p>
                )}
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleSignOut('local', false)}
                    className="w-full rounded-lg bg-rose-500 py-1.5 text-[11px] font-semibold text-white hover:opacity-95"
                  >
                    Sign Out (This Extension)
                  </button>
                  {isSupabaseConfigured && (
                    <button
                      type="button"
                      onClick={() => void handleSignOut('global', false)}
                      className="w-full rounded-lg border border-rose-500/40 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/15"
                    >
                      Sign Out All Devices (Website &amp; Extension)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(false)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-[11px] text-[var(--foreground-secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-3.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--foreground-muted)]">
        <button
          type="button"
          onClick={() => openExternalUrl(`${PRODUCTION_APP_URL}#app`)}
          className="inline-flex items-center gap-1 hover:text-[var(--foreground)]"
        >
          <span>Open Website</span>
          <ExternalLink size={9} />
        </button>
        <span>
          {syncBadgeLabel} &middot; v{APP_VERSION}
        </span>
      </div>
    </div>
  );
}
