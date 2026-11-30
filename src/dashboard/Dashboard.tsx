import { useState, useEffect } from 'react';
import {
  Flame,
  Zap,
  Clock,
  Play,
  ArrowRight,
  Shield,
  Layers,
  Sparkles,
  BarChart3,
  Calendar,
  Sliders,
  CheckCircle2,
  Headphones,
  CheckSquare,
  History,
  Activity,
  Award,
  ChevronRight,
  Target,
  Sun,
  Moon,
} from 'lucide-react';
import { useFocus } from '../hooks';
import { ActiveSession } from '../components/ActiveSession';
import { SessionSetup } from '../components/SessionSetup';
import { Rules } from '../components/Rules';
import { Analytics } from '../components/Analytics';
import { AmbientPlayer } from '../components/AmbientPlayer';
import { GamificationWidget } from '../components/GamificationWidget';
import { SessionHistory } from '../components/SessionHistory';
import { SettingsView } from '../components/SettingsView';
import { FocusPlanning } from '../components/FocusPlanning';
import { FocusProfiles } from '../components/FocusProfiles';
import { FocusConsistencyMap } from '../components/FocusConsistencyMap';
import { FocusTimeline } from '../components/FocusTimeline';
import { WeeklyReport } from '../components/WeeklyReport';
import { TaskManager } from '../components/Tasks';
import { Card, Button, Label, cx } from '../components/ui';
import { startOfDay, summarize } from '../shared/analytics';
import { calculateStreak, calculateLevel } from '../shared/gamification';
import { dur } from '../shared/time';
import { send } from '../shared/client';
import { repo } from '../shared/repository';
import type { TaskItem } from '../types';

type RouteId =
  | 'overview'
  | 'session'
  | 'planning'
  | 'profiles'
  | 'tasks'
  | 'rules'
  | 'analytics'
  | 'timeline'
  | 'weekly'
  | 'history'
  | 'audio'
  | 'achievements'
  | 'settings';

interface NavItem {
  id: RouteId;
  label: string;
  icon: typeof Clock;
  gradient?: string;
}

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Focus & Flow',
    items: [
      { id: 'overview', label: 'Dashboard', icon: Activity, gradient: 'from-brand-indigo to-brand-violet' },
      { id: 'session', label: 'Active Session', icon: Clock, gradient: 'from-brand-emerald to-brand-teal' },
      { id: 'planning', label: 'Daily Planning', icon: Calendar, gradient: 'from-brand-cyan to-brand-indigo' },
      { id: 'profiles', label: 'Focus Profiles', icon: Layers, gradient: 'from-brand-violet to-brand-rose' },
    ],
  },
  {
    label: 'Productivity',
    items: [
      { id: 'tasks', label: 'Tasks & Subtasks', icon: CheckSquare, gradient: 'from-brand-amber to-brand-rose' },
      { id: 'rules', label: 'Website Shield', icon: Shield, gradient: 'from-brand-rose to-brand-violet' },
      { id: 'audio', label: 'Ambient Mixer', icon: Headphones, gradient: 'from-brand-teal to-brand-cyan' },
    ],
  },
  {
    label: 'Insights & Growth',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3, gradient: 'from-brand-indigo to-brand-cyan' },
      { id: 'timeline', label: 'Day Timeline', icon: Clock, gradient: 'from-brand-cyan to-brand-teal' },
      { id: 'weekly', label: 'Weekly Report', icon: Sparkles, gradient: 'from-brand-violet to-brand-indigo' },
      { id: 'history', label: 'Session History', icon: History, gradient: 'from-brand-slate to-brand-indigo' },
      { id: 'achievements', label: 'Achievements', icon: Award, gradient: 'from-brand-amber to-brand-emerald' },
      { id: 'settings', label: 'Settings', icon: Sliders },
    ],
  },
];

export function Dashboard() {
  const state = useFocus();
  const [route, setRoute] = useState<RouteId>('overview');
  const [dashboardTasks, setDashboardTasks] = useState<TaskItem[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    let alive = true;
    void repo.getTasks().then((t) => {
      if (alive) setDashboardTasks(t);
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

  const dailyGoalMs = (settings.dailyGoalMinutes || 120) * 60_000;
  const goalProgressPct = Math.min(100, Math.round((todaySummary.focusedMs / dailyGoalMs) * 100));

  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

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

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (next === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  };

  return (
    <div className="relative min-h-screen font-sans selection:bg-brand-indigo/30 selection:text-white">
      {/* Ambient Radial Lights in Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-brand-indigo/10 blur-[130px]" />
        <div className="absolute top-1/4 -right-40 w-[500px] h-[500px] rounded-full bg-brand-emerald/10 blur-[140px]" />
        <div className="absolute bottom-10 left-1/3 w-[600px] h-[400px] rounded-full bg-brand-violet/10 blur-[160px]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col lg:flex-row gap-6 px-4 py-6 md:px-8 md:py-8 text-ink-100">
        {/* Sleek Floating Glass Sidebar */}
        <aside className="w-full shrink-0 lg:w-64 flex flex-col justify-between rounded-3xl glass-panel p-5 shadow-glass">
          <div className="space-y-6">
            {/* Logo & Theme Toggle */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow-indigo text-white font-bold text-base">
                  F
                </div>
                <div className="font-serif text-2xl tracking-tight text-white">
                  Focus<span className="text-brand-emerald font-sans font-bold">Flow</span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-ink-400 hover:text-white hover:bg-white/5 transition-colors"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>

            {/* User Level & Streak Hero Pill */}
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/[0.02] p-4 backdrop-blur-md shadow-sm space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-amber-400">
                  <Flame size={15} className="animate-pulse" /> {streak.currentStreak}d Streak
                </span>
                <span className="flex items-center gap-1.5 font-semibold text-brand-emerald">
                  <Zap size={15} /> Lvl {level.level}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/40 border border-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-emerald via-brand-teal to-brand-cyan transition-all duration-500 shadow-glow"
                  style={{ width: `${level.progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-ink-400">
                <span>{level.title}</span>
                <span className="tabular-nums font-mono text-ink-300">{level.totalXp} XP</span>
              </div>
            </div>

            {/* Navigation Groups */}
            <nav className="space-y-6" aria-label="Main Navigation">
              {NAV_SECTIONS.map((section) => (
                <div key={section.label} className="space-y-1">
                  <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-ink-400/80 mb-1.5">
                    {section.label}
                  </div>
                  {section.items.map(({ id, label, icon: Icon }) => {
                    const isActive = route === id;
                    return (
                      <button
                        key={id}
                        onClick={() => setRoute(id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={cx(
                          'group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 text-left',
                          isActive
                            ? 'bg-gradient-to-r from-brand-indigo/25 to-brand-violet/15 text-white font-semibold border border-brand-indigo/35 shadow-sm'
                            : 'text-ink-400 hover:text-white hover:bg-white/5',
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            size={17}
                            className={cx(
                              'transition-colors shrink-0',
                              isActive ? 'text-brand-indigo' : 'text-ink-400 group-hover:text-ink-200',
                            )}
                          />
                          <span className="truncate">{label}</span>
                        </div>
                        {isActive && <ChevronRight size={13} className="text-brand-indigo shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Footer Info */}
          <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-ink-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-emerald animate-pulse" /> Local-First
            </span>
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-mono">v1.2</span>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* Top Elegant Greeting Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl glass-panel p-6 shadow-glass">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-brand-indigo">
                <Sparkles size={14} /> {dateFormatted}
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif text-white tracking-tight mt-1">
                {greeting}, focus champion
              </h1>
              <p className="text-xs text-ink-400 mt-1">
                {session
                  ? 'A focus session is currently running. Distraction shields are active.'
                  : 'Ready to do your best deep work? Launch a sprint or pick a planned task below.'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {session ? (
                <Button variant="primary" onClick={() => setRoute('session')} className="text-xs shadow-glow">
                  <Clock size={14} /> Resume Session
                </Button>
              ) : (
                <Button
                  variant="gradient"
                  onClick={() => handleQuickStart(25, 'Deep Work', 'Deep Focus Session')}
                  className="text-xs"
                >
                  <Play size={13} fill="currentColor" /> Quick Start (25m)
                </Button>
              )}
            </div>
          </header>

          {/* ROUTE 1: OVERVIEW DASHBOARD */}
          {route === 'overview' && (
            <div className="space-y-6 animate-page-enter">
              {/* Top 4 KPI Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 space-y-2 border-white/5 hover:border-brand-emerald/30 stagger-1 animate-page-enter">
                  <div className="flex items-center justify-between text-ink-400">
                    <Label>Today&apos;s Focus</Label>
                    <Clock size={16} className="text-brand-emerald" />
                  </div>
                  <div className="text-3xl font-light font-mono tabular-nums text-white">
                    {dur(todaySummary.focusedMs)}
                  </div>
                  <div className="text-xs text-ink-400">
                    {todaySummary.sessions} session{todaySummary.sessions === 1 ? '' : 's'} completed
                  </div>
                </Card>

                <Card className="p-5 space-y-2 border-white/5 hover:border-brand-indigo/30">
                  <div className="flex items-center justify-between text-ink-400">
                    <Label>Daily Target ({settings.dailyGoalMinutes || 120}m)</Label>
                    <Target size={16} className="text-brand-indigo" />
                  </div>
                  <div className="text-3xl font-light font-mono tabular-nums text-brand-indigo">
                    {goalProgressPct}%
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-indigo to-brand-violet transition-all duration-500"
                      style={{ width: `${goalProgressPct}%` }}
                    />
                  </div>
                </Card>

                <Card className="p-5 space-y-2 border-white/5 hover:border-amber-400/30">
                  <div className="flex items-center justify-between text-ink-400">
                    <Label>Current Streak</Label>
                    <Flame size={16} className="text-amber-400" />
                  </div>
                  <div className="text-3xl font-light font-mono tabular-nums text-amber-400">
                    {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
                  </div>
                  <div className="text-xs text-ink-400">Personal Best: {streak.longestStreak} days</div>
                </Card>

                <Card className="p-5 space-y-2 border-white/5 hover:border-brand-cyan/30">
                  <div className="flex items-center justify-between text-ink-400">
                    <Label>Shielded Impulses</Label>
                    <Shield size={16} className="text-brand-cyan" />
                  </div>
                  <div className="text-3xl font-light font-mono tabular-nums text-white">
                    {todaySummary.heeded}
                  </div>
                  <div className="text-xs text-ink-400">
                    ~{dur(todaySummary.savedMs || 0)} attention preserved
                  </div>
                </Card>
              </div>

              {/* Dominant Active Focus / Launch Pad Card */}
              {session ? (
                <div className="rounded-3xl border border-brand-emerald/40 bg-gradient-to-br from-brand-emerald/15 via-ink-900/90 to-brand-teal/10 p-6 shadow-glow backdrop-blur-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-emerald/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-emerald">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-emerald animate-pulse" /> Active Focus Block
                      </span>
                      <h2 className="font-serif text-2xl sm:text-3xl text-white mt-2">{session.goal}</h2>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-ink-300">
                        <span className="rounded-lg bg-black/40 px-2.5 py-1 border border-white/5">{session.tag}</span>
                        <span className="rounded-lg bg-black/40 px-2.5 py-1 border border-white/5">{session.mode ?? 'Pomodoro'}</span>
                        <span className="rounded-lg bg-black/40 px-2.5 py-1 border border-white/5">{dur(session.plannedMs)} planned</span>
                      </div>
                    </div>
                    <Button variant="primary" onClick={() => setRoute('session')} className="shrink-0 text-sm py-3 px-5">
                      Open Zen Workspace <ArrowRight size={15} />
                    </Button>
                  </div>
                </div>
              ) : (
                <Card className="p-6 space-y-5 border-white/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-serif text-white">Focus Sprint Presets</h3>
                      <p className="text-xs text-ink-400">One-click focus immersion blocks configured with optimal soundscapes.</p>
                    </div>
                    <Button variant="ghost" onClick={() => setRoute('profiles')} className="text-xs text-brand-indigo">
                      Custom Profiles &rarr;
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { minutes: 15, tag: 'Admin', label: '15m Sprint', desc: 'Email and inbox clearance', gradient: 'hover:border-brand-amber/40' },
                      { minutes: 25, tag: 'Deep Work', label: '25m Pomodoro', desc: 'Standard single-task block', gradient: 'hover:border-brand-emerald/40' },
                      { minutes: 50, tag: 'Writing', label: '50m Deep Flow', desc: 'Cognitive immersion block', gradient: 'hover:border-brand-indigo/40' },
                      { minutes: 90, tag: 'Research', label: '90m Ultradian', desc: 'Maximum biological focus', gradient: 'hover:border-brand-violet/40' },
                    ].map((qs) => (
                      <button
                        key={qs.label}
                        type="button"
                        onClick={() => handleQuickStart(qs.minutes, qs.tag, `${qs.label} Session`)}
                        className={cx(
                          'group rounded-2xl border border-white/5 bg-ink-850/60 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink-800/80 shadow-sm',
                          qs.gradient,
                        )}
                      >
                        <div className="flex items-center justify-between text-white font-medium text-sm">
                          <span>{qs.label}</span>
                          <Play size={14} className="text-brand-emerald opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="mt-2 font-mono text-3xl font-light tabular-nums text-white">{qs.minutes}m</div>
                        <div className="mt-1 text-xs text-ink-400">{qs.desc}</div>
                      </button>
                    ))}
                  </div>
                </Card>
              )}

              {/* Tasks & Shield Status Split View */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <Card className="p-6 space-y-4 border-white/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-serif text-white">Daily Tasks & Micro-Objectives</h3>
                        <p className="text-xs text-ink-400">Break ambitious goals into focused, executable steps.</p>
                      </div>
                      <Button variant="ghost" onClick={() => setRoute('tasks')} className="text-xs text-brand-indigo">
                        Full Task Manager &rarr;
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {dashboardTasks.length === 0 ? (
                        <div className="py-8 text-center text-xs text-ink-400 italic">
                          No tasks scheduled today. Click &quot;Full Task Manager&quot; above to add your action items.
                        </div>
                      ) : (
                        dashboardTasks.slice(0, 5).map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-xl border border-white/5 bg-ink-900/60 px-4 py-3 text-xs hover:border-white/10 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className={t.completed ? 'text-brand-emerald' : 'text-ink-400'}>
                                {t.completed ? <CheckCircle2 size={16} /> : <div className="h-4 w-4 rounded border border-ink-600" />}
                              </span>
                              <span className={cx('truncate', t.completed ? 'line-through text-ink-400' : 'text-white font-medium')}>
                                {t.title}
                              </span>
                            </div>
                            <span
                              className={cx(
                                'rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                                t.priority === 'high'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : t.priority === 'low'
                                  ? 'bg-ink-800 text-ink-400'
                                  : 'bg-amber-500/20 text-amber-300',
                              )}
                            >
                              {t.priority}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                </div>

                {/* Distraction Shield Quick Summary */}
                <div className="space-y-6">
                  <Card className="p-6 space-y-3.5 border-white/5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-serif text-white flex items-center gap-2">
                        <Shield size={18} className="text-brand-emerald" /> Website Shield
                      </h3>
                      <span className="rounded-full bg-brand-emerald/15 px-2.5 py-0.5 text-[10px] font-semibold text-brand-emerald">
                        Active
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-400">
                      {settings.rules.filter((r) => r.enabled).length} distraction domains monitored and ready to gently intervene during active sessions.
                    </p>
                    <Button variant="subtle" className="w-full text-xs" onClick={() => setRoute('rules')}>
                      Configure Rules <ArrowRight size={13} />
                    </Button>
                  </Card>

                  <Card className="p-6 space-y-3.5 border-white/5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-serif text-white flex items-center gap-2">
                        <Headphones size={18} className="text-brand-teal" /> Ambient Sound
                      </h3>
                      <button
                        type="button"
                        onClick={() => setRoute('audio')}
                        className="text-xs text-brand-teal hover:underline"
                      >
                        Open Mixer &rarr;
                      </button>
                    </div>
                    <p className="text-xs text-ink-400">
                      Multi-track synthesized rain, ocean surf, pink noise, and 40Hz gamma waves.
                    </p>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {/* ROUTE 2: ACTIVE SESSION & ZEN MODE */}
          {route === 'session' && (
            <div className="animate-fade-in space-y-6">
              {session ? <ActiveSession session={session} /> : <SessionSetup settings={settings} />}
            </div>
          )}

          {/* ROUTE 3: PLANNING */}
          {route === 'planning' && (
            <div className="animate-fade-in space-y-6">
              <FocusPlanning settings={settings} />
            </div>
          )}

          {/* ROUTE 4: PROFILES */}
          {route === 'profiles' && (
            <div className="animate-fade-in space-y-6">
              <FocusProfiles settings={settings} />
            </div>
          )}

          {/* ROUTE 5: TASKS */}
          {route === 'tasks' && (
            <div className="animate-fade-in space-y-6">
              <TaskManager
                tasks={dashboardTasks}
                onUpdateTasks={(updated) => {
                  setDashboardTasks(updated);
                  void repo.saveTasks(updated);
                }}
              />
            </div>
          )}

          {/* ROUTE 6: RULES */}
          {route === 'rules' && (
            <div className="animate-fade-in space-y-6">
              <Rules settings={settings} sessionActive={Boolean(session)} />
            </div>
          )}

          {/* ROUTE 7: ANALYTICS & CONSISTENCY MAP */}
          {route === 'analytics' && (
            <div className="animate-fade-in space-y-6">
              <FocusConsistencyMap history={history} onSelectDate={() => setRoute('timeline')} />
              <Analytics history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE 8: TIMELINE */}
          {route === 'timeline' && (
            <div className="animate-fade-in space-y-6">
              <FocusTimeline history={history} />
            </div>
          )}

          {/* ROUTE 9: WEEKLY REPORT */}
          {route === 'weekly' && (
            <div className="animate-fade-in space-y-6">
              <WeeklyReport history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE 10: HISTORY */}
          {route === 'history' && (
            <div className="animate-fade-in space-y-6">
              <SessionHistory history={history} />
            </div>
          )}

          {/* ROUTE 11: AMBIENT AUDIO */}
          {route === 'audio' && (
            <div className="animate-fade-in space-y-6">
              <AmbientPlayer />
            </div>
          )}

          {/* ROUTE 12: ACHIEVEMENTS & XP */}
          {route === 'achievements' && (
            <div className="animate-fade-in space-y-6">
              <GamificationWidget history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE 13: SETTINGS */}
          {route === 'settings' && (
            <div className="animate-fade-in space-y-6">
              <SettingsView settings={settings} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
