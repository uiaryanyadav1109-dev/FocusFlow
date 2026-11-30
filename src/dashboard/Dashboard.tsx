import { useState, useEffect } from 'react';
import {
  Flame,
  Zap,
  Clock,
  Play,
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
  Target,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Plus,
  ExternalLink,
  TrendingUp,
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
import { DashboardHeroTimer } from '../components/DashboardHeroTimer';
import { WeeklyActivityChart } from '../components/WeeklyActivityChart';
import { FocusEnvironmentCard } from '../components/FocusEnvironmentCard';
import { DashboardTodayTasks } from '../components/DashboardTodayTasks';
import { BrandLogo } from '../components/BrandLogo';
import { SplashLoader } from '../components/SplashLoader';
import { Badge, Button, Card, Label, cx } from '../components/ui';
import { startOfDay, summarize, generateInsights } from '../shared/analytics';
import { calculateStreak, calculateLevel, checkAchievements } from '../shared/gamification';
import { dur } from '../shared/time';
import { send } from '../shared/client';
import { repo } from '../shared/repository';
import { authService } from '../services/supabase';
import { applyTheme, getInitialTheme, type ThemeMode } from '../utils/theme';
import type { TaskItem } from '../types';

type RouteId =
  | 'overview'
  | 'session'
  | 'tasks'
  | 'analytics'
  | 'history'
  | 'achievements'
  | 'audio'
  | 'rules'
  | 'planning'
  | 'profiles'
  | 'timeline'
  | 'weekly'
  | 'settings';

interface NavItem {
  id: RouteId;
  label: string;
  icon: typeof Clock;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: Activity },
  { id: 'session', label: 'Focus', icon: Clock },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'audio', label: 'Soundscapes', icon: Headphones },
  { id: 'rules', label: 'Website Blocker', icon: Shield },
  { id: 'planning', label: 'Daily Planning', icon: Calendar },
  { id: 'profiles', label: 'Focus Profiles', icon: Layers },
  { id: 'timeline', label: 'Day Timeline', icon: TrendingUp },
  { id: 'weekly', label: 'Weekly Report', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Sliders },
];

interface DashboardProps {
  onReturnToLanding?: () => void;
}

export function Dashboard({ onReturnToLanding }: DashboardProps = {}) {
  const state = useFocus();
  const [route, setRoute] = useState<RouteId>('overview');
  const [dashboardTasks, setDashboardTasks] = useState<TaskItem[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    let alive = true;
    void repo.getTasks().then((t) => {
      if (alive) setDashboardTasks(t);
    });
    return () => {
      alive = false;
    };
  }, [state?.session]);

  if (!state) return <SplashLoader />;
  const { session, history, settings } = state;

  const now = Date.now();
  const todaySummary = summarize(history, startOfDay(now));
  const streak = calculateStreak(history, now);
  const level = calculateLevel(history);
  const badges = checkAchievements(history);
  const insights = generateInsights(history, settings.dailyGoalMinutes || 120, now);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const nextBadge = badges.find((b) => !b.unlocked);

  const goalMinutes = settings.dailyGoalMinutes || 120;
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const goalProgressPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  const tasksCompletedCount = dashboardTasks.filter((t) => t.completed).length;
  const pendingTasks = dashboardTasks.filter((t) => !t.completed);

  const user = authService.getUser();
  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const dateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleQuickStart = (minutes: number, tag: 'Deep Work', goal: string) => {
    void send({
      type: 'START',
      goal,
      tag,
      minutes,
      sensitivity: settings.defaultSensitivity || 'moderate',
    });
    setRoute('session');
  };

  const handleStartTaskFocus = (task: TaskItem) => {
    void send({
      type: 'START',
      goal: task.title,
      tag: task.tag || 'Deep Work',
      minutes: task.estimatedMinutes || settings.defaultFocusDuration || 25,
      sensitivity: settings.defaultSensitivity || 'moderate',
    });
    setRoute('session');
  };

  const handleNavigate = (id: RouteId) => {
    setRoute(id);
    setMobileMenuOpen(false);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const renderNavButton = (item: NavItem, collapsed: boolean) => {
    const Icon = item.icon;
    const isActive = route === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavigate(item.id)}
        aria-current={isActive ? 'page' : undefined}
        title={collapsed ? item.label : undefined}
        className={cx(
          'group relative flex w-full items-center rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald/60',
          collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2',
          isActive
            ? 'bg-[var(--accent-soft)] text-[var(--primary)] font-semibold border border-[var(--border-hover)]'
            : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-transparent',
        )}
      >
        <div className={cx('flex items-center min-w-0', collapsed ? 'justify-center' : 'gap-3')}>
          <Icon
            size={17}
            className={cx(
              'shrink-0 transition-colors',
              isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)] group-hover:text-[var(--foreground)]',
            )}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </div>
        {!collapsed && isActive && (
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)] shrink-0" />
        )}
      </button>
    );
  };

  return (
    <div className="relative min-h-screen bg-canvas font-sans text-ink-100 pb-20 lg:pb-0">
      {/* Subtle Ambient Corner Wash */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-48 -left-48 h-[520px] w-[520px] rounded-full bg-brand-emerald/8 blur-[150px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-brand-teal/6 blur-[160px]" />
      </div>

      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--ff-border)] bg-surface/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <BrandLogo size="sm" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-xl border border-[var(--ff-border)] bg-elevated p-2 text-ink-300 hover:text-ink-100"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-xl border border-[var(--ff-border)] bg-elevated p-2 text-ink-300 hover:text-ink-100"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileMenuOpen(false)}>
          <aside
            className="h-full w-72 overflow-y-auto bg-surface border-r border-[var(--ff-border)] p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <BrandLogo size="sm" />
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close drawer" className="p-1.5 text-ink-400">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">Workspace</div>
              {PRIMARY_NAV.map((item) => renderNavButton(item, false))}
            </div>
            <div className="border-t border-[var(--ff-border)] pt-4 space-y-1">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">Tools &amp; Reports</div>
              {SECONDARY_NAV.map((item) => renderNavButton(item, false))}
            </div>
            {onReturnToLanding && (
              <div className="border-t border-[var(--ff-border)] pt-4">
                <button
                  type="button"
                  onClick={onReturnToLanding}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-ink-400 hover:text-ink-100 hover:bg-white/5"
                >
                  <ExternalLink size={14} /> About FocusFlow
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1440px] gap-6 px-4 py-5 md:px-6 lg:px-8">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={cx(
            'hidden lg:flex shrink-0 flex-col justify-between rounded-3xl sidebar-panel p-4 sticky top-5 h-[calc(100vh-2.5rem)]',
            sidebarCollapsed ? 'w-[76px]' : 'w-64',
          )}
        >
          <div className="space-y-5 overflow-y-auto overflow-x-hidden pr-0.5">
            {/* Brand + Collapse Toggle */}
            <div className={cx('flex items-center', sidebarCollapsed ? 'justify-center' : 'justify-between px-1')}>
              <BrandLogo size="md" showText={!sidebarCollapsed} />
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="rounded-lg p-1.5 text-ink-400 hover:text-ink-100 hover:bg-white/5 transition-colors"
                >
                  <PanelLeftClose size={16} />
                </button>
              )}
            </div>

            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="flex w-full justify-center rounded-xl p-2 text-ink-400 hover:text-ink-100 hover:bg-white/5 transition-colors"
              >
                <PanelLeftOpen size={16} />
              </button>
            )}

            {/* Quick Start Focus CTA */}
            <Button
              variant="primary"
              onClick={() =>
                session
                  ? handleNavigate('session')
                  : handleQuickStart(settings.defaultFocusDuration || 25, 'Deep Work', 'Deep Focus Session')
              }
              title={sidebarCollapsed ? (session ? 'Resume Session' : 'Start Focus') : undefined}
              className={cx('w-full text-xs', sidebarCollapsed ? 'px-0 py-2.5' : 'py-2.5')}
            >
              <Play size={14} fill="currentColor" />
              {!sidebarCollapsed && <span>{session ? 'Active Session' : 'Start Focus'}</span>}
            </Button>

            {/* Primary Navigation */}
            <nav className="space-y-1" aria-label="Primary Navigation">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                  Workspace
                </div>
              )}
              {PRIMARY_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>

            <div className="border-t border-[var(--ff-border)]" />

            {/* Secondary Navigation */}
            <nav className="space-y-1" aria-label="Secondary Navigation">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                  Environment &amp; Tools
                </div>
              )}
              {SECONDARY_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>
          </div>

          {/* Sidebar Bottom: User Profile + Theme + About */}
          <div className="pt-4 mt-3 border-t border-[var(--ff-border)] space-y-2.5">
            {!sidebarCollapsed && (
              <div className="rounded-2xl border border-[var(--ff-border)] bg-elevated/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink-100">
                      {displayName || 'Local Workspace'}
                    </div>
                    <div className="truncate text-[10px] text-ink-400">
                      Lvl {level.level} &middot; {level.title}
                    </div>
                  </div>
                  <Badge tone="emerald">{level.totalXp} XP</Badge>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                  <div
                    className="h-full rounded-full bg-brand-emerald transition-all duration-500"
                    style={{ width: `${level.progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className={cx('flex items-center', sidebarCollapsed ? 'flex-col gap-2' : 'justify-between gap-2')}>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark/light theme"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun size={14} className="text-amber-400" />
                ) : (
                  <Moon size={14} className="text-emerald-700" />
                )}
                {!sidebarCollapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
              </button>

              {onReturnToLanding && (
                <button
                  type="button"
                  onClick={onReturnToLanding}
                  title="About FocusFlow"
                  className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs text-ink-400 hover:text-ink-100 hover:bg-white/5 transition-colors"
                >
                  <ExternalLink size={13} />
                  {!sidebarCollapsed && <span>Website</span>}
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* Personalized Dashboard Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl glass-panel p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-brand-emerald">
                <Sparkles size={13} /> {dateFormatted}
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl text-ink-100 tracking-tight mt-1">
                {greeting}{displayName ? `, ${displayName}` : ''}
              </h1>
              <p className="text-xs sm:text-sm text-ink-400 mt-1">
                {session
                  ? `Active focus block in progress: "${session.goal}".`
                  : todaySummary.sessions > 0
                  ? `You've logged ${dur(todaySummary.focusedMs)} across ${todaySummary.sessions} session${todaySummary.sessions === 1 ? '' : 's'} today.`
                  : 'Clear the noise, choose one meaningful objective, and begin.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                variant="subtle"
                onClick={() => handleNavigate('tasks')}
                className="text-xs px-3.5 py-2"
              >
                <Plus size={14} /> New Task
              </Button>
              <Button
                variant="subtle"
                onClick={() => handleNavigate('analytics')}
                className="text-xs px-3.5 py-2"
              >
                <BarChart3 size={14} /> Insights
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  session
                    ? handleNavigate('session')
                    : handleQuickStart(settings.defaultFocusDuration || 25, 'Deep Work', 'Deep Focus Session')
                }
                className="text-xs px-4 py-2"
              >
                <Play size={13} fill="currentColor" /> {session ? 'Open Timer' : 'Start Focus'}
              </Button>
            </div>
          </header>

          {/* ROUTE: OVERVIEW */}
          {route === 'overview' && (
            <div className="space-y-6 animate-page-enter">
              {/* 1. Hero Focus Section */}
              <DashboardHeroTimer
                session={session}
                settings={settings}
                pendingTasks={pendingTasks}
                onOpenFocusView={() => setRoute('session')}
                onOpenAudioView={() => setRoute('audio')}
              />

              {/* 2. Today's Productivity Overview (6 Real-Data Interactive KPI Cards) */}
              <section aria-label="Today's Productivity Overview" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {[
                  {
                    label: 'Focus Today',
                    value: dur(todaySummary.focusedMs),
                    sub: `Avg ${dur(todaySummary.avgDurationMs)}`,
                    icon: Clock,
                    iconClass: 'text-brand-emerald',
                    target: 'analytics' as RouteId,
                  },
                  {
                    label: 'Sessions',
                    value: String(todaySummary.completed),
                    sub: `${todaySummary.sessions} logged today`,
                    icon: CheckCircle2,
                    iconClass: 'text-brand-teal',
                    target: 'history' as RouteId,
                  },
                  {
                    label: 'Tasks Done',
                    value: String(tasksCompletedCount),
                    sub: `of ${dashboardTasks.length} total`,
                    icon: CheckSquare,
                    iconClass: 'text-brand-cyan',
                    target: 'tasks' as RouteId,
                  },
                  {
                    label: 'Streak',
                    value: `${streak.currentStreak}d`,
                    sub: `Best: ${streak.longestStreak}d`,
                    icon: Flame,
                    iconClass: 'text-amber-400',
                    valueClass: 'text-amber-400',
                    target: 'achievements' as RouteId,
                  },
                  {
                    label: 'XP Earned',
                    value: String(level.totalXp),
                    sub: `Lvl ${level.level} · ${level.title}`,
                    icon: Zap,
                    iconClass: 'text-brand-emerald',
                    target: 'achievements' as RouteId,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <Card
                      key={kpi.label}
                      onClick={() => handleNavigate(kpi.target)}
                      className="group p-4 space-y-1.5 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigate(kpi.target);
                        }}
                        className="w-full text-left space-y-1.5 focus:outline-none"
                        aria-label={`${kpi.label}: ${kpi.value}. Open ${kpi.target}`}
                      >
                        <div className="flex items-center justify-between text-ink-400">
                          <Label className="mb-0">{kpi.label}</Label>
                          <Icon size={15} className={cx('transition-transform group-hover:scale-110', kpi.iconClass)} />
                        </div>
                        <div className={cx('font-mono text-2xl font-light tabular-nums text-ink-100', kpi.valueClass)}>
                          {kpi.value}
                        </div>
                        <div className="text-[11px] text-ink-400 truncate">{kpi.sub}</div>
                      </button>
                    </Card>
                  );
                })}

                <Card
                  onClick={() => handleNavigate('settings')}
                  className="group p-4 space-y-1.5 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNavigate('settings');
                    }}
                    className="w-full text-left space-y-1.5 focus:outline-none"
                    aria-label={`Daily Goal: ${goalProgressPct}%. Open settings`}
                  >
                    <div className="flex items-center justify-between text-ink-400">
                      <Label className="mb-0">Daily Goal</Label>
                      <Target size={15} className="text-brand-emerald transition-transform group-hover:scale-110" />
                    </div>
                    <div className="font-mono text-2xl font-light tabular-nums text-brand-emerald">
                      {goalProgressPct}%
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                      <div
                        className="h-full rounded-full bg-brand-emerald transition-all duration-500"
                        style={{ width: `${goalProgressPct}%` }}
                      />
                    </div>
                  </button>
                </Card>
              </section>

              {/* 3. Today's Tasks + Focus Environment Split */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <DashboardTodayTasks
                    tasks={dashboardTasks}
                    onUpdateTasks={(updated) => {
                      setDashboardTasks(updated);
                      void repo.saveTasks(updated);
                    }}
                    onStartTaskFocus={handleStartTaskFocus}
                    onOpenFullTasks={() => setRoute('tasks')}
                  />
                </div>
                <div>
                  <FocusEnvironmentCard
                    session={session}
                    settings={settings}
                    onOpenRules={() => setRoute('rules')}
                    onOpenAudio={() => setRoute('audio')}
                    onQuickStartForZen={() =>
                      handleQuickStart(25, 'Deep Work', 'Zen Focus Sprint')
                    }
                  />
                </div>
              </div>

              {/* 4. Weekly Focus Activity Chart & Achievements/Progress */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <WeeklyActivityChart
                    history={history}
                    dailyGoalMinutes={goalMinutes}
                    onOpenAnalytics={() => setRoute('analytics')}
                  />
                </div>

                {/* Achievements & Rank Progress */}
                <Card className="p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-emerald">
                        <Award size={14} /> Rank &amp; Milestones
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoute('achievements')}
                        className="text-xs font-medium text-brand-emerald hover:underline"
                      >
                        All Badges &rarr;
                      </button>
                    </div>

                    <div className="rounded-2xl border border-[var(--ff-border)] bg-elevated/60 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink-100">
                          Level {level.level} &middot; {level.title}
                        </span>
                        <span className="font-mono text-xs text-brand-emerald tabular-nums">
                          {level.totalXp} XP
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-emerald to-brand-cyan transition-all duration-500"
                          style={{ width: `${level.progressPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-ink-400">
                        <span>{level.progressPct}% to Level {level.level + 1}</span>
                        <span>{unlockedCount}/{badges.length} unlocked</span>
                      </div>
                    </div>

                    {nextBadge ? (
                      <div className="rounded-2xl border border-[var(--ff-border)] bg-elevated/40 p-4 space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                          Next Achievement
                        </div>
                        <div className="text-sm font-semibold text-ink-100">{nextBadge.title}</div>
                        <div className="text-xs text-ink-400">{nextBadge.description}</div>
                        <div className="pt-1 text-[11px] font-mono text-brand-emerald">
                          {nextBadge.progressText}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-brand-emerald/30 bg-brand-emerald/10 p-4 text-xs text-brand-emerald">
                        All {badges.length} milestone achievements unlocked.
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* 5. Productivity Insights & Recent Session History */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-emerald">
                      <Sparkles size={14} /> Productivity Insights
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoute('weekly')}
                      className="text-xs font-medium text-brand-emerald hover:underline"
                    >
                      Weekly Report &rarr;
                    </button>
                  </div>

                  {insights.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--ff-border)] py-8 px-4 text-center text-xs text-ink-400">
                      Complete a few focus sessions to unlock personalized time-of-day and consistency insights.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {insights.slice(0, 3).map((ins) => (
                        <div
                          key={ins.id}
                          className="rounded-xl border border-[var(--ff-border)] bg-elevated/50 p-3.5 space-y-1"
                        >
                          <div className="text-xs font-semibold text-ink-100">{ins.title}</div>
                          <div className="text-xs text-ink-400 leading-relaxed">{ins.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-emerald">
                      <History size={14} /> Recent Sessions
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoute('history')}
                      className="text-xs font-medium text-brand-emerald hover:underline"
                    >
                      Full History &rarr;
                    </button>
                  </div>

                  {history.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--ff-border)] py-8 px-4 text-center text-xs text-ink-400">
                      No sessions recorded yet. Start a focus sprint above to begin tracking your history.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {history.slice(0, 4).map((rec) => (
                        <div
                          key={rec.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ff-border)] bg-elevated/50 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-ink-100">{rec.goal}</div>
                            <div className="text-[11px] text-ink-400">
                              {rec.tag} &middot; {new Date(rec.startedAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-ink-200 tabular-nums">
                              {dur(rec.focusedMs)}
                            </span>
                            <Badge tone={rec.completed ? 'emerald' : 'neutral'}>
                              {rec.completed ? 'Done' : 'Partial'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* ROUTE: FOCUS */}
          {route === 'session' && (
            <div className="animate-page-enter space-y-6">
              {session ? <ActiveSession session={session} /> : <SessionSetup settings={settings} />}
            </div>
          )}

          {/* ROUTE: PLANNING */}
          {route === 'planning' && (
            <div className="animate-page-enter space-y-6">
              <FocusPlanning settings={settings} />
            </div>
          )}

          {/* ROUTE: PROFILES */}
          {route === 'profiles' && (
            <div className="animate-page-enter space-y-6">
              <FocusProfiles settings={settings} />
            </div>
          )}

          {/* ROUTE: TASKS */}
          {route === 'tasks' && (
            <div className="animate-page-enter space-y-6">
              <TaskManager
                tasks={dashboardTasks}
                onUpdateTasks={(updated) => {
                  setDashboardTasks(updated);
                  void repo.saveTasks(updated);
                }}
              />
            </div>
          )}

          {/* ROUTE: WEBSITE BLOCKER */}
          {route === 'rules' && (
            <div className="animate-page-enter space-y-6">
              <Rules settings={settings} sessionActive={Boolean(session)} />
            </div>
          )}

          {/* ROUTE: ANALYTICS */}
          {route === 'analytics' && (
            <div className="animate-page-enter space-y-6">
              <FocusConsistencyMap history={history} onSelectDate={() => setRoute('timeline')} />
              <Analytics history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE: TIMELINE */}
          {route === 'timeline' && (
            <div className="animate-page-enter space-y-6">
              <FocusTimeline history={history} />
            </div>
          )}

          {/* ROUTE: WEEKLY REPORT */}
          {route === 'weekly' && (
            <div className="animate-page-enter space-y-6">
              <WeeklyReport history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE: HISTORY */}
          {route === 'history' && (
            <div className="animate-page-enter space-y-6">
              <SessionHistory history={history} />
            </div>
          )}

          {/* ROUTE: SOUNDSCAPES */}
          {route === 'audio' && (
            <div className="animate-page-enter space-y-6">
              <AmbientPlayer />
            </div>
          )}

          {/* ROUTE: ACHIEVEMENTS */}
          {route === 'achievements' && (
            <div className="animate-page-enter space-y-6">
              <GamificationWidget history={history} settings={settings} />
            </div>
          )}

          {/* ROUTE: SETTINGS */}
          {route === 'settings' && (
            <div className="animate-page-enter space-y-6">
              <SettingsView settings={settings} />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--ff-border)] bg-surface/95 px-2 py-1.5 backdrop-blur-xl lg:hidden"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={cx(
                'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors',
                active ? 'text-brand-emerald' : 'text-ink-400',
              )}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
