import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Timer,
  CheckSquare,
  BarChart3,
  History,
  Award,
  Headphones,
  ShieldAlert,
  Settings as SettingsIcon,
  Database,
  Flame,
  Zap,
  Play,
  ArrowRight,
  Plus,
  Trash2,
  Layers,
} from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { SessionSetup } from '../components/SessionSetup';
import { Analytics } from '../components/Analytics';
import { Rules } from '../components/Rules';
import { Simulator } from '../components/Simulator';
import { AmbientPlayer } from '../components/AmbientPlayer';
import { DataExport } from '../components/DataExport';
import { GamificationWidget } from '../components/GamificationWidget';
import { SessionHistory } from '../components/SessionHistory';
import { SettingsView } from '../components/SettingsView';
import { FocusPlanning } from '../components/FocusPlanning';
import { FocusProfiles } from '../components/FocusProfiles';
import { FocusConsistencyMap } from '../components/FocusConsistencyMap';
import { FocusTimeline } from '../components/FocusTimeline';
import { WeeklyReport } from '../components/WeeklyReport';
import { Card, Button, Label, Toggle, cx } from '../components/ui';
import { startOfDay, summarize } from '../shared/analytics';
import { calculateStreak, calculateLevel } from '../shared/gamification';
import { dur } from '../shared/time';
import { send } from '../shared/client';
import { repo } from '../shared/repository';
import type { TaskItem, TaskPriority } from '../types';

type RouteId =
  | 'overview'
  | 'session'
  | 'planning'
  | 'profiles'
  | 'tasks'
  | 'analytics'
  | 'timeline'
  | 'report'
  | 'history'
  | 'achievements'
  | 'sounds'
  | 'rules'
  | 'preferences'
  | 'data';

interface NavSection {
  label: string;
  items: { id: RouteId; label: string; icon: typeof LayoutDashboard }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Main',
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'session', label: 'Focus Session', icon: Timer },
      { id: 'planning', label: 'Focus Planning', icon: CheckSquare },
      { id: 'profiles', label: 'Focus Profiles', icon: Layers },
      { id: 'tasks', label: 'Task List', icon: CheckSquare },
    ],
  },
  {
    label: 'Productivity',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'timeline', label: 'Focus Timeline', icon: History },
      { id: 'report', label: 'Weekly Report', icon: Award },
      { id: 'history', label: 'Session History', icon: History },
      { id: 'achievements', label: 'Achievements', icon: Award },
    ],
  },
  {
    label: 'Tools',
    items: [
      { id: 'sounds', label: 'Ambient Sounds', icon: Headphones },
      { id: 'rules', label: 'Website Blocking', icon: ShieldAlert },
    ],
  },
  {
    label: 'Settings',
    items: [
      { id: 'preferences', label: 'Preferences', icon: SettingsIcon },
      { id: 'data', label: 'Data & Privacy', icon: Database },
    ],
  },
];

const QUICK_STARTS = [
  { label: 'Sprint', minutes: 15, tag: 'Admin', desc: '15 min quick burst' },
  { label: 'Pomodoro', minutes: 25, tag: 'Deep Work', desc: '25 min classic focus' },
  { label: 'Deep Focus', minutes: 50, tag: 'Deep Work', desc: '50 min uninterrupted' },
  { label: 'Flow State', minutes: 90, tag: 'Writing', desc: '90 min deep cycle' },
] as const;

export function Dashboard() {
  const state = useFocus();
  const [route, setRoute] = useState<RouteId>('overview');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [dashboardTasks, setDashboardTasks] = useState<TaskItem[]>([]);

  // Load persistent daily planner tasks from repository
  useEffect(() => {
    let alive = true;
    void repo.getSession().then((s) => {
      if (alive && s?.tasks && s.tasks.length > 0) {
        setDashboardTasks(s.tasks);
      }
    });
    return () => {
      alive = false;
    };
  }, [state?.session]);

  if (!state) return null;
  const { session, history, settings } = state;

  const now = Date.now();
  const todaySummary = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);
  const level = calculateLevel(history);

  // Daily focus goal progress
  const dailyGoalMs = (settings.dailyGoalMinutes || 120) * 60_000;
  const goalProgressPct = Math.min(100, Math.round((todaySummary.focusedMs / dailyGoalMs) * 100));

  // Formatted date string
  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  // Dynamic greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  // Quick start handler
  const handleQuickStart = (minutes: number, tag: any, goal: string) => {
    void send({
      type: 'START',
      goal,
      tag,
      minutes,
      sensitivity: settings.defaultSensitivity || 'moderate',
    });
    setRoute('session');
  };

  // Add task to current list
  const handleAddTask = () => {
    const t = newTaskTitle.trim();
    if (!t) return;
    const task: TaskItem = {
      id: String(Date.now()),
      title: t,
      completed: false,
      priority: newTaskPriority,
    };
    const updated = [...dashboardTasks, task];
    setDashboardTasks(updated);
    setNewTaskTitle('');
    if (session) {
      void send({ type: 'UPDATE_TASKS', tasks: updated });
    }
  };

  const handleToggleTask = (id: string) => {
    const updated = dashboardTasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setDashboardTasks(updated);
    if (session) {
      void send({ type: 'UPDATE_TASKS', tasks: updated });
    }
  };

  const handleDeleteTask = (id: string) => {
    const updated = dashboardTasks.filter((t) => t.id !== id);
    setDashboardTasks(updated);
    if (session) {
      void send({ type: 'UPDATE_TASKS', tasks: updated });
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col sm:flex-row gap-6 px-4 py-6 md:px-8 md:py-8 font-sans text-ink-100">
      {/* Sidebar Navigation */}
      <aside className="w-full shrink-0 sm:w-60 flex flex-col justify-between rounded-2xl border border-ink-800 bg-ink-950/80 p-5 shadow-sm">
        <div>
          {/* Logo & App Title */}
          <div className="mb-6 flex items-center justify-between">
            <div className="font-serif text-2xl tracking-tight text-ink-100">
              Focus<span className="text-focus font-sans font-bold">Flow</span>
            </div>
            <span className="rounded-full bg-ink-800/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-300">
              v1.0
            </span>
          </div>

          {/* User Progress Badge */}
          <div className="mb-6 rounded-xl border border-ink-800 bg-ink-900/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-semibold text-amber-400">
                <Flame size={14} /> {streak.currentStreak}d streak
              </span>
              <span className="flex items-center gap-1 font-semibold text-focus">
                <Zap size={14} /> Lvl {level.level}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full rounded-full bg-focus transition-all duration-300"
                style={{ width: `${level.progressPct}%` }}
              />
            </div>
          </div>

          {/* Structured Navigation Groups */}
          <nav className="space-y-5" aria-label="Main Navigation">
            {NAV_SECTIONS.map((section) => (
              <div key={section.label} className="space-y-1">
                <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  {section.label}
                </div>
                {section.items.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setRoute(id)}
                    aria-current={route === id ? 'page' : undefined}
                    className={cx(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left',
                      route === id
                        ? 'bg-ink-800 text-ink-100 font-semibold border border-ink-700/80 shadow-sm'
                        : 'text-ink-300 hover:bg-ink-900 hover:text-ink-100',
                    )}
                  >
                    <Icon size={16} className={route === id ? 'text-focus' : 'text-ink-400'} />
                    {label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer Player */}
        <div className="mt-8 border-t border-ink-800/80 pt-4 space-y-3">
          <Label>Audio Engine</Label>
          <AmbientPlayer compact={true} />
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="min-w-0 flex-1 space-y-6">
        {/* Header Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-ink-800/80 pb-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-ink-400">{dateFormatted}</div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-ink-100">
              {greeting}
            </h1>
          </div>

          {/* Quick Active Session Status in Header */}
          {session && (
            <div className="flex items-center gap-3 rounded-xl border border-focus/30 bg-focus/10 px-3.5 py-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-focus opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-focus" />
              </span>
              <div className="text-xs">
                <span className="text-focus font-medium">Session in progress: </span>
                <span className="text-ink-200">{session.goal}</span>
              </div>
              <button
                type="button"
                onClick={() => setRoute('session')}
                className="rounded bg-focus px-2 py-0.5 text-xs font-semibold text-ink-950 hover:bg-emerald-400 transition-colors"
              >
                View
              </button>
            </div>
          )}
        </header>

        {/* ROUTE 1: OVERVIEW DASHBOARD */}
        {route === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            {/* Top KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-4 space-y-1">
                <Label>Today&apos;s Focus</Label>
                <div className="text-2xl font-semibold tabular-nums text-ink-100">
                  {dur(todaySummary.focusedMs)}
                </div>
                <div className="text-xs text-ink-400">
                  {todaySummary.sessions} session{todaySummary.sessions === 1 ? '' : 's'} completed
                </div>
              </Card>

              <Card className="p-4 space-y-1">
                <Label>Daily Goal ({settings.dailyGoalMinutes || 120}m)</Label>
                <div className="text-2xl font-semibold tabular-nums text-focus">
                  {goalProgressPct}%
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
                  <div className="h-full rounded-full bg-focus transition-all" style={{ width: `${goalProgressPct}%` }} />
                </div>
              </Card>

              <Card className="p-4 space-y-1">
                <Label>Current Streak</Label>
                <div className="text-2xl font-semibold tabular-nums text-amber-400">
                  {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
                </div>
                <div className="text-xs text-ink-400">
                  Longest: {streak.longestStreak} days
                </div>
              </Card>

              <Card className="p-4 space-y-1">
                <Label>Distractions Heeded</Label>
                <div className="text-2xl font-semibold tabular-nums text-ink-100">
                  {todaySummary.heeded}
                </div>
                <div className="text-xs text-ink-400">
                  ~{dur(todaySummary.savedMs || 0)} focus protected
                </div>
              </Card>
            </div>

            {/* In-Flight Session or Quick-Launch Panel */}
            {session ? (
              <Card className="border-focus/40 bg-focus/5 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-focus">
                      Active Focus Workspace
                    </span>
                    <h2 className="font-serif text-2xl text-ink-100 mt-0.5">{session.goal}</h2>
                    <div className="mt-1 flex gap-2 text-xs text-ink-300">
                      <span className="rounded-full bg-ink-800 px-2.5 py-0.5">{session.tag}</span>
                      <span className="rounded-full bg-ink-800 px-2.5 py-0.5">{session.mode ?? 'Pomodoro'}</span>
                      <span className="rounded-full bg-ink-800 px-2.5 py-0.5">{dur(session.plannedMs)} planned</span>
                    </div>
                  </div>
                  <Button variant="primary" onClick={() => setRoute('session')}>
                    Open Session Controls <ArrowRight size={14} />
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-serif text-xl text-ink-100">Start a Focus Session</h2>
                    <p className="text-xs text-ink-400">Select a pre-configured focus block or customize your goal.</p>
                  </div>
                  <Button variant="ghost" onClick={() => setRoute('session')} className="text-xs">
                    Custom Setup
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {QUICK_STARTS.map((qs) => (
                    <button
                      key={qs.label}
                      type="button"
                      onClick={() => handleQuickStart(qs.minutes, qs.tag, `${qs.label} Session`)}
                      className="group rounded-xl border border-ink-800 bg-ink-900/60 p-4 text-left transition-all hover:border-focus/50 hover:bg-ink-800/80"
                    >
                      <div className="flex items-center justify-between text-focus font-medium text-sm">
                        <span>{qs.label}</span>
                        <Play size={13} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div className="mt-2 text-2xl font-light tabular-nums text-ink-100">{qs.minutes}m</div>
                      <div className="mt-1 text-xs text-ink-400">{qs.desc}</div>
                    </button>
                  ))}
                </div>
              </Card>
            )}

            {/* Daily Priority Tasks & Website Shield Status */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Priority Section */}
              <div className="lg:col-span-2 space-y-4">
                <Card className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-ink-100">Daily Task Priorities</h3>
                      <p className="text-xs text-ink-400">Plan micro-tasks for your focus sessions today.</p>
                    </div>
                    <span className="text-xs text-ink-400 tabular-nums">
                      {dashboardTasks.filter((t) => t.completed).length}/{dashboardTasks.length} done
                    </span>
                  </div>

                  {/* Add Task Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                      placeholder="Add a priority task..."
                      className="flex-1 rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
                    />
                    <select
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                      className="rounded-lg border border-ink-700 bg-ink-800 px-2 py-2 text-xs text-ink-200 focus:outline-none"
                    >
                      <option value="high">High</option>
                      <option value="medium">Med</option>
                      <option value="low">Low</option>
                    </select>
                    <Button variant="subtle" onClick={handleAddTask} className="px-3 py-1.5 text-xs">
                      <Plus size={14} /> Add
                    </Button>
                  </div>

                  {/* Task List */}
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {dashboardTasks.length === 0 ? (
                      <div className="py-4 text-center text-xs text-ink-400">
                        No tasks added yet. Add your primary objective above.
                      </div>
                    ) : (
                      dashboardTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-lg border border-ink-800 bg-ink-900/60 px-3 py-2 text-xs hover:border-ink-700 transition-colors"
                        >
                          <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={t.completed}
                              onChange={() => handleToggleTask(t.id)}
                              className="rounded border-ink-700 text-focus focus:ring-0"
                            />
                            <span
                              className={cx(
                                'truncate',
                                t.completed ? 'line-through text-ink-400' : 'text-ink-200',
                              )}
                            >
                              {t.title}
                            </span>
                          </label>
                          <div className="flex items-center gap-2 ml-2">
                            <span
                              className={cx(
                                'rounded px-1.5 py-0.5 text-[10px] font-medium uppercase',
                                t.priority === 'high'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : t.priority === 'low'
                                  ? 'bg-ink-800 text-ink-400'
                                  : 'bg-amber-500/20 text-amber-300',
                              )}
                            >
                              {t.priority ?? 'med'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(t.id)}
                              className="text-ink-400 hover:text-rose-400 p-1"
                              title="Delete task"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>

              {/* Distraction Shield Status */}
              <div className="space-y-4">
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink-100">Website Shield</h3>
                    <span className="rounded-full bg-focus/20 px-2 py-0.5 text-[10px] font-semibold text-focus">
                      Active
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-400">
                    {settings.rules.filter((r) => r.enabled).length} distraction domains monitored and ready to nudge during focus sessions.
                  </p>
                  <Button variant="subtle" className="w-full text-xs" onClick={() => setRoute('rules')}>
                    Manage Blocking Rules <ArrowRight size={13} />
                  </Button>
                </Card>

                {/* Recent History Quick Snippet */}
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink-100">Recent Sessions</h3>
                    <button
                      type="button"
                      onClick={() => setRoute('history')}
                      className="text-xs text-focus hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {history.slice(-3).reverse().map((h) => (
                      <div key={h.id} className="rounded-lg border border-ink-800 p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between text-ink-200">
                          <span className="font-medium truncate max-w-[160px]">{h.goal}</span>
                          <span className="tabular-nums text-focus">{dur(h.focusedMs)}</span>
                        </div>
                        <div className="text-[11px] text-ink-400">
                          {h.tag} · {h.completed ? 'Completed' : 'Ended early'}
                        </div>
                      </div>
                    ))}
                    {history.length === 0 && (
                      <div className="py-2 text-center text-xs text-ink-400">No sessions logged yet.</div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* ROUTE 2: FOCUS SESSION */}
        {route === 'session' && (
          <div className="animate-fade-in space-y-6">
            {session ? (
              <ActiveSession session={session} />
            ) : (
              <SessionSetup settings={settings} />
            )}
          </div>
        )}

        {/* ROUTE: FOCUS PLANNING */}
        {route === 'planning' && (
          <div className="animate-fade-in space-y-6">
            <FocusPlanning settings={settings} />
          </div>
        )}

        {/* ROUTE: FOCUS PROFILES */}
        {route === 'profiles' && (
          <div className="animate-fade-in space-y-6">
            <FocusProfiles settings={settings} />
          </div>
        )}

        {/* ROUTE 3: TASKS PLANNER */}
        {route === 'tasks' && (
          <div className="animate-fade-in space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-serif text-2xl text-ink-100">Daily Tasks & Micro-Objectives</h2>
              <p className="text-sm text-ink-400">
                Break your large goals into discrete actionable steps. These sync seamlessly into active focus sessions.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                  placeholder="What is your next focus objective?"
                  className="flex-1 rounded-lg border border-ink-700 bg-ink-800 px-3.5 py-2 text-sm text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                  className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-sm text-ink-200 focus:outline-none"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <Button variant="primary" onClick={handleAddTask}>
                  <Plus size={15} /> Add Task
                </Button>
              </div>

              <div className="space-y-2 pt-2">
                {dashboardTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl border border-ink-800 bg-ink-900/60 p-3.5 hover:border-ink-700 transition-colors"
                  >
                    <label className="flex items-center gap-3 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={t.completed}
                        onChange={() => handleToggleTask(t.id)}
                        className="h-4 w-4 rounded border-ink-700 text-focus focus:ring-0"
                      />
                      <span className={cx('text-sm', t.completed ? 'line-through text-ink-400' : 'text-ink-100')}>
                        {t.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(t.id)}
                      className="text-ink-400 hover:text-rose-400 p-1.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ROUTE 4: ANALYTICS & CONSISTENCY MAP */}
        {route === 'analytics' && (
          <div className="animate-fade-in space-y-6">
            <FocusConsistencyMap history={history} onSelectDate={() => setRoute('timeline')} />
            <Analytics history={history} settings={settings} />
          </div>
        )}

        {/* ROUTE: FOCUS TIMELINE */}
        {route === 'timeline' && (
          <div className="animate-fade-in space-y-6">
            <FocusTimeline history={history} />
          </div>
        )}

        {/* ROUTE: WEEKLY PRODUCTIVITY REPORT */}
        {route === 'report' && (
          <div className="animate-fade-in space-y-6">
            <WeeklyReport history={history} settings={settings} />
          </div>
        )}

        {/* ROUTE 5: SESSION HISTORY */}
        {route === 'history' && (
          <div className="animate-fade-in space-y-6">
            <SessionHistory history={history} />
          </div>
        )}

        {/* ROUTE 6: ACHIEVEMENTS & GAMIFICATION */}
        {route === 'achievements' && (
          <div className="animate-fade-in space-y-6">
            <GamificationWidget history={history} settings={settings} />
          </div>
        )}

        {/* ROUTE 7: AMBIENT SOUNDS */}
        {route === 'sounds' && (
          <div className="animate-fade-in space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-serif text-2xl text-ink-100">Ambient Soundscapes & Focus Audio</h2>
              <p className="text-sm text-ink-400">
                Engineered with the Web Audio API. Zero external audio downloads, completely offline, zero bandwidth.
              </p>
              <AmbientPlayer />
            </Card>
          </div>
        )}

        {/* ROUTE 8: WEBSITE BLOCKING & RULES */}
        {route === 'rules' && (
          <div className="animate-fade-in space-y-6">
            <Rules settings={settings} sessionActive={!!session} />
            <Simulator settings={settings} />
          </div>
        )}

        {/* ROUTE 9: PREFERENCES & SETTINGS */}
        {route === 'preferences' && (
          <div className="animate-fade-in space-y-6">
            <SettingsView settings={settings} />
          </div>
        )}

        {/* ROUTE 10: DATA & PRIVACY */}
        {route === 'data' && (
          <div className="animate-fade-in space-y-6">
            <DataExport history={history} settings={settings} />
          </div>
        )}
      </main>
    </div>
  );
}
