import { lazy, Suspense, useState, useEffect, useRef } from 'react';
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
  Inbox,
  Bot,
  ShieldAlert,
  BookOpen,
  Keyboard,
  WifiOff,
  Download,
  Search,
  FolderKanban,
  HelpCircle,
  GripVertical,
  ChevronDown,
  User,
} from 'lucide-react';
import { useFocusWorkspace } from '../hooks';
import { RouteErrorBoundary } from '../components/ui/ErrorBoundary';
import { ErrorStateView } from '../components/ui/ErrorStateView';
import { ActiveSession } from '../components/focus/ActiveSession';
import { SessionSetup } from '../components/focus/SessionSetup';
import { DashboardHeroTimer } from '../components/dashboard/DashboardHeroTimer';
import { WeeklyActivityChart } from '../components/analytics/WeeklyActivityChart';
import { FocusEnvironmentCard } from '../components/dashboard/FocusEnvironmentCard';
import { DashboardTodayTasks } from '../components/dashboard/DashboardTodayTasks';
import { DashboardScheduleReflectionCard } from '../components/dashboard/DashboardScheduleReflectionCard';
import { DashboardRecentActivity } from '../components/dashboard/DashboardRecentActivity';
import {
  DashboardLiveGreeting,
  resolveSafeDisplayName,
} from '../components/dashboard/DashboardLiveGreeting';
import { DashboardMotivationCard } from '../components/dashboard/DashboardMotivationCard';
import { HabitDashboardWidget } from '../components/planning/HabitDashboardWidget';
import { DashboardCustomizePanel } from '../components/dashboard/DashboardCustomizePanel';
import { SaveStatusIndicator } from '../components/ui/SaveStatusIndicator';
import { initAutoSyncAndIsolation } from '../services/cloudSync';
import { audioEngine } from '../services/audio';
import { QuickCaptureModal } from '../components/layout/QuickCaptureModal';
import { ShortcutsModal } from '../components/layout/ShortcutsModal';
import { NotificationCenter } from '../components/layout/NotificationCenter';
import { GlobalSearchModal } from '../components/layout/GlobalSearchModal';
import { BrandLogo } from '../components/ui/BrandLogo';
import { APP_VERSION } from '../shared/config';
import { SplashLoader } from '../components/ui/SplashLoader';
import {
  applyLayoutPreset,
  cloneLayoutConfig,
  loadDashboardLayout,
  reorderWidgets,
  saveDashboardLayout,
  WIDGET_REGISTRY,
  type DashboardLayoutConfig,
} from '../shared/dashboardLayout';

// Lazy-loaded heavy route components for faster initial dashboard load
const Rules = lazy(() => import('../components/blocker/Rules').then((m) => ({ default: m.Rules })));
const Analytics = lazy(() => import('../components/analytics/Analytics').then((m) => ({ default: m.Analytics })));
const AmbientPlayer = lazy(() => import('../components/audio/AmbientPlayer').then((m) => ({ default: m.AmbientPlayer })));
const GamificationWidget = lazy(() => import('../components/analytics/GamificationWidget').then((m) => ({ default: m.GamificationWidget })));
const SessionHistory = lazy(() => import('../components/analytics/SessionHistory').then((m) => ({ default: m.SessionHistory })));
const SettingsView = lazy(() => import('../components/settings/SettingsView').then((m) => ({ default: m.SettingsView })));
const FocusPlanning = lazy(() => import('../components/planning/FocusPlanning').then((m) => ({ default: m.FocusPlanning })));
const FocusProfiles = lazy(() => import('../components/focus/FocusProfiles').then((m) => ({ default: m.FocusProfiles })));
const FocusConsistencyMap = lazy(() => import('../components/analytics/FocusConsistencyMap').then((m) => ({ default: m.FocusConsistencyMap })));
const FocusTimeline = lazy(() => import('../components/analytics/FocusTimeline').then((m) => ({ default: m.FocusTimeline })));
const WeeklyReport = lazy(() => import('../components/analytics/WeeklyReport').then((m) => ({ default: m.WeeklyReport })));
const TaskManager = lazy(() => import('../components/tasks/Tasks').then((m) => ({ default: m.TaskManager })));
const QuickCaptureInbox = lazy(() => import('../components/layout/QuickCaptureInbox').then((m) => ({ default: m.QuickCaptureInbox })));
const TimeBlockingCalendar = lazy(() => import('../components/planning/TimeBlockingCalendar').then((m) => ({ default: m.TimeBlockingCalendar })));
const FocusRituals = lazy(() => import('../components/focus/FocusRituals').then((m) => ({ default: m.FocusRituals })));
const DistractionAnalytics = lazy(() => import('../components/analytics/DistractionAnalytics').then((m) => ({ default: m.DistractionAnalytics })));
const ProductivityCoach = lazy(() => import('../components/analytics/ProductivityCoach').then((m) => ({ default: m.ProductivityCoach })));
const HabitTracker = lazy(() => import('../components/planning/HabitTracker').then((m) => ({ default: m.HabitTracker })));
const FocusJournal = lazy(() => import('../components/planning/FocusJournal').then((m) => ({ default: m.FocusJournal })));
const ProjectsManager = lazy(() => import('../components/tasks/ProjectsManager').then((m) => ({ default: m.ProjectsManager })));
const HelpCenterPortal = lazy(() => import('../components/layout/HelpCenterPortal').then((m) => ({ default: m.HelpCenterPortal })));
const AuthPortalModal = lazy(() => import('../components/auth/AuthPortalModal').then((m) => ({ default: m.AuthPortalModal })));
import { Badge, Button, Card, Label, SkeletonView, cx } from '../components/ui/primitives';
import { startOfDay, summarize, generateInsights } from '../utils/analytics';
import { calculateStreak, calculateLevel, checkAchievements } from '../utils/gamification';
import {
  evaluateMilestones,
  getDailyEncouragement,
  getTaskCompletionMessage,
  type MilestoneEvent,
} from '../shared/motivation';
import { getLocalDateStr } from '../shared/planner';
import { generateDueOccurrences } from '../shared/recurrence';
import { toggleHabitCheckIn } from '../shared/habits';
import {
  getEffectiveShortcuts,
  isEditableTarget,
  normalizeKeyboardEvent,
} from '../shared/shortcuts';
import { generateDueReminders } from '../shared/notifications';
import { dur } from '../utils/time';
import { send } from '../services/client';
import { repo } from '../services/repository';
import { authService, type SupabaseUser } from '../services/supabase';
import {
  clearStorageHealthIssue,
  getStorageHealth,
  subscribeStorageHealth,
  type StorageHealthStatus,
} from '../services/storage';
import { applyTheme, getInitialTheme, type ThemeMode } from '../utils/theme';
import type {
  ChallengeItem,
  ClaimedChallengeReward,
  CoachFeedback,
  FocusRitual,
  HabitCheckIn,
  HabitItem,
  InboxItem,
  JournalEntry,
  RecoveryEvent,
  RecurringSchedule,
  RitualCompletion,
  TaskItem,
  TaskTemplate,
  TimeBlock,
  WeeklyReview,
  AppNotification,
  ProjectItem,
} from '../types';

type RouteId =
  | 'overview'
  | 'session'
  | 'tasks'
  | 'inbox'
  | 'calendar'
  | 'rituals'
  | 'habits'
  | 'journal'
  | 'projects'
  | 'distractions'
  | 'coach'
  | 'help'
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
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'session', label: 'Focus Timer', icon: Clock },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'history', label: 'Focus History', icon: History },
];

const PRODUCTIVITY_NAV: NavItem[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements & Streaks', icon: Award },
  { id: 'habits', label: 'Habits', icon: CheckCircle2 },
  { id: 'planning', label: 'Daily Planning', icon: Calendar },
  { id: 'calendar', label: 'Time Blocking', icon: Calendar },
  { id: 'journal', label: 'Focus Journal', icon: BookOpen },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'coach', label: 'AI Coach', icon: Bot },
];

const TOOLS_NAV: NavItem[] = [
  { id: 'rules', label: 'Website Blocker', icon: Shield },
  { id: 'audio', label: 'Ambient Sounds', icon: Headphones },
  { id: 'rituals', label: 'Focus Rituals', icon: Flame },
  { id: 'profiles', label: 'Focus Profiles', icon: Layers },
  { id: 'timeline', label: 'Day Timeline', icon: TrendingUp },
  { id: 'distractions', label: 'Distractions', icon: ShieldAlert },
  { id: 'weekly', label: 'Weekly Report', icon: Sparkles },
];

const PREFERENCES_NAV: NavItem[] = [
  { id: 'settings', label: 'Settings', icon: Sliders },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

const SECONDARY_NAV: NavItem[] = [...PRODUCTIVITY_NAV, ...TOOLS_NAV, ...PREFERENCES_NAV];

const ALL_NAV: NavItem[] = [...PRIMARY_NAV, ...SECONDARY_NAV];
const VALID_ROUTE_IDS = new Set<RouteId>(ALL_NAV.map((n) => n.id));

function isUnknownAppHash(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  if (!hash || !hash.startsWith('#app/')) return false;
  const match = hash.match(/^#app\/([a-z-]+)$/i);
  const candidate = match?.[1] as RouteId | undefined;
  return !candidate || !VALID_ROUTE_IDS.has(candidate);
}

function getRouteFromHash(): RouteId {
  if (typeof window === 'undefined') return 'overview';
  const match = window.location.hash.match(/^#app\/([a-z-]+)$/i);
  const candidate = match?.[1] as RouteId | undefined;
  if (candidate && VALID_ROUTE_IDS.has(candidate)) return candidate;
  try {
    const startup = localStorage.getItem('focusflow_startup_route') as RouteId | null;
    if (startup && VALID_ROUTE_IDS.has(startup)) return startup;
  } catch {
    // ignore storage access errors
  }
  return 'overview';
}

interface DashboardProps {
  onReturnToLanding?: () => void;
}

export function Dashboard({ onReturnToLanding }: DashboardProps = {}) {
  const { state, error: workspaceError, retry: retryWorkspace } = useFocusWorkspace();
  const [route, setRoute] = useState<RouteId>(() => getRouteFromHash());
  const [invalidSubRoute, setInvalidSubRoute] = useState<boolean>(() => isUnknownAppHash());
  const prevRouteRef = useRef<RouteId>(route);
  const [savedLayout, setSavedLayout] = useState<DashboardLayoutConfig>(() => loadDashboardLayout());
  const [draftLayout, setDraftLayout] = useState<DashboardLayoutConfig | null>(null);
  const [layoutSavedToast, setLayoutSavedToast] = useState(false);
  const [canvasDraggedIdx, setCanvasDraggedIdx] = useState<number | null>(null);
  const [canvasDropIdx, setCanvasDropIdx] = useState<number | null>(null);
  const [storageHealth, setStorageHealth] = useState<StorageHealthStatus>(() => getStorageHealth());
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(() => authService.getUser());
  const [collapsedSections, setCollapsedSections] = useState<
    Record<'productivity' | 'tools' | 'preferences', boolean>
  >({
    productivity: false,
    tools: false,
    preferences: false,
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const toggleSection = (key: 'productivity' | 'tools' | 'preferences') => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [profileMenuOpen]);

  const activeLayout = draftLayout ?? savedLayout;
  const isCustomizing = draftLayout !== null;

  const activeRouteLabel = ALL_NAV.find((n) => n.id === route)?.label ?? 'Dashboard';
  const activeGroupLabel = PRIMARY_NAV.some((n) => n.id === route)
    ? 'Workspace'
    : PRODUCTIVITY_NAV.some((n) => n.id === route)
      ? 'Productivity'
      : TOOLS_NAV.some((n) => n.id === route)
        ? 'Tools'
        : 'Preferences';

  useEffect(() => {
    return authService.onAuthStateChange((s) => setAuthUser(s?.user ?? null));
  }, []);

  useEffect(() => {
    return subscribeStorageHealth(setStorageHealth);
  }, []);

  useEffect(() => {
    const cleanupAutoSync = initAutoSyncAndIsolation();
    const onLayoutUpdated = () => {
      setSavedLayout(loadDashboardLayout());
    };
    window.addEventListener('focusflow:layout-updated', onLayoutUpdated);
    return () => {
      window.removeEventListener('focusflow:layout-updated', onLayoutUpdated);
      cleanupAutoSync();
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `FocusFlow — ${activeRouteLabel}`;
    }
    if (typeof window !== 'undefined' && !invalidSubRoute) {
      const targetHash = `#app/${route}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      if (prevRouteRef.current !== route) {
        prevRouteRef.current = route;
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [route, activeRouteLabel, invalidSubRoute]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromHash = () => {
      setInvalidSubRoute(isUnknownAppHash());
      const next = getRouteFromHash();
      setRoute((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);
  const [dashboardTasks, setDashboardTasks] = useState<TaskItem[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [milestoneBanner, setMilestoneBanner] = useState<MilestoneEvent | null>(null);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [recurringSchedules, setRecurringSchedules] = useState<RecurringSchedule[]>([]);
  const [customTemplates, setCustomTemplates] = useState<TaskTemplate[]>([]);
  const [recoveryEvents, setRecoveryEvents] = useState<RecoveryEvent[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [customRituals, setCustomRituals] = useState<FocusRitual[]>([]);
  const [ritualHistory, setRitualHistory] = useState<RitualCompletion[]>([]);
  const [customChallenges, setCustomChallenges] = useState<ChallengeItem[]>([]);
  const [claimedRewards, setClaimedRewards] = useState<ClaimedChallengeReward[]>([]);
  const [coachFeedback, setCoachFeedback] = useState<CoachFeedback[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [habitCheckIns, setHabitCheckIns] = useState<HabitCheckIn[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [shortcutOverrides, setShortcutOverrides] = useState<Record<string, string>>({});
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [favoriteQuoteIds, setFavoriteQuoteIds] = useState<string[]>([]);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [swWaiting, setSwWaiting] = useState<ServiceWorker | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<Event | null>(null);
  const prevSessionStatusRef = useRef<string | null>(null);

  useEffect(() => {
    const currentStatus = state?.session?.status ?? null;
    const prevStatus = prevSessionStatusRef.current;
    prevSessionStatusRef.current = currentStatus;
    if (prevStatus === currentStatus) return;

    const prefs = audioEngine.getTimerPrefs();
    if (!prevStatus && currentStatus === 'active') {
      if (prefs.autoStartWithFocus && !audioEngine.isPlaying()) {
        audioEngine.applyPresetById(prefs.preferredPresetId);
      }
    } else if (prevStatus === 'active' && currentStatus === 'break') {
      if (!prefs.playDuringBreaks && audioEngine.isPlaying()) {
        audioEngine.pauseAll();
      }
    } else if (prevStatus === 'break' && currentStatus === 'active') {
      if (audioEngine.isPlaybackPaused()) {
        audioEngine.resumeAll();
      }
    } else if (prevStatus && !currentStatus) {
      if (prefs.stopWhenSessionEnds && audioEngine.getActiveTracks().length > 0) {
        audioEngine.stopAll();
      }
    }
  }, [state?.session?.status]);
  const [defaultRitualId, setDefaultRitualId] = useState<string | undefined>(() => {
    try {
      return localStorage.getItem('focusflow_default_ritual') || undefined;
    } catch {
      return undefined;
    }
  });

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
    const loadWorkspaceExtras = async () => {
      const [
        t,
        inbox,
        schedules,
        templates,
        recov,
        blocks,
        reviews,
        rituals,
        rHist,
        cChal,
        cClaim,
        cFb,
        hab,
        hCheck,
        jEnt,
        notifs,
        scOver,
        projs,
        favQ,
      ] = await Promise.all([
        repo.getTasks(),
        repo.getInboxItems(),
        repo.getRecurringSchedules(),
        repo.getTaskTemplates(),
        repo.getRecoveryEvents(),
        repo.getTimeBlocks(),
        repo.getWeeklyReviews(),
        repo.getFocusRituals(),
        repo.getRitualHistory(),
        repo.getCustomChallenges(),
        repo.getClaimedChallengeRewards(),
        repo.getCoachFeedback(),
        repo.getHabits(),
        repo.getHabitCheckIns(),
        repo.getJournalEntries(),
        repo.getAppNotifications(),
        repo.getShortcutOverrides(),
        repo.getProjects(),
        repo.getFavoriteQuoteIds(),
      ]);
      if (!alive) return;

      const todayStr = getLocalDateStr();
      const { newTasks, updatedSchedules } = generateDueOccurrences(schedules, t, todayStr);
      if (newTasks.length > 0) {
        const merged = [...newTasks, ...t];
        setDashboardTasks(merged);
        setRecurringSchedules(updatedSchedules);
        void repo.saveTasks(merged);
        void repo.saveRecurringSchedules(updatedSchedules);
      } else {
        setDashboardTasks(t);
        setRecurringSchedules(schedules);
      }
      setInboxItems(inbox);
      setCustomTemplates(templates);
      setRecoveryEvents(recov);
      setTimeBlocks(blocks);
      setWeeklyReviews(reviews);
      setCustomRituals(rituals);
      setRitualHistory(rHist);
      setCustomChallenges(cChal);
      setClaimedRewards(cClaim);
      setCoachFeedback(cFb);
      setHabits(hab);
      setHabitCheckIns(hCheck);
      setJournalEntries(jEnt);
      setShortcutOverrides(scOver);
      setProjects(projs);
      setFavoriteQuoteIds(favQ);

      const prefs = state?.settings.notificationPreferences;
      if (prefs) {
        const updatedNotifs = generateDueReminders(
          notifs,
          t,
          hab,
          prefs,
          Date.now(),
          state?.session?.status === 'active',
        );
        setNotifications(updatedNotifs);
        if (updatedNotifs.length !== notifs.length) {
          void repo.saveAppNotifications(updatedNotifs);
        }
      } else {
        setNotifications(notifs);
      }
    };
    void loadWorkspaceExtras();
    return () => {
      alive = false;
    };
  }, [state?.session]);

  // Centralized Keyboard Shortcut Manager (respects text inputs, modals & browser shortcuts)
  useEffect(() => {
    const effective = getEffectiveShortcuts(shortcutOverrides);
    const onKeyDown = (e: KeyboardEvent) => {
      const combo = normalizeKeyboardEvent(e);
      if (!combo) return;

      // Always allow Ctrl+Shift+Space for Quick Capture
      const quickCapCombo =
        effective.find((s) => s.id === 'quick-capture')?.combo || 'ctrl+shift+space';
      if (combo === quickCapCombo) {
        e.preventDefault();
        setQuickCaptureOpen((v) => !v);
        return;
      }

      // Always allow Ctrl+K for Global Search
      if (combo === 'ctrl+k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (isEditableTarget(e.target) || quickCaptureOpen || shortcutsOpen || searchOpen) return;

      const match = effective.find((s) => s.combo === combo);
      if (!match) return;

      e.preventDefault();
      switch (match.id) {
        case 'shortcuts-help':
          setShortcutsOpen(true);
          break;
        case 'nav-dashboard':
          setRoute('overview');
          break;
        case 'nav-planner':
          setRoute('planning');
          break;
        case 'nav-analytics':
          setRoute('analytics');
          break;
        case 'nav-habits':
          setRoute('habits');
          break;
        case 'nav-journal':
          setRoute('journal');
          break;
        case 'nav-settings':
          setRoute('settings');
          break;
        case 'add-task':
          setRoute('tasks');
          break;
        case 'open-search':
          setSearchOpen(true);
          break;
        case 'toggle-zen':
          setRoute('session');
          break;
        case 'toggle-focus':
          if (state?.session) {
            void send({ type: state.session.status === 'active' ? 'PAUSE' : 'RESUME' });
          } else {
            handleQuickStart(
              state?.settings.defaultFocusDuration || 25,
              'Deep Work',
              'Deep Focus Session',
            );
          }
          break;
        case 'complete-session':
          if (state?.session) void send({ type: 'COMPLETE' });
          break;
        case 'recovery-mode':
          setRoute('session');
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutOverrides, quickCaptureOpen, shortcutsOpen, state?.session, state?.settings]);

  // PWA offline, install prompt, and safe service worker update flow
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          if (reg.waiting) setSwWaiting(reg.waiting);
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setSwWaiting(installing);
              }
            });
          });
        })
        .catch(() => {
          /* ignore SW registration errors in extension/dev */
        });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    let alive = true;
    const candidates = evaluateMilestones({
      session: state.session,
      history: state.history,
      tasks: dashboardTasks,
      dailyGoalMinutes: state.settings.dailyGoalMinutes || 120,
    });
    if (candidates.length === 0) return;

    void repo.getShownMilestones().then(async (shown) => {
      if (!alive) return;
      const unseen = candidates.find((c) => !shown.includes(c.key));
      if (unseen) {
        await repo.markMilestoneShown(unseen.key);
        if (alive) setMilestoneBanner(unseen);
      }
    });
    return () => {
      alive = false;
    };
  }, [state?.history.length, dashboardTasks, state?.settings.dailyGoalMinutes]);

  if (!authUser) {
    return (
      <Suspense fallback={<SplashLoader />}>
        <AuthPortalModal
          open={true}
          initialMode="login"
          notice="Sign in to access your FocusFlow dashboard."
          onClose={() => {
            if (onReturnToLanding) onReturnToLanding();
          }}
          onAuthenticated={() => {
            setAuthUser(authService.getUser());
            retryWorkspace();
          }}
          onOpenLegal={(tab) => {
            window.open(
              tab === 'privacy' ? '/privacy-policy' : '/terms-of-service',
              '_blank',
              'noopener,noreferrer',
            );
          }}
        />
      </Suspense>
    );
  }

  if (!state) {
    if (workspaceError) {
      return (
        <ErrorStateView
          variant="500"
          title="Could not load your local workspace"
          description={workspaceError}
          isAuthenticated={Boolean(authUser)}
          onRetry={retryWorkspace}
          onGoHome={onReturnToLanding}
        />
      );
    }
    return <SplashLoader />;
  }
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
  const dailyEncouragement = getDailyEncouragement({
    now,
    session,
    history,
    tasks: dashboardTasks,
    dailyGoalMinutes: goalMinutes,
  });

  const tasksCompletedCount = dashboardTasks.filter((t) => t.completed).length;
  const pendingTasks = dashboardTasks.filter((t) => !t.completed);

  const displayName = resolveSafeDisplayName(authUser, settings.greetingPreferences);
  const lastSessionTs = history.reduce(
    (max, r) => Math.max(max, r.endedAt || r.startedAt || 0),
    0,
  );
  const daysSinceLastSession =
    lastSessionTs > 0 && todaySummary.sessions === 0
      ? Math.floor((Date.now() - lastSessionTs) / 86_400_000)
      : 0;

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
    setInvalidSubRoute(false);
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
          'group relative flex w-full items-center rounded-xl text-sm font-medium transition-all duration-150 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
          collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-1.5',
          isActive
            ? 'bg-[var(--page-accent-soft)] text-[var(--page-accent)] font-semibold border border-[var(--page-accent-border)] shadow-sm'
            : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-transparent',
        )}
      >
        {isActive && !collapsed && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[var(--page-accent)]"
          />
        )}
        <div className={cx('flex items-center min-w-0', collapsed ? 'justify-center' : 'gap-3')}>
          <Icon
            size={16}
            strokeWidth={1.85}
            className={cx(
              'shrink-0 transition-colors',
              isActive ? 'text-[var(--page-accent)]' : 'text-[var(--muted)] group-hover:text-[var(--foreground)]',
            )}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </div>
        {!collapsed && isActive && (
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--page-accent)] shrink-0" />
        )}
      </button>
    );
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas font-sans text-ink-100 pb-20 lg:pb-0">
      {/* Subtle Monochrome Ambient Wash */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-48 -left-40 h-[560px] w-[560px] rounded-full bg-white/[0.025] blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 h-[420px] w-[420px] rounded-full bg-white/[0.02] blur-[160px]" />
      </div>

      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--ff-border)] bg-surface/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          aria-label="FocusFlow Overview"
          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <BrandLogo size="sm" />
        </button>
        <div className="flex items-center gap-2">
          <SaveStatusIndicator compact />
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
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden animate-backdrop-enter"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="h-full w-72 overflow-y-auto bg-surface border-r border-[var(--ff-border)] p-5 space-y-5 animate-drawer-enter shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-ink-400 hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors duration-150"
              >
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

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1440px] gap-6 px-4 py-5 md:px-6 lg:px-8 overflow-x-hidden">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={cx(
            'hidden lg:flex shrink-0 flex-col rounded-3xl sidebar-panel p-4 min-h-[calc(100vh-2.5rem)]',
            sidebarCollapsed ? 'w-[76px]' : 'w-64',
          )}
        >
          <div className="sticky top-5 flex flex-col gap-4">
            <div className="space-y-3.5">
            {/* Brand + Collapse Toggle */}
            <div className={cx('flex items-center', sidebarCollapsed ? 'justify-center' : 'justify-between px-1')}>
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                aria-label="FocusFlow Overview"
                className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                <BrandLogo size="md" showText={!sidebarCollapsed} />
              </button>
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

            {/* Workspace Navigation */}
            <nav className="space-y-0.5" aria-label="Workspace Navigation">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Workspace
                </div>
              )}
              {PRIMARY_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>

            <div className="border-t border-[var(--border)]" />

            {/* Productivity Navigation */}
            <nav className="space-y-0.5" aria-label="Productivity Navigation">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleSection('productivity')}
                  aria-expanded={!collapsedSections.productivity}
                  className="flex w-full items-center justify-between px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  <span>Productivity</span>
                  <ChevronDown
                    size={12}
                    className={cx(
                      'transition-transform duration-200',
                      collapsedSections.productivity && '-rotate-90',
                    )}
                  />
                </button>
              )}
              {(sidebarCollapsed || !collapsedSections.productivity) &&
                PRODUCTIVITY_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>

            <div className="border-t border-[var(--border)]" />

            {/* Tools Navigation */}
            <nav className="space-y-0.5" aria-label="Tools Navigation">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleSection('tools')}
                  aria-expanded={!collapsedSections.tools}
                  className="flex w-full items-center justify-between px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  <span>Tools</span>
                  <ChevronDown
                    size={12}
                    className={cx(
                      'transition-transform duration-200',
                      collapsedSections.tools && '-rotate-90',
                    )}
                  />
                </button>
              )}
              {(sidebarCollapsed || !collapsedSections.tools) &&
                TOOLS_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
            </nav>

            <div className="border-t border-[var(--border)]" />

            {/* Preferences Navigation */}
            <nav className="space-y-0.5" aria-label="Preferences Navigation">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleSection('preferences')}
                  aria-expanded={!collapsedSections.preferences}
                  className="flex w-full items-center justify-between px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  <span>Preferences</span>
                  <ChevronDown
                    size={12}
                    className={cx(
                      'transition-transform duration-200',
                      collapsedSections.preferences && '-rotate-90',
                    )}
                  />
                </button>
              )}
              {(sidebarCollapsed || !collapsedSections.preferences) && (
                <>
                  <button
                    type="button"
                    title={sidebarCollapsed ? 'Customize Dashboard' : undefined}
                    onClick={() => {
                      handleNavigate('overview');
                      setDraftLayout(cloneLayoutConfig(savedLayout));
                    }}
                    className={cx(
                      'group relative flex w-full items-center rounded-xl text-sm font-medium transition-all duration-150 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--page-accent)]',
                      sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-1.5',
                      route === 'overview' && isCustomizing
                        ? 'bg-[var(--page-accent-soft)] text-[var(--page-accent)] font-semibold border border-[var(--page-accent-border)] shadow-sm'
                        : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-transparent',
                    )}
                  >
                    <div className={cx('flex items-center min-w-0', sidebarCollapsed ? 'justify-center' : 'gap-3')}>
                      <Layers size={16} strokeWidth={1.85} className="shrink-0 text-[var(--muted)] group-hover:text-[var(--foreground)]" />
                      {!sidebarCollapsed && <span className="truncate">Customize Dashboard</span>}
                    </div>
                  </button>
                  {PREFERENCES_NAV.map((item) => renderNavButton(item, sidebarCollapsed))}
                </>
              )}
            </nav>
          </div>

          {/* Sidebar Bottom: User Profile + Theme + About */}
          <div className="pt-3 border-t border-[var(--ff-border)] space-y-2.5">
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
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                  <div
                    className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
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
          </div>
        </aside>

        {/* Main Content Column */}
        <main
          data-page={
            route === 'overview'
              ? 'dashboard'
              : route === 'session'
                ? 'timer'
                : route === 'rules'
                  ? 'blocker'
                  : route
          }
          className="flex-1 min-w-0 space-y-6"
        >
          {/* Desktop Upper Navigation Bar */}
          <div className="sticky top-4 z-30 hidden lg:flex items-center justify-between gap-4 rounded-2xl glass-nav px-4 py-2.5 animate-navbar-enter motion-reduce:animate-none">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--foreground)]">FocusFlow</span>
              <span className="text-[var(--muted)]" aria-hidden="true">/</span>
              <span className="text-[var(--muted)]">{activeGroupLabel}</span>
              <span className="text-[var(--muted)]" aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--page-accent-soft)] border border-[var(--page-accent-border)] px-2.5 py-1 font-medium text-[var(--page-accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--page-accent)]" aria-hidden="true" />
                {activeRouteLabel}
              </span>
            </nav>

            <div className="flex items-center gap-2">
              <SaveStatusIndicator />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Global Search (Ctrl+K)"
                title="Global Search (Ctrl+K)"
                className="inline-flex h-8 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] transition-colors"
              >
                <Search size={13} />
                <span>Search</span>
                <kbd className="rounded bg-[var(--background-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                  Ctrl+K
                </kbd>
              </button>
              <NotificationCenter
                notifications={notifications}
                preferences={settings.notificationPreferences}
                onUpdateNotifications={(next) => {
                  setNotifications(next);
                  void repo.saveAppNotifications(next);
                }}
                onUpdatePreferences={(nextPrefs) => {
                  void repo.saveSettings({ ...settings, notificationPreferences: nextPrefs });
                }}
                onNavigate={(r) => handleNavigate(r as RouteId)}
              />
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard Shortcuts (?)"
                title="Keyboard Shortcuts (?)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] transition-colors"
              >
                <Keyboard size={14} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] transition-colors"
              >
                {theme === 'dark' ? <Sun size={14} className="text-[var(--gold)]" /> : <Moon size={14} className="text-[var(--foreground)]" />}
              </button>
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Profile and Quick Settings"
                  title="Profile & Quick Settings"
                  className="inline-flex h-8 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-1.5 pr-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-[var(--page-accent-soft)] text-[10px] font-bold text-[var(--page-accent)] border border-[var(--page-accent-border)]">
                    {(displayName || 'W').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[100px] truncate">{displayName || 'Workspace'}</span>
                  <ChevronDown size={12} className={cx('text-[var(--muted)] transition-transform duration-150', profileMenuOpen && 'rotate-180')} />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Profile Menu"
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 shadow-[var(--shadow-panel)] animate-fade-in z-50"
                  >
                    <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                      <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                        {displayName || 'Local Workspace'}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Lvl {level.level} &middot; {level.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNavigate('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                    >
                      <User size={14} className="text-[var(--rose-dust)]" /> Profile &amp; Account
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNavigate('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                    >
                      <Sliders size={14} className="text-[var(--gold)]" /> Quick Settings
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNavigate('overview');
                        setDraftLayout(cloneLayoutConfig(savedLayout));
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                    >
                      <Layers size={14} className="text-[var(--sage)]" /> Customize Dashboard
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        toggleTheme();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
                    >
                      {theme === 'dark' ? <Sun size={14} className="text-[var(--gold)]" /> : <Moon size={14} />}
                      <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Personalized Dashboard Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl glass-panel p-6">
            <DashboardLiveGreeting
              displayName={displayName}
              use24Hour={settings.timeFormat === '24h'}
              dateFormat={settings.dateFormat ?? 'long'}
              greetingPreferences={settings.greetingPreferences}
              activityContext={{
                todaySessions: todaySummary.sessions,
                totalLifetimeSessions: history.length,
                pendingTasksCount: pendingTasks.length,
                completedTasksCount: tasksCompletedCount,
                totalTasksCount: dashboardTasks.length,
                streakDays: streak.currentStreak,
                dailyGoalReached: goalProgressPct >= 100,
                daysSinceLastSession,
                activeSessionGoal: session?.goal ?? null,
              }}
              summaryText={
                session
                  ? `Active focus block in progress: "${session.goal}".`
                  : todaySummary.sessions > 0
                  ? `You've logged ${dur(todaySummary.focusedMs)} across ${todaySummary.sessions} session${todaySummary.sessions === 1 ? '' : 's'} today.`
                  : 'Clear the noise, choose one meaningful objective, and begin.'
              }
            />

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Global Search (Ctrl+K)"
                title="Global Search (Ctrl+K)"
                className="inline-flex lg:hidden h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
              >
                <Search size={14} /> <span className="hidden sm:inline">Search</span>
              </button>
              <div className="lg:hidden">
                <NotificationCenter
                  notifications={notifications}
                  preferences={settings.notificationPreferences}
                  onUpdateNotifications={(next) => {
                    setNotifications(next);
                    void repo.saveAppNotifications(next);
                  }}
                  onUpdatePreferences={(nextPrefs) => {
                    void repo.saveSettings({ ...settings, notificationPreferences: nextPrefs });
                  }}
                  onNavigate={(r) => handleNavigate(r as RouteId)}
                />
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard Shortcuts (?)"
                title="Keyboard Shortcuts (?)"
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
              >
                <Keyboard size={15} />
              </button>
              {installPromptEvent && (
                <Button
                  variant="subtle"
                  onClick={async () => {
                    const promptEv = installPromptEvent as unknown as { prompt: () => Promise<void> };
                    await promptEv.prompt();
                    setInstallPromptEvent(null);
                  }}
                  title="Install FocusFlow App"
                  className="text-xs px-3 py-2"
                >
                  <Download size={14} /> <span className="hidden sm:inline">Install App</span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setQuickCaptureOpen(true)}
                title="Quick Capture (Ctrl+Shift+Space)"
              >
                <Zap size={14} className="text-[var(--gold)]" /> Quick Capture
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleNavigate('tasks')}
              >
                <Plus size={14} /> New Task
              </Button>
              <Button
                variant="tertiary"
                size="sm"
                onClick={() => handleNavigate('analytics')}
              >
                <BarChart3 size={14} /> Insights
              </Button>
              <Button
                variant="gold"
                size="sm"
                onClick={() =>
                  session
                    ? handleNavigate('session')
                    : handleQuickStart(settings.defaultFocusDuration || 25, 'Deep Work', 'Deep Focus Session')
                }
              >
                <Play size={13} fill="currentColor" /> {session ? 'Open Timer' : 'Start Focus'}
              </Button>
            </div>
          </header>

          {/* PWA Offline / Update Status */}
          {(isOffline || swWaiting) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                {isOffline && (
                  <span className="inline-flex items-center gap-1.5 text-amber-400">
                    <WifiOff size={13} /> Offline Mode — Timer, Tasks, Habits &amp; Journal continue locally.
                  </span>
                )}
                {swWaiting && (
                  <span className="text-[var(--primary)] font-medium">
                    A new version of FocusFlow is ready.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {swWaiting && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      swWaiting.postMessage({ type: 'SKIP_WAITING' });
                      window.location.reload();
                    }}
                    className="px-3 py-1 text-[11px]"
                  >
                    Update Now
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Storage Health & Recovery Banner */}
          {(storageHealth.quotaExceeded || storageHealth.corruptedKeys.length > 0) && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
            >
              <span>
                <strong>Storage Recovery Notice:</strong>{' '}
                {storageHealth.lastError || 'Local storage encountered a recoverable issue.'}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="subtle"
                  onClick={() => setRoute('settings')}
                  className="px-3 py-1 text-[11px]"
                >
                  Open Data Settings
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => clearStorageHealthIssue()}
                  className="px-2.5 py-1 text-[11px]"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          )}

          {invalidSubRoute ? (
            <ErrorStateView
              compact
              variant="404"
              isAuthenticated
              onGoHome={onReturnToLanding}
              onGoDashboard={() => {
                setInvalidSubRoute(false);
                setRoute('overview');
                if (typeof window !== 'undefined') {
                  window.history.pushState(null, '', '#app/overview');
                }
              }}
            />
          ) : (
            <>
              {/* ROUTE: OVERVIEW */}
              {route === 'overview' && (
            <div
              className={cx(
                'animate-page-enter transition-all',
                activeLayout.compact ? 'space-y-4' : 'space-y-6',
                isCustomizing &&
                  'rounded-3xl ring-2 ring-[var(--primary)] bg-[var(--primary)]/[0.02] p-3 sm:p-4 -m-3 sm:-m-4',
              )}
            >
              {/* Context-Aware Bar + Customize Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[var(--foreground-secondary)]">
                  {session ? (
                    <>
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)] animate-pulse" aria-hidden="true" />
                      <span>
                        Active {session.status === 'break' ? 'break' : 'focus'} session:{' '}
                        <strong className="text-[var(--foreground)]">{session.goal}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setRoute('session')}
                        className="ml-1 font-semibold text-[var(--primary)] hover:underline"
                      >
                        Resume &rarr;
                      </button>
                    </>
                  ) : goalProgressPct >= 100 ? (
                    <span>
                      Daily focus goal reached ({dur(todaySummary.focusedMs)}). Great consistency today.
                    </span>
                  ) : dashboardTasks.length === 0 && todaySummary.sessions === 0 ? (
                    <span>
                      Ready to begin?{' '}
                      <button
                        type="button"
                        onClick={() => setRoute('tasks')}
                        className="font-semibold text-[var(--primary)] hover:underline"
                      >
                        Create your first task
                      </button>{' '}
                      or start a quick 15-minute focus sprint below.
                    </span>
                  ) : (
                    <span>
                      {pendingTasks.length} pending {pendingTasks.length === 1 ? 'task' : 'tasks'} &middot;{' '}
                      {dur(todaySummary.focusedMs)} focused today
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {layoutSavedToast && !isCustomizing && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                    >
                      <CheckCircle2 size={12} /> Layout saved
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isCustomizing) {
                        setDraftLayout(null);
                        setCanvasDraggedIdx(null);
                        setCanvasDropIdx(null);
                      } else {
                        setDraftLayout(cloneLayoutConfig(savedLayout));
                      }
                    }}
                    aria-expanded={isCustomizing}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      isCustomizing
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <Sliders size={12} />
                    {isCustomizing ? 'Editing Layout' : 'Customize Layout'}
                  </button>
                </div>
              </div>

              {draftLayout && (
                <DashboardCustomizePanel
                  draft={draftLayout}
                  onChangeDraft={setDraftLayout}
                  onSave={() => {
                    saveDashboardLayout(draftLayout);
                    setSavedLayout(cloneLayoutConfig(draftLayout));
                    setDraftLayout(null);
                    setCanvasDraggedIdx(null);
                    setCanvasDropIdx(null);
                    setLayoutSavedToast(true);
                    window.setTimeout(() => setLayoutSavedToast(false), 2500);
                  }}
                  onCancel={() => {
                    setDraftLayout(null);
                    setCanvasDraggedIdx(null);
                    setCanvasDropIdx(null);
                  }}
                  onResetDefault={() => {
                    setDraftLayout(applyLayoutPreset('default'));
                  }}
                />
              )}
              {milestoneBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-4 py-3 text-xs animate-fade-in motion-reduce:animate-none"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles size={15} className="shrink-0 text-[var(--primary)]" />
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--foreground)]">
                        {milestoneBanner.title}
                      </span>
                      <span className="text-[var(--foreground-secondary)]">
                        {' '}
                        &mdash; {milestoneBanner.message}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss milestone message"
                    onClick={() => setMilestoneBanner(null)}
                    className="shrink-0 rounded-lg p-1 text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {activeLayout.order.every((wId) => !activeLayout.visible[wId]) && (
                <Card className="p-8 text-center space-y-3 border-dashed">
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    All dashboard widgets are currently hidden.
                  </p>
                  <p className="text-xs text-[var(--foreground-secondary)]">
                    Toggle widgets back on in the customization panel or restore the default layout.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    {!isCustomizing && (
                      <Button
                        variant="ghost"
                        className="px-3 py-1.5 text-xs"
                        onClick={() => setDraftLayout(cloneLayoutConfig(savedLayout))}
                      >
                        Customize Layout
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => {
                        const def = applyLayoutPreset('default');
                        if (isCustomizing) {
                          setDraftLayout(def);
                        } else {
                          saveDashboardLayout(def);
                          setSavedLayout(def);
                        }
                      }}
                    >
                      Restore Default
                    </Button>
                  </div>
                </Card>
              )}

              {activeLayout.order.map((wId, idx) => {
                if (!activeLayout.visible[wId]) return null;
                const size = activeLayout.sizes[wId] ?? 'standard';
                const isDropTarget = isCustomizing && canvasDropIdx === idx && canvasDraggedIdx !== idx;
                const sizeClass =
                  size === 'compact'
                    ? '[&_.p-6]:p-4 [&_.p-5]:p-3.5 opacity-95'
                    : size === 'expanded'
                      ? '[&_.p-6]:sm:p-7'
                      : '';

                let widgetNode: JSX.Element | null = null;

                if (wId === 'hero') {
                  widgetNode = (
                    <DashboardHeroTimer
                      session={session}
                      settings={settings}
                      pendingTasks={pendingTasks}
                      onOpenFocusView={() => setRoute('session')}
                      onOpenAudioView={() => setRoute('audio')}
                    />
                  );
                } else if (wId === 'kpis') {
                  widgetNode = (
                    <section aria-label="Today's Productivity Overview" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {[
                  {
                    label: 'Focus Today',
                    value: dur(todaySummary.focusedMs),
                    sub: todaySummary.sessions > 0 ? `Avg ${dur(todaySummary.avgDurationMs)}` : 'No sessions yet',
                    icon: Clock,
                    iconClass: 'text-[var(--gold)]',
                    target: 'analytics' as RouteId,
                  },
                  {
                    label: 'Sessions',
                    value: String(todaySummary.completed),
                    sub: `${todaySummary.sessions} logged today`,
                    icon: CheckCircle2,
                    iconClass: 'text-[var(--gold)]',
                    target: 'history' as RouteId,
                  },
                  {
                    label: 'Tasks Done',
                    value: String(tasksCompletedCount),
                    sub: `of ${dashboardTasks.length} total`,
                    icon: CheckSquare,
                    iconClass: 'text-[var(--sage)]',
                    valueClass: tasksCompletedCount > 0 ? 'text-[var(--sage)]' : undefined,
                    target: 'tasks' as RouteId,
                  },
                  {
                    label: 'Remaining',
                    value: String(pendingTasks.length),
                    sub: pendingTasks.length === 0 ? 'All caught up' : 'Pending tasks',
                    icon: Layers,
                    iconClass: 'text-[var(--platinum)]',
                    target: 'tasks' as RouteId,
                  },
                  {
                    label: 'Streak',
                    value: `${streak.currentStreak}d`,
                    sub: `Best: ${streak.longestStreak}d`,
                    icon: Flame,
                    iconClass: 'text-[var(--terracotta)]',
                    valueClass: streak.currentStreak > 0 ? 'text-[var(--terracotta)]' : undefined,
                    target: 'achievements' as RouteId,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <Card
                      key={kpi.label}
                      interactive
                      className="group p-4 space-y-1.5 hover:-translate-y-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleNavigate(kpi.target)}
                        className="w-full text-left space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-lg"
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
                  interactive
                  className="group p-4 space-y-1.5 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => handleNavigate('settings')}
                    className="w-full text-left space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-lg"
                    aria-label={`Daily Goal: ${goalProgressPct}%. Open settings`}
                  >
                    <div className="flex items-center justify-between text-ink-400">
                      <Label className="mb-0">Daily Goal</Label>
                      <Target size={15} className="text-[var(--sage)] transition-transform group-hover:scale-110" />
                    </div>
                    <div className="font-mono text-2xl font-light tabular-nums text-[var(--sage)]">
                      {goalProgressPct}%
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                      <div
                        className="h-full rounded-full bg-[var(--sage)] transition-all duration-500"
                        style={{ width: `${goalProgressPct}%` }}
                      />
                    </div>
                  </button>
                </Card>
              </section>
                  );
                } else if (wId === 'motivation') {
                  widgetNode = <DashboardMotivationCard encouragement={dailyEncouragement} />;
                } else if (wId === 'habits') {
                  widgetNode = (
                    <HabitDashboardWidget
                      habits={habits}
                      checkIns={habitCheckIns}
                      onToggleHabit={(habitId) => {
                        const { nextCheckIns } = toggleHabitCheckIn(habitCheckIns, habitId);
                        setHabitCheckIns(nextCheckIns);
                        void repo.saveHabitCheckIns(nextCheckIns);
                      }}
                      onOpenHabits={() => setRoute('habits')}
                    />
                  );
                } else if (wId === 'tasks') {
                  widgetNode = (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 space-y-6">
                  <DashboardTodayTasks
                    tasks={dashboardTasks}
                    onUpdateTasks={(updated) => {
                      const prevDone = dashboardTasks.filter((t) => t.completed).length;
                      const nextDone = updated.filter((t) => t.completed).length;
                      if (nextDone > prevDone) {
                        setMilestoneBanner({
                          key: `task-step-${nextDone}`,
                          title: 'Task Completed',
                          message: getTaskCompletionMessage(nextDone),
                        });
                      }
                      setDashboardTasks(updated);
                      void repo.saveTasks(updated);
                    }}
                    onStartTaskFocus={handleStartTaskFocus}
                    onOpenFullTasks={() => setRoute('tasks')}
                  />
                  <DashboardScheduleReflectionCard
                    timeBlocks={timeBlocks}
                    journalEntries={journalEntries}
                    onSaveIntention={(text) => {
                      const nowTs = Date.now();
                      const entry: JournalEntry = {
                        id: `journal-${nowTs}`,
                        dateKey: getLocalDateStr(),
                        title: text.slice(0, 60),
                        content: text,
                        type: 'daily',
                        tags: ['intention'],
                        createdAt: nowTs,
                        updatedAt: nowTs,
                      };
                      const next = [entry, ...journalEntries];
                      setJournalEntries(next);
                      void repo.saveJournalEntries(next);
                    }}
                    onOpenPlanning={() => setRoute('planning')}
                    onOpenCalendar={() => setRoute('calendar')}
                    onOpenJournal={() => setRoute('journal')}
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
                  );
                } else if (wId === 'analytics') {
                  widgetNode = (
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
                          className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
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
                  );
                } else if (wId === 'insights') {
                  widgetNode = (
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

                      <DashboardRecentActivity
                        history={history}
                        tasks={dashboardTasks}
                        badges={badges}
                        streak={streak}
                        onOpenHistory={() => setRoute('history')}
                      />
                    </div>
                  );
                }

                if (!widgetNode) return null;

                return (
                  <div
                    key={wId}
                    onDragOver={(e) => {
                      if (!isCustomizing || canvasDraggedIdx === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (canvasDropIdx !== idx) setCanvasDropIdx(idx);
                    }}
                    onDrop={(e) => {
                      if (!isCustomizing || canvasDraggedIdx === null) return;
                      e.preventDefault();
                      if (draftLayout) {
                        setDraftLayout({
                          ...draftLayout,
                          preset: 'custom',
                          order: reorderWidgets(draftLayout.order, canvasDraggedIdx, idx),
                        });
                      }
                      setCanvasDraggedIdx(null);
                      setCanvasDropIdx(null);
                    }}
                    onDragEnd={() => {
                      setCanvasDraggedIdx(null);
                      setCanvasDropIdx(null);
                    }}
                    className={cx(
                      'relative transition-all',
                      sizeClass,
                      isCustomizing && 'rounded-2xl',
                      isDropTarget &&
                        'ring-2 ring-dashed ring-[var(--primary)] ring-offset-2 ring-offset-[var(--background)]',
                      isCustomizing && canvasDraggedIdx === idx && 'opacity-50',
                    )}
                  >
                    {isCustomizing && (
                      <div className="mb-1.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px]">
                        <div
                          draggable
                          onDragStart={(e) => {
                            setCanvasDraggedIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', wId);
                          }}
                          className="inline-flex items-center gap-1.5 font-medium text-[var(--foreground)] cursor-grab active:cursor-grabbing select-none"
                          title="Drag to reorder widget"
                        >
                          <GripVertical size={13} className="text-[var(--foreground-secondary)]" />
                          <span>{WIDGET_REGISTRY.find((w) => w.id === wId)?.label ?? wId}</span>
                        </div>
                        <span className="rounded-md bg-[var(--background-secondary)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--foreground-secondary)]">
                          {size}
                        </span>
                      </div>
                    )}
                    {widgetNode}
                  </div>
                );
              })}
            </div>
          )}

          {/* ROUTE: FOCUS */}
          <RouteErrorBoundary
            routeName={activeRouteLabel}
            onReturnToDashboard={() => setRoute('overview')}
          >
          <Suspense fallback={<SkeletonView />}>
          {route === 'session' && (
            <div className="animate-page-enter space-y-6">
              {session ? <ActiveSession session={session} /> : <SessionSetup settings={settings} />}
            </div>
          )}

          {/* ROUTE: PLANNING */}
          {route === 'planning' && (
            <div className="animate-page-enter space-y-6">
              <FocusPlanning
                settings={settings}
                tasks={dashboardTasks}
                onUpdateTasks={(updated) => {
                  setDashboardTasks(updated);
                  void repo.saveTasks(updated);
                }}
                onStartTaskFocus={handleStartTaskFocus}
              />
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
                recurringSchedules={recurringSchedules}
                onUpdateSchedules={(updated) => {
                  setRecurringSchedules(updated);
                  void repo.saveRecurringSchedules(updated);
                }}
                customTemplates={customTemplates}
                onUpdateTemplates={(updated) => {
                  setCustomTemplates(updated);
                  void repo.saveTaskTemplates(updated);
                }}
              />
            </div>
          )}

          {/* ROUTE: INBOX */}
          {route === 'inbox' && (
            <div className="animate-page-enter space-y-6">
              <QuickCaptureInbox
                items={inboxItems}
                onUpdateItems={(updated) => {
                  setInboxItems(updated);
                  void repo.saveInboxItems(updated);
                }}
                onConvertToTask={(newTask, inboxItemId) => {
                  const nextTasks = [newTask, ...dashboardTasks];
                  const nextInbox = inboxItems.map((item) =>
                    item.id === inboxItemId
                      ? { ...item, archived: true, convertedTaskId: newTask.id }
                      : item,
                  );
                  setDashboardTasks(nextTasks);
                  setInboxItems(nextInbox);
                  void repo.saveTasks(nextTasks);
                  void repo.saveInboxItems(nextInbox);
                }}
                onOpenQuickCapture={() => setQuickCaptureOpen(true)}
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
              <FocusConsistencyMap
                history={history}
                tasks={dashboardTasks}
                onSelectDate={() => undefined}
              />
              <Analytics history={history} settings={settings} tasks={dashboardTasks} />
            </div>
          )}

          {/* ROUTE: TIMELINE */}
          {route === 'timeline' && (
            <div className="animate-page-enter space-y-6">
              <FocusTimeline history={history} />
            </div>
          )}

          {/* ROUTE: CALENDAR (TIME BLOCKING) */}
          {route === 'calendar' && (
            <div className="animate-page-enter space-y-6">
              <TimeBlockingCalendar
                blocks={timeBlocks}
                tasks={dashboardTasks}
                history={history}
                settings={settings}
                onUpdateBlocks={(updated) => {
                  setTimeBlocks(updated);
                  void repo.saveTimeBlocks(updated);
                }}
                onStartBlockFocus={(block) => {
                  const linkedTask = block.taskId
                    ? dashboardTasks.find((t) => t.id === block.taskId)
                    : undefined;
                  void send({
                    type: 'START',
                    goal: block.title,
                    tag: block.tag,
                    minutes: block.durationMinutes,
                    sensitivity: settings.defaultSensitivity || 'moderate',
                    tasks: linkedTask ? [linkedTask] : undefined,
                  });
                  setRoute('session');
                }}
              />
            </div>
          )}

          {/* ROUTE: FOCUS RITUALS */}
          {route === 'rituals' && (
            <div className="animate-page-enter space-y-6">
              <FocusRituals
                customRituals={customRituals}
                ritualHistory={ritualHistory}
                tasks={dashboardTasks}
                defaultRitualId={defaultRitualId}
                onUpdateRituals={(updated) => {
                  setCustomRituals(updated);
                  void repo.saveFocusRituals(updated);
                }}
                onSetDefaultRitual={(id) => {
                  setDefaultRitualId(id);
                  try {
                    localStorage.setItem('focusflow_default_ritual', id);
                  } catch {
                    /* noop */
                  }
                }}
                onRecordCompletion={(entry) => {
                  const next = [entry, ...ritualHistory];
                  setRitualHistory(next);
                  void repo.addRitualCompletion(entry);
                }}
                onSessionStarted={() => setRoute('session')}
              />
            </div>
          )}

          {/* ROUTE: WEEKLY REPORT */}
          {route === 'weekly' && (
            <div className="animate-page-enter space-y-6">
              <WeeklyReport
                history={history}
                settings={settings}
                tasks={dashboardTasks}
                recoveryEvents={recoveryEvents}
                savedReviews={weeklyReviews}
                onSaveReview={(rev) => {
                  const next = [rev, ...weeklyReviews.filter((r) => r.weekStartDate !== rev.weekStartDate)];
                  setWeeklyReviews(next);
                  void repo.saveWeeklyReview(rev);
                }}
                onUpdateDailyGoal={(dailyMinutes) => {
                  void repo.saveSettings({ ...settings, dailyGoalMinutes: dailyMinutes });
                }}
                onCreateNextWeekTasks={(titles) => {
                  const nowTs = Date.now();
                  const nextMonday = getLocalDateStr(new Date(nowTs + 7 * 86_400_000));
                  const created: TaskItem[] = titles.map((title, idx) => ({
                    id: `task-wk-${nowTs}-${idx}`,
                    title,
                    completed: false,
                    status: 'todo',
                    priority: 'high',
                    dueDate: nextMonday,
                    estimatedMinutes: 30,
                    actualMinutes: 0,
                    subtasks: [],
                    tag: 'Deep Work',
                    createdAt: nowTs,
                  }));
                  const merged = [...created, ...dashboardTasks];
                  setDashboardTasks(merged);
                  void repo.saveTasks(merged);
                }}
              />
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

          {/* ROUTE: HABIT TRACKER */}
          {route === 'habits' && (
            <div className="animate-page-enter space-y-6">
              <HabitTracker
                habits={habits}
                checkIns={habitCheckIns}
                tasks={dashboardTasks}
                onUpdateHabits={(next) => {
                  setHabits(next);
                  void repo.saveHabits(next);
                }}
                onUpdateCheckIns={(next) => {
                  setHabitCheckIns(next);
                  void repo.saveHabitCheckIns(next);
                }}
                onStartHabitFocus={(habit) => {
                  void send({
                    type: 'START',
                    goal: habit.title,
                    tag: habit.linkedTag || 'Deep Work',
                    minutes: 20,
                    sensitivity: settings.defaultSensitivity || 'moderate',
                  });
                  setRoute('session');
                }}
              />
            </div>
          )}

          {/* ROUTE: FOCUS JOURNAL */}
          {route === 'journal' && (
            <div className="animate-page-enter space-y-6">
              <FocusJournal
                entries={journalEntries}
                history={history}
                tasks={dashboardTasks}
                habits={habits}
                onSaveEntries={(next) => {
                  setJournalEntries(next);
                  void repo.saveJournalEntries(next);
                }}
              />
            </div>
          )}

          {/* ROUTE: DISTRACTION ANALYTICS */}
          {route === 'distractions' && (
            <div className="animate-page-enter space-y-6">
              <DistractionAnalytics
                events={recoveryEvents}
                history={history}
                tasks={dashboardTasks}
                onAddEvent={(ev) => {
                  const next = [ev, ...recoveryEvents];
                  setRecoveryEvents(next);
                  void repo.addRecoveryEvent(ev);
                }}
                onUpdateEvent={(ev) => {
                  setRecoveryEvents((prev) => prev.map((e) => (e.id === ev.id ? ev : e)));
                  void repo.updateRecoveryEvent(ev);
                }}
                onDeleteEvent={(id) => {
                  setRecoveryEvents((prev) => prev.filter((e) => e.id !== id));
                  void repo.deleteRecoveryEvent(id);
                }}
              />
            </div>
          )}

          {/* ROUTE: PRODUCTIVITY COACH */}
          {route === 'coach' && (
            <div className="animate-page-enter space-y-6">
              <ProductivityCoach
                history={history}
                tasks={dashboardTasks}
                settings={settings}
                recoveryEvents={recoveryEvents}
                ritualHistory={ritualHistory}
                feedbackList={coachFeedback}
                onSaveFeedback={(fb) => {
                  setCoachFeedback((prev) => [
                    fb,
                    ...prev.filter((f) => f.recommendationId !== fb.recommendationId),
                  ]);
                  void repo.saveCoachFeedback(fb);
                }}
              />
            </div>
          )}

          {/* ROUTE: ACHIEVEMENTS */}
          {route === 'achievements' && (
            <div className="animate-page-enter space-y-6">
              <GamificationWidget
                history={history}
                settings={settings}
                tasks={dashboardTasks}
                recoveryEvents={recoveryEvents}
                customChallenges={customChallenges}
                claimedRewards={claimedRewards}
                onSaveCustomChallenges={(next) => {
                  setCustomChallenges(next);
                  void repo.saveCustomChallenges(next);
                }}
                onClaimReward={async (reward) => {
                  const ok = await repo.claimChallengeReward(reward);
                  if (ok) {
                    setClaimedRewards((prev) => [reward, ...prev]);
                    await repo.recordXPTransaction({
                      id: `xp-${reward.claimKey}`,
                      timestamp: reward.claimedAt,
                      amount: reward.xpAwarded,
                      reason: `Challenge: ${reward.title}`,
                    });
                  }
                  return ok;
                }}
                onToggleGamification={(enabled) => {
                  void repo.saveSettings({ ...settings, gamificationEnabled: enabled });
                }}
              />
            </div>
          )}

          {/* ROUTE: PROJECTS & WORKSPACES */}
          {route === 'projects' && (
            <div className="animate-page-enter space-y-6">
              <ProjectsManager
                projects={projects}
                tasks={dashboardTasks}
                history={history}
                onSaveProjects={(next) => {
                  setProjects(next);
                  void repo.saveProjects(next);
                }}
                onUpdateTasks={(next) => {
                  setDashboardTasks(next);
                  void repo.saveTasks(next);
                }}
                onStartProjectFocus={(proj) => {
                  void send({
                    type: 'START',
                    goal: `Project: ${proj.name}`,
                    tag: 'Deep Work',
                    minutes: settings.defaultFocusDuration || 25,
                    sensitivity: settings.defaultSensitivity || 'moderate',
                  });
                  setRoute('session');
                }}
              />
            </div>
          )}

          {/* ROUTE: HELP CENTER & FEEDBACK */}
          {route === 'help' && (
            <div className="animate-page-enter space-y-6">
              <HelpCenterPortal onOpenShortcuts={() => setShortcutsOpen(true)} />
            </div>
          )}

          {/* ROUTE: SETTINGS */}
          {route === 'settings' && (
            <div className="animate-page-enter space-y-6">
              <SettingsView settings={settings} history={history} />
            </div>
          )}
          </Suspense>
          </RouteErrorBoundary>
            </>
          )}

          {/* Lower Bar / Workspace Footer */}
          <footer className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-[11px] text-[var(--muted-foreground)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--foreground)]">FocusFlow</span>
              <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--primary)]">
                v{APP_VERSION}
              </span>
              <span>&middot; Local-First Workspace</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigate('help')}
                className="hover:text-[var(--primary)] transition-colors"
              >
                Help &amp; Docs
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('settings')}
                className="hover:text-[var(--primary)] transition-colors"
              >
                Preferences
              </button>
              {onReturnToLanding && (
                <button
                  type="button"
                  onClick={onReturnToLanding}
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Website
                </button>
              )}
              <span>&copy; {new Date().getFullYear()} FocusFlow</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Global Quick Capture Modal */}
      <QuickCaptureModal
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        onCapture={(item) => {
          const next = [item, ...inboxItems];
          setInboxItems(next);
          void repo.saveInboxItems(next);
        }}
      />

      {/* Keyboard Shortcuts Reference Modal */}
      <ShortcutsModal
        open={shortcutsOpen}
        overrides={shortcutOverrides}
        onClose={() => setShortcutsOpen(false)}
        onSaveOverrides={(next) => {
          setShortcutOverrides(next);
          void repo.saveShortcutOverrides(next);
        }}
      />

      {/* Global Command-Palette Search */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={(r) => handleNavigate(r as RouteId)}
        onExecuteCommand={(cmdId) => {
          if (cmdId.startsWith('nav-')) {
            handleNavigate(cmdId.replace('nav-', '') as RouteId);
          } else if (cmdId === 'action-start-focus') {
            handleQuickStart(settings.defaultFocusDuration || 25, 'Deep Work', 'Deep Focus Session');
          } else if (cmdId === 'action-toggle-focus') {
            if (session) void send({ type: session.status === 'active' ? 'PAUSE' : 'RESUME' });
            else handleQuickStart(settings.defaultFocusDuration || 25, 'Deep Work', 'Deep Focus Session');
          } else if (cmdId === 'action-complete-session') {
            if (session) void send({ type: 'COMPLETE' });
          } else if (cmdId === 'action-quick-capture') {
            setQuickCaptureOpen(true);
          } else if (cmdId === 'action-add-task') {
            handleNavigate('tasks');
          } else if (cmdId === 'action-toggle-theme') {
            toggleTheme();
          } else if (cmdId === 'action-zen-mode' || cmdId === 'action-recovery-mode') {
            handleNavigate('session');
          } else if (cmdId === 'action-shortcuts') {
            setShortcutsOpen(true);
          } else if (cmdId === 'action-restart-onboarding') {
            try {
              localStorage.removeItem('focusflow_onboarding_completed');
              window.location.reload();
            } catch {
              /* noop */
            }
          }
        }}
        tasks={dashboardTasks}
        projects={projects}
        history={history}
        inboxItems={inboxItems}
        journalEntries={journalEntries}
        habits={habits}
        customTemplates={customTemplates}
        favoriteQuoteIds={favoriteQuoteIds}
        settings={settings}
      />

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
                active
                  ? 'text-[var(--primary)] bg-[var(--accent-soft)]'
                  : 'text-[var(--foreground-secondary)]',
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
