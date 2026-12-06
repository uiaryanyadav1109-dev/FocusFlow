import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Database,
  Download,
  Eye,
  Info,
  LayoutGrid,
  ListTodo,
  Lock,
  MousePointer2,
  Music2,
  Palette,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  User,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AccessibilitySettings,
  FocusMode,
  GreetingPreferences,
  NotificationPreferences,
  Sensitivity,
  SessionRecord,
  Settings,
  TaskPriority,
} from '../../types';
import { repo } from '../../services/repository';
import { getStorageHealth } from '../../services/storage';
import {
  audioEngine,
  MIX_PRESETS,
  SOUND_TRACKS,
  type AudioTimerPrefs,
  type SoundTrackId,
} from '../../services/audio';
import {
  applyLayoutPreset,
  LAYOUT_PRESETS,
  loadDashboardLayout,
  saveDashboardLayout,
  WIDGET_REGISTRY,
  type DashboardLayoutConfig,
  type LayoutPresetId,
  type OverviewWidgetId,
} from '../../shared/dashboardLayout';
import { AccountManager } from '../auth/AccountManager';
import { DataExport } from './DataExport';
import { LaunchReadinessModal } from '../layout/LaunchReadinessModal';
import { Badge, Button, Card, ConfirmDialog, Toggle, cx } from '../ui/primitives';

type SettingsTabId =
  | 'general'
  | 'appearance'
  | 'focus'
  | 'tasks'
  | 'audio'
  | 'notifications'
  | 'dashboard'
  | 'data'
  | 'account';

interface TabMeta {
  id: SettingsTabId;
  label: string;
  description: string;
  icon: typeof User;
  keywords: string[];
}

const STARTUP_ROUTE_KEY = 'focusflow_startup_route';

const DEFAULT_NOTIF_PREFS: NotificationPreferences = {
  enabled: true,
  sessionStart: false,
  sessionComplete: true,
  breakStart: false,
  breakComplete: true,
  dailyGoalReached: true,
  streakMilestone: true,
  soundEnabled: true,
  quietHoursEnabled: false,
  quietHoursStart: 22,
  quietHoursEnd: 7,
};

const DEFAULT_ACC_PREFS: AccessibilitySettings = {
  reducedMotion: false,
  highContrast: false,
  fontScale: 'normal',
};

const DEFAULT_GREETING_PREFS: GreetingPreferences = {
  personalizedEnabled: true,
  activityMessagesEnabled: true,
  animationsEnabled: true,
  tone: 'concise',
  preferredDisplayName: '',
};

const STARTUP_ROUTE_OPTIONS: { value: string; label: string }[] = [
  { value: 'overview', label: 'Overview (Dashboard)' },
  { value: 'focus', label: 'Focus Timer' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'blocker', label: 'Website Blocker' },
  { value: 'sounds', label: 'Ambient Sounds' },
];

const TABS: TabMeta[] = [
  {
    id: 'general',
    label: 'General',
    description: 'Identity, time & date format, startup page',
    icon: Sliders,
    keywords: ['name', 'greeting', 'time', 'date', '12h', '24h', 'timezone', 'startup', 'landing'],
  },
  {
    id: 'appearance',
    label: 'Appearance',
    description: 'Theme, accents, density & accessibility',
    icon: Palette,
    keywords: ['theme', 'dark', 'light', 'system', 'accent', 'density', 'motion', 'contrast', 'font', 'cursor', 'preview'],
  },
  {
    id: 'focus',
    label: 'Focus & Timer',
    description: 'Durations, breaks, auto-start & site shielding',
    icon: Clock,
    keywords: ['timer', 'pomodoro', 'break', 'long break', 'auto', 'mode', 'blocker', 'shield', 'strict', 'whitelist'],
  },
  {
    id: 'tasks',
    label: 'Tasks & Productivity',
    description: 'Task defaults, daily goal & gamification',
    icon: ListTodo,
    keywords: ['priority', 'view', 'sort', 'goal', 'xp', 'gamification', 'streak', 'tasks'],
  },
  {
    id: 'audio',
    label: 'Sounds & Music',
    description: 'Volume, chimes, presets & timer audio rules',
    icon: Music2,
    keywords: ['audio', 'sound', 'volume', 'music', 'ambient', 'preset', 'loop', 'favorites', 'chime'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Browser permission, alerts & quiet hours',
    icon: Bell,
    keywords: ['notifications', 'alerts', 'permission', 'quiet hours', 'streak', 'goal'],
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview widgets & layout presets',
    icon: LayoutGrid,
    keywords: ['dashboard', 'widgets', 'layout', 'preset', 'customize', 'overview'],
  },
  {
    id: 'data',
    label: 'Privacy & Data',
    description: 'Storage health, backups, exports & about',
    icon: Database,
    keywords: ['privacy', 'backup', 'export', 'import', 'json', 'csv', 'reset', 'clear', 'storage', 'about'],
  },
  {
    id: 'account',
    label: 'Account & Security',
    description: 'Profile, cloud sync & authentication',
    icon: User,
    keywords: ['account', 'profile', 'sync', 'cloud', 'auth', 'sign in', 'security'],
  },
];

const ACCENT_OPTIONS: {
  id: NonNullable<Settings['accentColor']>;
  label: string;
  swatch: string;
}[] = [
  { id: 'amber', label: 'Champagne Gold', swatch: '#D4AF63' },
  { id: 'emerald', label: 'Emerald Sage', swatch: '#10B981' },
  { id: 'indigo', label: 'Indigo Mist', swatch: '#6366F1' },
  { id: 'rose', label: 'Warm Rose', swatch: '#F43F5E' },
];

const FOCUS_MODES: { id: FocusMode; label: string }[] = [
  { id: 'pomodoro', label: 'Pomodoro (25/5)' },
  { id: 'flow', label: 'Flow State (45/10)' },
  { id: 'sprint', label: 'Sprint (15/3)' },
  { id: 'ultradian', label: 'Ultradian (90/20)' },
  { id: 'custom', label: 'Custom' },
];

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-b border-[var(--border)] last:border-b-0">
      <div className="min-w-0 space-y-0.5">
        <div className="text-sm font-medium text-[var(--foreground)]">{title}</div>
        {description && (
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">{description}</p>
        )}
      </div>
      <div className="shrink-0 flex items-center gap-2">{children}</div>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  subtitle,
  badge,
}: {
  icon: typeof User;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
          <Icon size={17} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-[var(--foreground)]">{title}</h3>
          {subtitle && <p className="text-xs text-[var(--foreground-secondary)]">{subtitle}</p>}
        </div>
      </div>
      {badge}
    </div>
  );
}

function formatHourOption(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

export function SettingsView({
  settings,
  history = [],
}: {
  settings: Settings;
  history?: SessionRecord[];
}) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('general');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(
    null,
  );
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [startupRoute, setStartupRoute] = useState<string>(() => {
    try {
      return localStorage.getItem(STARTUP_ROUTE_KEY) || 'overview';
    } catch {
      return 'overview';
    }
  });

  // Audio engine live state
  const [audioVolume, setAudioVolume] = useState<number>(() => audioEngine.getMasterVolume());
  const [audioLooping, setAudioLooping] = useState<boolean>(() => audioEngine.isLooping());
  const [audioTimerPrefs, setAudioTimerPrefs] = useState<AudioTimerPrefs>(() =>
    audioEngine.getTimerPrefs(),
  );
  const [favoriteTracks, setFavoriteTracks] = useState<SoundTrackId[]>(() =>
    audioEngine.getFavorites(),
  );

  // Dashboard layout live state
  const [dashLayout, setDashLayout] = useState<DashboardLayoutConfig>(() => loadDashboardLayout());

  // Browser notification permission live state
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setStatusMsg({ tone, text });
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const resolvedTheme =
      settings.theme === 'system'
        ? window.matchMedia?.('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : settings.theme;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = settings.layoutDensity ?? 'comfortable';
    root.dataset.accent = settings.accentColor ?? 'amber';
    root.classList.toggle('high-contrast', Boolean(settings.accessibility?.highContrast));
    root.classList.toggle('reduce-motion', Boolean(settings.accessibility?.reducedMotion));
    const scale = settings.accessibility?.fontScale ?? 'normal';
    root.style.fontSize = scale === 'xlarge' ? '18px' : scale === 'large' ? '17px' : '16px';
  }, [settings]);

  const save = (patch: Partial<Settings>, message = 'Preferences saved') => {
    const next: Settings = { ...settings, ...patch };
    repo.saveSettings(next);
    notify(message, 'success');
  };

  const updateNotifications = (patch: Partial<NotificationPreferences>) => {
    const current = settings.notificationPreferences ?? DEFAULT_NOTIF_PREFS;
    save({ notificationPreferences: { ...current, ...patch } }, 'Notification preferences updated');
  };

  const updateAccessibility = (patch: Partial<AccessibilitySettings>) => {
    const current = settings.accessibility ?? DEFAULT_ACC_PREFS;
    save({ accessibility: { ...current, ...patch } }, 'Accessibility preferences updated');
  };

  const updateGreeting = (patch: Partial<GreetingPreferences>) => {
    const current = settings.greetingPreferences ?? DEFAULT_GREETING_PREFS;
    save({ greetingPreferences: { ...current, ...patch } }, 'Greeting preferences updated');
  };

  const handleStartupRouteChange = (route: string) => {
    setStartupRoute(route);
    try {
      localStorage.setItem(STARTUP_ROUTE_KEY, route);
    } catch {
      // ignore storage quota errors
    }
    notify('Default startup page updated', 'success');
  };

  const handleRequestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPerm('unsupported');
      notify('Browser notifications are not supported in this environment.', 'error');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserPerm(result);
      if (result === 'granted') {
        notify('Browser notifications enabled.', 'success');
      } else if (result === 'denied') {
        notify('Browser notifications were blocked. Allow them in browser site settings.', 'error');
      } else {
        notify('Browser notification prompt dismissed.', 'info');
      }
    } catch {
      notify('Could not request notification permission.', 'error');
    }
  };

  const handleExportBackup = async () => {
    try {
      const payload = await repo.createBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('JSON backup downloaded.', 'success');
    } catch {
      notify('Failed to create JSON backup.', 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await repo.restoreBackup(parsed);
      if (res.success) {
        notify('Backup restored successfully.', 'success');
      } else {
        notify(res.error || 'Failed to restore backup.', 'error');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to restore backup.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleVolumeChange = (vol: number) => {
    setAudioVolume(vol);
    audioEngine.setMasterVolume(vol);
    repo.saveSettings({ ...settings, defaultVolume: vol });
  };

  const handleToggleLoop = () => {
    audioEngine.toggleLooping();
    const next = audioEngine.isLooping();
    setAudioLooping(next);
    notify(next ? 'Loop playback enabled' : 'Loop playback disabled');
  };

  const handleAudioTimerPref = (patch: Partial<AudioTimerPrefs>) => {
    audioEngine.updateTimerPrefs(patch);
    setAudioTimerPrefs(audioEngine.getTimerPrefs());
    notify('Timer audio automation updated');
  };

  const handleRemoveFavorite = (id: SoundTrackId) => {
    audioEngine.toggleFavorite(id);
    setFavoriteTracks(audioEngine.getFavorites());
    notify('Updated favorite tracks');
  };

  const handleApplyDashPreset = (presetId: Exclude<LayoutPresetId, 'custom'>) => {
    const next = applyLayoutPreset(presetId);
    saveDashboardLayout(next);
    setDashLayout(next);
    notify(`Applied "${LAYOUT_PRESETS[presetId].label}" dashboard preset`);
  };

  const handleToggleWidget = (id: OverviewWidgetId) => {
    const next: DashboardLayoutConfig = {
      ...dashLayout,
      preset: 'custom',
      visible: {
        ...dashLayout.visible,
        [id]: !dashLayout.visible[id],
      },
    };
    saveDashboardLayout(next);
    setDashLayout(next);
    notify('Dashboard widget visibility updated');
  };

  const filteredTabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TABS;
    return TABS.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q)),
    );
  }, [searchQuery]);

  const effectiveTab: SettingsTabId = filteredTabs.some((t) => t.id === activeTab)
    ? activeTab
    : (filteredTabs[0]?.id ?? 'general');

  const storageHealth = getStorageHealth();
  const detectedTimezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';
  const notifPrefs = settings.notificationPreferences ?? DEFAULT_NOTIF_PREFS;
  const accPrefs = settings.accessibility ?? DEFAULT_ACC_PREFS;
  const greetingPrefs = settings.greetingPreferences ?? DEFAULT_GREETING_PREFS;

  const inputClass =
    'rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:outline-none focus:border-[var(--gold)] transition-colors';

  return (
    <div data-page="settings" className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
            Settings &amp; Personalization
          </h1>
          <p className="text-sm text-[var(--foreground-secondary)] mt-0.5">
            Configure your FocusFlow workspace, timer behavior, audio environment, and data controls.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings..."
            aria-label="Search settings"
            className={cx(inputClass, 'w-full pl-9 pr-8 py-2 text-xs')}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear settings search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Live Save / Feedback Toast */}
      {statusMsg && (
        <div
          role="status"
          className={cx(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium',
            statusMsg.tone === 'error'
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-400'
              : statusMsg.tone === 'info'
                ? 'border-[var(--border-hover)] bg-[var(--surface)] text-[var(--foreground-secondary)]'
                : 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]',
          )}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            <span>{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss status message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Mobile Horizontal Nav */}
      <div className="flex lg:hidden gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filteredTabs.map((tab) => {
          const Icon = tab.icon;
          const selected = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cx(
                'flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition-all',
                selected
                  ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-4">
          <Card className="p-2 space-y-1">
            {filteredTabs.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--foreground-muted)]">
                No settings match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredTabs.map((tab) => {
                const Icon = tab.icon;
                const selected = effectiveTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cx(
                      'w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-all border',
                      selected
                        ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                        : 'border-transparent text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <Icon size={16} className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium leading-tight">{tab.label}</div>
                      <div
                        className={cx(
                          'text-[11px] truncate mt-0.5',
                          selected ? 'text-[var(--gold)]/80' : 'text-[var(--foreground-muted)]',
                        )}
                      >
                        {tab.description}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </Card>
        </aside>

        {/* Main Content Panel */}
        <div className="lg:col-span-9 space-y-5">
          {/* 1. GENERAL */}
          {effectiveTab === 'general' && (
            <Card className="p-6 space-y-4">
              <SectionHeading
                icon={Sliders}
                title="General Preferences"
                subtitle="Personalize your greeting, clock & date formatting, and startup route."
              />

              <SettingRow
                title="Preferred Display Name"
                description="Overrides your account name in the Dashboard welcome header."
              >
                <input
                  type="text"
                  value={greetingPrefs.preferredDisplayName ?? ''}
                  onChange={(e) => updateGreeting({ preferredDisplayName: e.target.value })}
                  placeholder="Your name"
                  className={cx(inputClass, 'w-52')}
                />
              </SettingRow>

              <SettingRow
                title="Personalized Welcome Header"
                description="Show contextual greeting based on time of day and recent focus activity."
              >
                <Toggle
                  checked={greetingPrefs.personalizedEnabled}
                  onChange={(v) => updateGreeting({ personalizedEnabled: v })}
                  label="Personalized welcome header"
                />
              </SettingRow>

              <SettingRow
                title="Greeting Tone"
                description="Choose between concise productivity prompts or motivational messages."
              >
                <div className="flex gap-1.5">
                  {(['concise', 'motivational'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => updateGreeting({ tone })}
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-all',
                        greetingPrefs.tone === tone
                          ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                          : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                      )}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow
                title="Time Format"
                description="Controls timestamps across the dashboard clock, history, and schedules."
              >
                <div className="flex gap-1.5">
                  {(['12h', '24h'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => save({ timeFormat: fmt })}
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                        (settings.timeFormat ?? '12h') === fmt
                          ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                          : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                      )}
                    >
                      {fmt === '12h' ? '12-hour' : '24-hour'}
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow
                title="Date Format"
                description="Preferred format for session logs and task due dates."
              >
                <select
                  value={settings.dateFormat ?? 'long'}
                  onChange={(e) => save({ dateFormat: e.target.value as Settings['dateFormat'] })}
                  className={inputClass}
                >
                  <option value="long">Dec 2, 2026 (Long)</option>
                  <option value="short">12/02/2026 (Short)</option>
                  <option value="iso">2026-12-02 (ISO)</option>
                </select>
              </SettingRow>

              <SettingRow
                title="Detected Timezone"
                description="Automatically synced with your system clock for accurate daily streaks."
              >
                <Badge tone="neutral">{detectedTimezone}</Badge>
              </SettingRow>

              <SettingRow
                title="Default Startup Page"
                description="Which section opens first when launching FocusFlow without a deep link."
              >
                <select
                  value={startupRoute}
                  onChange={(e) => handleStartupRouteChange(e.target.value)}
                  className={inputClass}
                >
                  {STARTUP_ROUTE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </SettingRow>
            </Card>
          )}

          {/* 2. APPEARANCE */}
          {effectiveTab === 'appearance' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-5">
                <SectionHeading
                  icon={Palette}
                  title="Theme & Visual Style"
                  subtitle="Fine-tune surfaces, accent color, layout density, and accessibility."
                />

                <SettingRow
                  title="Color Theme"
                  description="Choose Obsidian Dark, Clean Light, or follow your OS preference."
                >
                  <div className="flex gap-1.5">
                    {(['dark', 'light', 'system'] as const).map((themeOpt) => (
                      <button
                        key={themeOpt}
                        type="button"
                        onClick={() => save({ theme: themeOpt }, `Theme set to ${themeOpt}`)}
                        className={cx(
                          'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-all',
                          settings.theme === themeOpt
                            ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {themeOpt}
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Accent Color"
                  description="Applies to highlights, progress indicators, and active states."
                >
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_OPTIONS.map((acc) => {
                      const active = (settings.accentColor ?? 'amber') === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => save({ accentColor: acc.id }, `Accent set to ${acc.label}`)}
                          title={acc.label}
                          className={cx(
                            'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-all',
                            active
                              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--foreground)] font-medium'
                              : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                          )}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-black/20"
                            style={{ backgroundColor: acc.swatch }}
                          />
                          <span>{acc.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Layout Density"
                  description="Adjust card padding and vertical spacing across workspace views."
                >
                  <div className="flex gap-1.5">
                    {(['comfortable', 'compact'] as const).map((density) => (
                      <button
                        key={density}
                        type="button"
                        onClick={() => save({ layoutDensity: density })}
                        className={cx(
                          'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-all',
                          (settings.layoutDensity ?? 'comfortable') === density
                            ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {density}
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Text Scale"
                  description="Increase base typography size for improved readability."
                >
                  <div className="flex gap-1.5">
                    {(['normal', 'large', 'xlarge'] as const).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => updateAccessibility({ fontScale: scale })}
                        className={cx(
                          'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-all',
                          accPrefs.fontScale === scale
                            ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {scale}
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Reduce Motion"
                  description="Minimize transitions and ambient animations across the interface."
                >
                  <Toggle
                    checked={accPrefs.reducedMotion}
                    onChange={(v) => updateAccessibility({ reducedMotion: v })}
                    label="Reduce motion"
                  />
                </SettingRow>

                <SettingRow
                  title="High Contrast Mode"
                  description="Strengthen border and text contrast for clearer visual separation."
                >
                  <Toggle
                    checked={accPrefs.highContrast}
                    onChange={(v) => updateAccessibility({ highContrast: v })}
                    label="High contrast mode"
                  />
                </SettingRow>

                <SettingRow
                  title="Custom Focus Cursor"
                  description="Enable the subtle champagne spotlight cursor effect on desktop."
                >
                  <div className="flex items-center gap-2">
                    <MousePointer2 size={14} className="text-[var(--foreground-muted)]" />
                    <Toggle
                      checked={Boolean(settings.customCursorEnabled)}
                      onChange={(v) => save({ customCursorEnabled: v })}
                      label="Custom focus cursor"
                    />
                  </div>
                </SettingRow>
              </Card>

              {/* Live Appearance Preview */}
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--foreground-muted)]">
                    <Eye size={13} />
                    <span>Live Appearance Preview</span>
                  </div>
                  <Badge tone="gold">
                    {settings.theme} · {settings.accentColor ?? 'amber'}
                  </Badge>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[var(--foreground)]">
                      Deep Work Sprint — {settings.defaultFocusDuration}m
                    </div>
                    <p className="text-xs text-[var(--foreground-secondary)]">
                      Previewing {settings.layoutDensity ?? 'comfortable'} spacing &amp; {accPrefs.fontScale} typography.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" type="button">
                      Secondary
                    </Button>
                    <Button variant="gold" size="sm" type="button">
                      <Sparkles size={13} /> Primary
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* 3. FOCUS & TIMER */}
          {effectiveTab === 'focus' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <SectionHeading
                  icon={Clock}
                  title="Focus & Timer Lifecycle"
                  subtitle="Configure default session lengths, break cadence, and auto-transitions."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--foreground-secondary)]">
                      Default Focus Duration (min)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={settings.defaultFocusDuration}
                      onChange={(e) =>
                        save({ defaultFocusDuration: Math.max(1, Number(e.target.value) || 25) })
                      }
                      className={cx(inputClass, 'w-full')}
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--foreground-secondary)]">
                      Short Break Duration (min)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={settings.defaultBreakDuration}
                      onChange={(e) =>
                        save({ defaultBreakDuration: Math.max(1, Number(e.target.value) || 5) })
                      }
                      className={cx(inputClass, 'w-full')}
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--foreground-secondary)]">
                      Long Break Duration (min)
                    </span>
                    <input
                      type="number"
                      min={5}
                      max={90}
                      value={settings.longBreakDuration ?? 15}
                      onChange={(e) =>
                        save({ longBreakDuration: Math.max(5, Number(e.target.value) || 15) })
                      }
                      className={cx(inputClass, 'w-full')}
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--foreground-secondary)]">
                      Sessions Before Long Break
                    </span>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={settings.sessionsBeforeLongBreak ?? 4}
                      onChange={(e) =>
                        save({
                          sessionsBeforeLongBreak: Math.max(2, Number(e.target.value) || 4),
                        })
                      }
                      className={cx(inputClass, 'w-full')}
                    />
                  </label>
                </div>

                <SettingRow
                  title="Preferred Timer Preset"
                  description="Default mode highlighted when opening the Focus Timer."
                >
                  <select
                    value={settings.preferredTimerMode ?? 'pomodoro'}
                    onChange={(e) => save({ preferredTimerMode: e.target.value as FocusMode })}
                    className={inputClass}
                  >
                    {FOCUS_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </SettingRow>

                <SettingRow
                  title="Auto-Start Breaks"
                  description="Automatically begin your break countdown when a focus session finishes."
                >
                  <Toggle
                    checked={settings.autoStartBreak}
                    onChange={(v) => save({ autoStartBreak: v })}
                    label="Auto-start breaks"
                  />
                </SettingRow>

                <SettingRow
                  title="Auto-Start Next Focus Session"
                  description="Automatically begin the next focus session after a break ends."
                >
                  <Toggle
                    checked={settings.autoStartNextSession}
                    onChange={(v) => save({ autoStartNextSession: v })}
                    label="Auto-start next focus session"
                  />
                </SettingRow>
              </Card>

              <Card className="p-6 space-y-4">
                <SectionHeading
                  icon={Shield}
                  title="Website Blocker & Shielding"
                  subtitle="Control how FocusFlow protects active focus sessions from distracting domains."
                />

                <SettingRow
                  title="Master Blocking Protection"
                  description="Allow active focus sessions and schedules to enforce blocked domain rules."
                >
                  <Toggle
                    checked={settings.masterBlockingEnabled ?? true}
                    onChange={(v) => save({ masterBlockingEnabled: v })}
                    label="Master blocking protection"
                  />
                </SettingRow>

                <SettingRow
                  title="Default Friction Sensitivity"
                  description="Choose gentle nudge, moderate block, or strict lock behavior."
                >
                  <select
                    value={settings.defaultSensitivity ?? 'moderate'}
                    onChange={(e) =>
                      save({ defaultSensitivity: e.target.value as Sensitivity })
                    }
                    className={inputClass}
                  >
                    <option value="gentle">Gentle (Mindful pause)</option>
                    <option value="moderate">Moderate (Instant shield)</option>
                    <option value="strict">Strict (No bypass)</option>
                  </select>
                </SettingRow>

                <SettingRow
                  title="Temporary Whitelist Allowance"
                  description="Duration of a temporary unlock when permitted by non-strict rules."
                >
                  <div className="flex gap-1.5">
                    {([5, 10] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => save({ whitelistMinutes: mins })}
                        className={cx(
                          'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                          (settings.whitelistMinutes ?? 5) === mins
                            ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  title="Strict Mode Unlock Cooldown (sec)"
                  description="Wait period before strict override confirmation can be completed."
                >
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={settings.strictCooldownSec ?? 15}
                    onChange={(e) =>
                      save({ strictCooldownSec: Math.max(5, Number(e.target.value) || 15) })
                    }
                    className={cx(inputClass, 'w-24')}
                  />
                </SettingRow>
              </Card>
            </div>
          )}

          {/* 4. TASKS & PRODUCTIVITY */}
          {effectiveTab === 'tasks' && (
            <Card className="p-6 space-y-4">
              <SectionHeading
                icon={ListTodo}
                title="Tasks & Productivity"
                subtitle="Configure task creation defaults, daily focus target, and XP motivation."
              />

              <SettingRow
                title="Daily Focus Goal (minutes)"
                description="Target deep-work minutes tracked across your Overview, Analytics, and Streaks."
              >
                <input
                  type="number"
                  min={15}
                  max={720}
                  step={15}
                  value={settings.dailyGoalMinutes}
                  onChange={(e) =>
                    save({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 120) })
                  }
                  className={cx(inputClass, 'w-28')}
                />
              </SettingRow>

              <SettingRow
                title="Default Task Priority"
                description="Pre-selected priority level when creating new tasks."
              >
                <select
                  value={settings.defaultTaskPriority ?? 'medium'}
                  onChange={(e) =>
                    save({ defaultTaskPriority: e.target.value as TaskPriority })
                  }
                  className={inputClass}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </SettingRow>

              <SettingRow
                title="Default Task View"
                description="Initial layout when opening the Tasks workspace."
              >
                <select
                  value={settings.defaultTaskView ?? 'list'}
                  onChange={(e) =>
                    save({ defaultTaskView: e.target.value as 'list' | 'kanban' })
                  }
                  className={inputClass}
                >
                  <option value="list">List View</option>
                  <option value="kanban">Kanban Board</option>
                </select>
              </SettingRow>

              <SettingRow
                title="Default Task Sort Order"
                description="How tasks are ordered by default in List view."
              >
                <select
                  value={settings.defaultTaskSort ?? 'created'}
                  onChange={(e) =>
                    save({
                      defaultTaskSort: e.target.value as 'priority' | 'dueDate' | 'created',
                    })
                  }
                  className={inputClass}
                >
                  <option value="created">Newest First</option>
                  <option value="priority">Priority (High first)</option>
                  <option value="dueDate">Due Date</option>
                </select>
              </SettingRow>

              <SettingRow
                title="XP, Levels & Achievements"
                description="Award XP and unlock achievement milestones as you complete focus sessions and tasks."
              >
                <Toggle
                  checked={settings.gamificationEnabled ?? true}
                  onChange={(v) => save({ gamificationEnabled: v })}
                  label="Enable XP and achievements"
                />
              </SettingRow>
            </Card>
          )}

          {/* 5. SOUNDS & MUSIC */}
          {effectiveTab === 'audio' && (
            <Card className="p-6 space-y-4">
              <SectionHeading
                icon={Music2}
                title="Sounds & Music"
                subtitle="Synced directly with the FocusFlow Ambient Studio audio engine."
                badge={<Badge tone="gold">{favoriteTracks.length} Favorites</Badge>}
              />

              <SettingRow
                title="Completion Chimes & Sound Effects"
                description="Play a gentle acoustic chime when focus sessions or breaks finish."
              >
                <Toggle
                  checked={settings.soundEnabled}
                  onChange={(v) => save({ soundEnabled: v })}
                  label="Completion chimes and sound effects"
                />
              </SettingRow>

              <SettingRow
                title="Master Audio Volume"
                description="Controls the master output gain of the Ambient Studio soundscape."
              >
                <div className="flex items-center gap-3 w-52">
                  <Volume2 size={15} className="text-[var(--gold)] shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-full accent-[var(--gold)] cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[var(--foreground-secondary)] w-9 text-right">
                    {Math.round(audioVolume * 100)}%
                  </span>
                </div>
              </SettingRow>

              <SettingRow
                title="Continuous Loop Playback"
                description="Seamlessly loop ambient soundscapes and instrumental tracks."
              >
                <Toggle
                  checked={audioLooping}
                  onChange={handleToggleLoop}
                  label="Continuous loop playback"
                />
              </SettingRow>

              <SettingRow
                title="Default Focus Sound Preset"
                description="Quick ambient preset linked to your focus timer sessions."
              >
                <select
                  value={settings.defaultSoundPreset ?? 'none'}
                  onChange={(e) =>
                    save({
                      defaultSoundPreset: e.target.value as
                        | 'none'
                        | 'rain'
                        | 'brown_noise'
                        | 'lofi_chime',
                    })
                  }
                  className={inputClass}
                >
                  <option value="none">None (Silent)</option>
                  <option value="rain">Gentle Rain</option>
                  <option value="brown_noise">Brown Noise</option>
                  <option value="lofi_chime">Lo-fi Chime</option>
                </select>
              </SettingRow>

              <SettingRow
                title="Auto-Start Audio with Focus Session"
                description="Automatically resume your active mix when starting the Focus Timer."
              >
                <Toggle
                  checked={audioTimerPrefs.autoStartWithFocus}
                  onChange={(v) => handleAudioTimerPref({ autoStartWithFocus: v })}
                  label="Auto-start audio with focus session"
                />
              </SettingRow>

              <SettingRow
                title="Keep Playing During Breaks"
                description="Continue ambient playback during short and long breaks."
              >
                <Toggle
                  checked={audioTimerPrefs.playDuringBreaks}
                  onChange={(v) => handleAudioTimerPref({ playDuringBreaks: v })}
                  label="Keep playing during breaks"
                />
              </SettingRow>

              <SettingRow
                title="Fade Out on Session End"
                description="Gracefully stop ambient audio when a focus session ends."
              >
                <Toggle
                  checked={audioTimerPrefs.stopWhenSessionEnds}
                  onChange={(v) => handleAudioTimerPref({ stopWhenSessionEnds: v })}
                  label="Fade out on session end"
                />
              </SettingRow>

              <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--foreground-secondary)]">
                <span>
                  {MIX_PRESETS.length} curated studio mixes &amp; {SOUND_TRACKS.length} procedural tracks available in Ambient Sounds.
                </span>
              </div>

              {favoriteTracks.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground-muted)]">
                    Pinned Favorite Tracks
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {favoriteTracks.map((id) => {
                      const track = SOUND_TRACKS.find((t) => t.id === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1 text-xs text-[var(--gold)]"
                        >
                          <span>{track?.label ?? id}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFavorite(id)}
                            aria-label={`Remove ${track?.label ?? id} from favorites`}
                            className="hover:opacity-75"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* 6. NOTIFICATIONS */}
          {effectiveTab === 'notifications' && (
            <Card className="p-6 space-y-4">
              <SectionHeading
                icon={Bell}
                title="Notifications & Quiet Hours"
                subtitle="Manage browser desktop alerts, milestone reminders, and do-not-disturb windows."
                badge={
                  <Badge
                    tone={
                      browserPerm === 'granted'
                        ? 'emerald'
                        : browserPerm === 'denied'
                          ? 'rose'
                          : 'amber'
                    }
                  >
                    Browser: {browserPerm}
                  </Badge>
                }
              />

              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[var(--foreground)]">
                    Browser Desktop Notification Permission
                  </div>
                  <p className="text-xs text-[var(--foreground-secondary)]">
                    {browserPerm === 'granted'
                      ? 'Permission granted. FocusFlow can deliver desktop alerts when tabs are in the background.'
                      : browserPerm === 'denied'
                        ? 'Permission is currently blocked in your browser site settings.'
                        : browserPerm === 'unsupported'
                          ? 'Desktop Notification API is unavailable in this environment.'
                          : 'Grant permission so FocusFlow can alert you when sessions or breaks complete.'}
                  </p>
                </div>
                {browserPerm !== 'granted' && browserPerm !== 'unsupported' && (
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={handleRequestBrowserPermission}
                    className="shrink-0"
                  >
                    Request Permission
                  </Button>
                )}
              </div>

              <SettingRow
                title="Master Notifications"
                description="Enable or silence all FocusFlow session and milestone notifications."
              >
                <Toggle
                  checked={notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ enabled: v })}
                  label="Master notifications"
                />
              </SettingRow>

              <SettingRow
                title="Session Start Alerts"
                description="Notify when a scheduled or auto-started focus session begins."
              >
                <Toggle
                  checked={notifPrefs.sessionStart}
                  disabled={!notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ sessionStart: v })}
                  label="Session start alerts"
                />
              </SettingRow>

              <SettingRow
                title="Session Complete Alerts"
                description="Notify when a focus sprint finishes."
              >
                <Toggle
                  checked={notifPrefs.sessionComplete}
                  disabled={!notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ sessionComplete: v })}
                  label="Session complete alerts"
                />
              </SettingRow>

              <SettingRow
                title="Break Start & Complete Alerts"
                description="Notify when breaks begin and when it is time to return to work."
              >
                <Toggle
                  checked={notifPrefs.breakStart || notifPrefs.breakComplete}
                  disabled={!notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ breakStart: v, breakComplete: v })}
                  label="Break alerts"
                />
              </SettingRow>

              <SettingRow
                title="Daily Goal & Streak Milestones"
                description="Celebrate hitting your daily minute target or extending your streak."
              >
                <Toggle
                  checked={notifPrefs.dailyGoalReached || notifPrefs.streakMilestone}
                  disabled={!notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ dailyGoalReached: v, streakMilestone: v })}
                  label="Goal and streak milestones"
                />
              </SettingRow>

              <SettingRow
                title="Enable Quiet Hours"
                description="Suppress non-critical notifications during your rest hours."
              >
                <Toggle
                  checked={notifPrefs.quietHoursEnabled}
                  disabled={!notifPrefs.enabled}
                  onChange={(v) => updateNotifications({ quietHoursEnabled: v })}
                  label="Enable quiet hours"
                />
              </SettingRow>

              {notifPrefs.quietHoursEnabled && (
                <SettingRow
                  title="Quiet Hours Window"
                  description="Start and end hour for silent notifications."
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={notifPrefs.quietHoursStart}
                      onChange={(e) =>
                        updateNotifications({ quietHoursStart: Number(e.target.value) })
                      }
                      className={inputClass}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {formatHourOption(h)}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-[var(--foreground-muted)]">to</span>
                    <select
                      value={notifPrefs.quietHoursEnd}
                      onChange={(e) =>
                        updateNotifications({ quietHoursEnd: Number(e.target.value) })
                      }
                      className={inputClass}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {formatHourOption(h)}
                        </option>
                      ))}
                    </select>
                  </div>
                </SettingRow>
              )}
            </Card>
          )}

          {/* 7. DASHBOARD CUSTOMIZATION */}
          {effectiveTab === 'dashboard' && (
            <Card className="p-6 space-y-5">
              <SectionHeading
                icon={LayoutGrid}
                title="Dashboard Customization"
                subtitle="Choose an overview preset or toggle individual widgets on your Dashboard."
                badge={<Badge tone="gold">Preset: {dashLayout.preset}</Badge>}
              />

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground-muted)]">
                  Layout Presets
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(LAYOUT_PRESETS) as Exclude<LayoutPresetId, 'custom'>[]).map(
                    (presetId) => {
                      const preset = LAYOUT_PRESETS[presetId];
                      const active = dashLayout.preset === presetId;
                      return (
                        <button
                          key={presetId}
                          type="button"
                          onClick={() => handleApplyDashPreset(presetId)}
                          className={cx(
                            'rounded-xl border p-3.5 text-left transition-all',
                            active
                              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)]'
                              : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--border-hover)]',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cx(
                                'text-sm font-semibold',
                                active ? 'text-[var(--gold)]' : 'text-[var(--foreground)]',
                              )}
                            >
                              {preset.label}
                            </span>
                            {active && <Check size={14} className="text-[var(--gold)]" />}
                          </div>
                          <p className="text-xs text-[var(--foreground-secondary)] mt-1">
                            {preset.description}
                          </p>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-[var(--border)]">
                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground-muted)]">
                    Overview Widgets
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleApplyDashPreset('default')}
                  >
                    <RotateCcw size={13} /> Restore Default
                  </Button>
                </div>
                {WIDGET_REGISTRY.map((widget) => {
                  const visible = Boolean(dashLayout.visible[widget.id]);
                  return (
                    <SettingRow
                      key={widget.id}
                      title={widget.label}
                      description={widget.description}
                    >
                      <Toggle
                        checked={visible}
                        onChange={() => handleToggleWidget(widget.id)}
                        label={`Toggle ${widget.label}`}
                      />
                    </SettingRow>
                  );
                })}
              </div>
            </Card>
          )}

          {/* 8. PRIVACY & DATA */}
          {effectiveTab === 'data' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <SectionHeading
                  icon={Lock}
                  title="Privacy & Storage Health"
                  subtitle="Your tasks, sessions, and blocklists stay local-first unless you enable Cloud Sync."
                />

                <SettingRow
                  title="Record Distraction Domain Analytics"
                  description="Optionally log blocked site attempt counts locally for your Productivity Analytics."
                >
                  <Toggle
                    checked={settings.recordDistractionsOptIn ?? false}
                    onChange={(v) => save({ recordDistractionsOptIn: v })}
                    label="Record distraction domain analytics"
                  />
                </SettingRow>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--foreground-muted)]">
                      <Activity size={12} /> Quota Status
                    </div>
                    <div className="text-base font-bold text-[var(--foreground)] mt-1">
                      {storageHealth.quotaExceeded ? 'Quota Exceeded' : 'Healthy'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--foreground-muted)]">
                      <Compass size={12} /> Corrupted Keys
                    </div>
                    <div className="text-base font-bold text-[var(--foreground)] mt-1">
                      {storageHealth.corruptedKeys.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--foreground-muted)]">
                      <Clock size={12} /> Recorded Sessions
                    </div>
                    <div className="text-base font-bold text-[var(--foreground)] mt-1">
                      {history.length}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <SectionHeading
                  icon={Database}
                  title="Backup & Restore"
                  subtitle="Export a full JSON snapshot or restore a previously saved backup file."
                />

                <div className="flex flex-wrap gap-3">
                  <Button variant="gold" size="sm" onClick={handleExportBackup}>
                    <Download size={14} /> Download Full JSON Backup
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} /> Restore From Backup
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
              </Card>

              <DataExport history={history} settings={settings} />

              {/* Danger Zone */}
              <Card className="p-6 space-y-4 border-rose-500/25">
                <SectionHeading
                  icon={Trash2}
                  title="Danger Zone"
                  subtitle="Irreversible local reset actions. Confirm before proceeding."
                />

                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setConfirmResetOpen(true)}
                  >
                    <RotateCcw size={14} /> Reset All Settings
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmClearOpen(true)}
                  >
                    <Trash2 size={14} /> Clear Session History
                  </Button>
                </div>
              </Card>

              {/* About & Launch Readiness */}
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--gold)]">
                      <Info size={17} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--foreground)]">
                        About FocusFlow
                      </h3>
                      <p className="text-xs text-[var(--foreground-secondary)]">
                        FocusFlow Workspace &amp; Extension Suite · v2.0
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setReadinessOpen(true)}
                  >
                    <ClipboardCheck size={14} /> Launch Readiness Checklist
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {/* 9. ACCOUNT & SECURITY */}
          {effectiveTab === 'account' && <AccountManager />}
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          repo.resetSettings();
          setConfirmResetOpen(false);
          notify('All settings restored to defaults.', 'info');
        }}
        title="Reset all settings to defaults?"
        description="This restores theme, timer durations, task defaults, notification preferences, and blocker sensitivity to their factory values. Your tasks and session history will not be deleted."
        confirmLabel="Reset Settings"
        tone="danger"
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          repo.clearHistory();
          setConfirmClearOpen(false);
          notify('Session history cleared.', 'info');
        }}
        title="Clear all focus session history?"
        description="This permanently deletes all recorded focus sessions from local storage. Consider downloading a JSON backup first."
        confirmLabel="Clear History"
        tone="danger"
      />

      <LaunchReadinessModal open={readinessOpen} onClose={() => setReadinessOpen(false)} />
    </div>
  );
}
