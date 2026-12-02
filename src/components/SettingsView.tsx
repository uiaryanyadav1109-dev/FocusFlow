import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckSquare,
  ClipboardCheck,
  Database,
  Download,
  Info,
  Lock,
  Palette,
  RotateCcw,
  Search,
  ShieldAlert,
  Timer,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import type { SessionRecord, Settings, TaskPriority } from '../types';
import { repo } from '../services/repository';
import { getStorageHealth } from '../services/storage';
import { AccountManager } from './AccountManager';
import { DataExport } from './DataExport';
import { LaunchReadinessModal } from './LaunchReadinessModal';
import { Button, Card, Toggle, cx } from './ui';

type SettingsTabId =
  | 'account'
  | 'appearance'
  | 'focus'
  | 'tasks'
  | 'notifications'
  | 'audio'
  | 'blocking'
  | 'privacy'
  | 'data'
  | 'about';

interface TabMeta {
  id: SettingsTabId;
  label: string;
  icon: typeof User;
  keywords: string;
}

const TABS: TabMeta[] = [
  { id: 'account', label: 'Account', icon: User, keywords: 'profile sign in auth sync email' },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: Palette,
    keywords: 'theme dark light system accent color density cursor motion contrast font',
  },
  {
    id: 'focus',
    label: 'Focus',
    icon: Timer,
    keywords: 'timer duration break pomodoro daily goal auto start',
  },
  {
    id: 'tasks',
    label: 'Tasks & Planning',
    icon: CheckSquare,
    keywords: 'priority sort view list kanban planner',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    keywords: 'alerts desktop quiet hours streak milestone',
  },
  {
    id: 'audio',
    label: 'Audio',
    icon: Volume2,
    keywords: 'sound chime ambient preset volume rain brown noise',
  },
  {
    id: 'blocking',
    label: 'Website Blocking',
    icon: ShieldAlert,
    keywords: 'distraction blocker sensitivity whitelist cooldown strict',
  },
  {
    id: 'privacy',
    label: 'Privacy & Security',
    icon: Lock,
    keywords: 'privacy local storage distraction opt in security',
  },
  {
    id: 'data',
    label: 'Data Management',
    icon: Database,
    keywords: 'cloud sync export backup import restore reset clear history',
  },
  {
    id: 'about',
    label: 'About',
    icon: Info,
    keywords: 'version release notes help shortcuts launch readiness checklist',
  },
];

export function SettingsView({
  settings,
  history = [],
}: {
  settings: Settings;
  history?: SessionRecord[];
}) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('appearance');
  const [searchQuery, setSearchQuery] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [importStatus, setImportStatus] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const resolvedTheme =
      settings.theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : settings.theme;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = settings.layoutDensity ?? 'comfortable';
    root.dataset.accent = settings.accentColor ?? 'emerald';
    root.classList.toggle('high-contrast', !!settings.accessibility?.highContrast);
    root.classList.toggle('reduce-motion', !!settings.accessibility?.reducedMotion);
  }, [
    settings.theme,
    settings.layoutDensity,
    settings.accentColor,
    settings.accessibility?.highContrast,
    settings.accessibility?.reducedMotion,
  ]);

  const showSaved = (msg = 'Settings saved') => {
    setSaveMsg(msg);
    setTimeout(() => setSaveMsg(''), 1800);
  };

  const save = (updated: Partial<Settings>) => {
    const next = { ...settings, ...updated };
    void repo.saveSettings(next);
    showSaved();
  };

  const updateNotifications = (key: keyof Settings['notificationPreferences'], val: boolean | number) => {
    save({
      notificationPreferences: {
        ...settings.notificationPreferences,
        [key]: val,
      },
    });
  };

  const updateAccessibility = (
    key: keyof Settings['accessibility'],
    val: boolean | 'normal' | 'large' | 'xlarge',
  ) => {
    save({
      accessibility: {
        ...settings.accessibility,
        [key]: val,
      },
    });
  };

  const toggleCustomCursor = (enabled: boolean) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('focusflow_custom_cursor', enabled ? 'true' : 'false');
      window.dispatchEvent(new Event('focusflow:cursor-preference'));
    }
    save({ customCursorEnabled: enabled });
  };

  const handleExportBackup = async () => {
    const backup = await repo.createBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-v${backup.version}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showSaved('Backup file exported');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImportStatus({ msg: 'File exceeds 5MB limit.', isError: true });
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await repo.restoreBackup(json);
      if (res.success) {
        setImportStatus({
          msg: `Successfully restored backup with ${res.restoredCount ?? 0} session records!`,
        });
      } else {
        setImportStatus({ msg: res.error || 'Failed to restore.', isError: true });
      }
    } catch {
      setImportStatus({ msg: 'Invalid JSON file.', isError: true });
    }
  };

  const filteredTabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TABS;
    return TABS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.keywords.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const effectiveTab = filteredTabs.some((t) => t.id === activeTab)
    ? activeTab
    : filteredTabs[0]?.id ?? activeTab;

  const storageHealth = getStorageHealth();

  return (
    <div className="space-y-6 pb-20 max-w-4xl mx-auto">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-ink-100">Settings Center</h2>
          <p className="text-xs text-ink-400">
            Configure FocusFlow appearance, focus timers, tasks, blocking rules, privacy, and backups.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saveMsg && (
            <div className="flex items-center gap-1.5 rounded-full bg-focus/15 px-3 py-1 text-xs font-medium text-focus">
              <Check size={14} /> {saveMsg}
            </div>
          )}
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings..."
              aria-label="Search settings categories"
              className="w-48 sm:w-56 rounded-xl border border-ink-800 bg-ink-900 pl-8 pr-3 py-1.5 text-xs text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>
      </div>

      {/* 10 Category Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-ink-800 pb-3" role="tablist">
        {filteredTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={effectiveTab === id}
            onClick={() => setActiveTab(id)}
            className={cx(
              'flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors',
              effectiveTab === id
                ? 'bg-focus text-ink-950 shadow-sm'
                : 'text-ink-400 hover:bg-ink-800/60 hover:text-ink-200',
            )}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
        {filteredTabs.length === 0 && (
          <p className="text-xs text-ink-400 py-2">
            No settings category matches &ldquo;{searchQuery}&rdquo;.
          </p>
        )}
      </div>

      {/* 1. ACCOUNT */}
      {effectiveTab === 'account' && <AccountManager />}

      {/* 2. APPEARANCE */}
      {effectiveTab === 'appearance' && (
        <>
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Appearance & Accessibility</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Interface Theme</div>
                <div className="text-[11px] text-ink-400">
                  Switch immediately between Dark, Crisp Light, or System theme.
                </div>
              </div>
              <select
                value={settings.theme}
                onChange={(e) => save({ theme: e.target.value as Settings['theme'] })}
                aria-label="Interface Theme"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="dark">Professional Dark (Default)</option>
                <option value="light">Crisp Light</option>
                <option value="system">Follow System</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Accent Color</div>
                <div className="text-[11px] text-ink-400">Primary highlight tone across FocusFlow.</div>
              </div>
              <select
                value={settings.accentColor ?? 'emerald'}
                onChange={(e) =>
                  save({ accentColor: e.target.value as Settings['accentColor'] })
                }
                aria-label="Accent Color"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="emerald">Emerald (Default)</option>
                <option value="indigo">Indigo</option>
                <option value="amber">Amber</option>
                <option value="rose">Rose</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Layout Density</div>
                <div className="text-[11px] text-ink-400">Adjust spacing in task lists and cards.</div>
              </div>
              <select
                value={settings.layoutDensity ?? 'comfortable'}
                onChange={(e) =>
                  save({ layoutDensity: e.target.value as Settings['layoutDensity'] })
                }
                aria-label="Layout Density"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Subtle Custom Pointer</div>
                <div className="text-[11px] text-ink-400">
                  Minimalist pointer ring on interactive desktop controls (auto-hides on text/touch).
                </div>
              </div>
              <Toggle
                checked={settings.customCursorEnabled !== false}
                onChange={toggleCustomCursor}
                label="Custom pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Reduced Motion</div>
                <div className="text-[11px] text-ink-400">
                  Disable subtle transitions and pulse animations.
                </div>
              </div>
              <Toggle
                checked={!!settings.accessibility?.reducedMotion}
                onChange={(v) => updateAccessibility('reducedMotion', v)}
                label="Reduced motion"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">High Contrast Mode</div>
                <div className="text-[11px] text-ink-400">Enhance borders and text clarity.</div>
              </div>
              <Toggle
                checked={!!settings.accessibility?.highContrast}
                onChange={(v) => updateAccessibility('highContrast', v)}
                label="High contrast"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Text Scale</div>
                <div className="text-[11px] text-ink-400">Adjust reading size across the workspace.</div>
              </div>
              <select
                value={settings.accessibility?.fontScale ?? 'normal'}
                onChange={(e) =>
                  updateAccessibility(
                    'fontScale',
                    e.target.value as 'normal' | 'large' | 'xlarge',
                  )
                }
                aria-label="Text Scale"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="normal">Standard</option>
                <option value="large">Large</option>
                <option value="xlarge">Extra Large</option>
              </select>
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-5 mt-5">
          <h3 className="text-sm font-semibold text-ink-100">Smart Greeting &amp; Personalization</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Preferred Display Name</div>
                <div className="text-[11px] text-ink-400">
                  Used in your dashboard greeting (never falls back to email).
                </div>
              </div>
              <input
                type="text"
                value={settings.greetingPreferences?.preferredDisplayName ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  save({
                    greetingPreferences: {
                      personalizedEnabled: settings.greetingPreferences?.personalizedEnabled ?? true,
                      activityMessagesEnabled:
                        settings.greetingPreferences?.activityMessagesEnabled ?? true,
                      animationsEnabled: settings.greetingPreferences?.animationsEnabled ?? true,
                      tone: settings.greetingPreferences?.tone ?? 'motivational',
                      preferredDisplayName: val,
                    },
                  });
                }}
                placeholder="Your preferred name"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none w-full sm:w-52"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Personalized Greetings</div>
                <div className="text-[11px] text-ink-400">Include your name in the daily welcome.</div>
              </div>
              <Toggle
                checked={settings.greetingPreferences?.personalizedEnabled ?? true}
                onChange={(v) =>
                  save({
                    greetingPreferences: {
                      personalizedEnabled: v,
                      activityMessagesEnabled:
                        settings.greetingPreferences?.activityMessagesEnabled ?? true,
                      animationsEnabled: settings.greetingPreferences?.animationsEnabled ?? true,
                      tone: settings.greetingPreferences?.tone ?? 'motivational',
                      preferredDisplayName: settings.greetingPreferences?.preferredDisplayName ?? '',
                    },
                  })
                }
                label="Personalized greetings"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Activity-Based Messages</div>
                <div className="text-[11px] text-ink-400">
                  Show context-aware messages from your real sessions, tasks, and streaks.
                </div>
              </div>
              <Toggle
                checked={settings.greetingPreferences?.activityMessagesEnabled ?? true}
                onChange={(v) =>
                  save({
                    greetingPreferences: {
                      personalizedEnabled: settings.greetingPreferences?.personalizedEnabled ?? true,
                      activityMessagesEnabled: v,
                      animationsEnabled: settings.greetingPreferences?.animationsEnabled ?? true,
                      tone: settings.greetingPreferences?.tone ?? 'motivational',
                      preferredDisplayName: settings.greetingPreferences?.preferredDisplayName ?? '',
                    },
                  })
                }
                label="Activity-based greeting messages"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Greeting Animations</div>
                <div className="text-[11px] text-ink-400">Smooth text entrance on dashboard load.</div>
              </div>
              <Toggle
                checked={settings.greetingPreferences?.animationsEnabled ?? true}
                onChange={(v) =>
                  save({
                    greetingPreferences: {
                      personalizedEnabled: settings.greetingPreferences?.personalizedEnabled ?? true,
                      activityMessagesEnabled:
                        settings.greetingPreferences?.activityMessagesEnabled ?? true,
                      animationsEnabled: v,
                      tone: settings.greetingPreferences?.tone ?? 'motivational',
                      preferredDisplayName: settings.greetingPreferences?.preferredDisplayName ?? '',
                    },
                  })
                }
                label="Greeting animations"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Message Tone</div>
                <div className="text-[11px] text-ink-400">Choose concise or motivational prompts.</div>
              </div>
              <select
                value={settings.greetingPreferences?.tone ?? 'motivational'}
                onChange={(e) =>
                  save({
                    greetingPreferences: {
                      personalizedEnabled: settings.greetingPreferences?.personalizedEnabled ?? true,
                      activityMessagesEnabled:
                        settings.greetingPreferences?.activityMessagesEnabled ?? true,
                      animationsEnabled: settings.greetingPreferences?.animationsEnabled ?? true,
                      tone: e.target.value as 'concise' | 'motivational',
                      preferredDisplayName: settings.greetingPreferences?.preferredDisplayName ?? '',
                    },
                  })
                }
                aria-label="Greeting Message Tone"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="motivational">Motivational</option>
                <option value="concise">Concise</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Clock &amp; Date Format</div>
                <div className="text-[11px] text-ink-400">Customize live dashboard header clock &amp; date.</div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={settings.timeFormat ?? '12h'}
                  onChange={(e) => save({ timeFormat: e.target.value as '12h' | '24h' })}
                  aria-label="Time Format"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
                >
                  <option value="12h">12h</option>
                  <option value="24h">24h</option>
                </select>
                <select
                  value={settings.dateFormat ?? 'long'}
                  onChange={(e) =>
                    save({ dateFormat: e.target.value as 'long' | 'short' | 'iso' })
                  }
                  aria-label="Date Format"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
                >
                  <option value="long">Long</option>
                  <option value="short">Short</option>
                  <option value="iso">ISO</option>
                </select>
              </div>
            </div>
          </div>
        </Card>
        </>
      )}

      {/* 3. FOCUS */}
      {effectiveTab === 'focus' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Focus Session Lifecycle</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Focus Duration</div>
                <div className="text-[11px] text-ink-400">Duration pre-selected on session setup.</div>
              </div>
              <select
                value={settings.defaultFocusDuration || 25}
                onChange={(e) => save({ defaultFocusDuration: Number(e.target.value) })}
                aria-label="Default Focus Duration"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={15}>15 Minutes (Sprint)</option>
                <option value={25}>25 Minutes (Pomodoro)</option>
                <option value={50}>50 Minutes (Deep Work)</option>
                <option value={90}>90 Minutes (Ultradian Flow)</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Break Duration</div>
                <div className="text-[11px] text-ink-400">Intermission break length.</div>
              </div>
              <select
                value={settings.defaultBreakDuration || 5}
                onChange={(e) => save({ defaultBreakDuration: Number(e.target.value) })}
                aria-label="Default Break Duration"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
                <option value={15}>15 Minutes</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Daily Focus Goal Target (min)</div>
                <div className="text-[11px] text-ink-400">
                  Track progress against your daily target in minutes.
                </div>
              </div>
              <input
                type="number"
                min="15"
                max="600"
                step="15"
                aria-label="Daily Focus Goal Target"
                value={settings.dailyGoalMinutes}
                onChange={(e) =>
                  save({
                    dailyGoalMinutes: Math.max(15, Math.min(600, Number(e.target.value) || 120)),
                  })
                }
                className="w-24 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-100 focus:outline-none text-right"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Auto-Start Break on Completion</div>
                <div className="text-[11px] text-ink-400">
                  Automatically start intermission timer when focus ends.
                </div>
              </div>
              <Toggle
                checked={!!settings.autoStartBreak}
                onChange={(v) => save({ autoStartBreak: v })}
                label="Auto start break"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">
                  Auto-Start Next Session on Break End
                </div>
                <div className="text-[11px] text-ink-400">
                  Resume focus immediately when break concludes.
                </div>
              </div>
              <Toggle
                checked={!!settings.autoStartNextSession}
                onChange={(v) => save({ autoStartNextSession: v })}
                label="Auto start next session"
              />
            </div>
          </div>
        </Card>
      )}

      {/* 4. TASKS & PLANNING */}
      {effectiveTab === 'tasks' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Tasks & Planning Defaults</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Task Priority</div>
                <div className="text-[11px] text-ink-400">
                  Priority assigned when creating a new task.
                </div>
              </div>
              <select
                value={settings.defaultTaskPriority ?? 'medium'}
                onChange={(e) => save({ defaultTaskPriority: e.target.value as TaskPriority })}
                aria-label="Default Task Priority"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Sort Order</div>
                <div className="text-[11px] text-ink-400">How task lists are ordered by default.</div>
              </div>
              <select
                value={settings.defaultTaskSort ?? 'priority'}
                onChange={(e) =>
                  save({ defaultTaskSort: e.target.value as Settings['defaultTaskSort'] })
                }
                aria-label="Default Sort Order"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="priority">Priority First</option>
                <option value="dueDate">Due Date</option>
                <option value="created">Recently Created</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Task View</div>
                <div className="text-[11px] text-ink-400">Preferred layout in the Tasks workspace.</div>
              </div>
              <select
                value={settings.defaultTaskView ?? 'list'}
                onChange={(e) =>
                  save({ defaultTaskView: e.target.value as Settings['defaultTaskView'] })
                }
                aria-label="Default Task View"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="list">List View</option>
                <option value="kanban">Kanban Board</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* 5. NOTIFICATIONS */}
      {effectiveTab === 'notifications' && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-ink-100">Notifications & Quiet Hours</h3>
              <p className="text-xs text-ink-400">
                Configure which events generate desktop notifications.
              </p>
            </div>
            <Toggle
              checked={settings.notifications}
              onChange={(v) => save({ notifications: v })}
              label="Master notifications toggle"
            />
          </div>

          <div className="divide-y divide-ink-800 space-y-3 pt-2">
            {[
              ['sessionStart', 'Focus session started'],
              ['sessionComplete', 'Focus session completed'],
              ['breakStart', 'Intermission break started'],
              ['breakComplete', 'Intermission break completed'],
              ['dailyGoalReached', 'Daily focus target reached'],
              ['streakMilestone', 'Streak milestone reached'],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between pt-3">
                <span className="text-xs text-ink-200">{label}</span>
                <input
                  type="checkbox"
                  disabled={!settings.notifications}
                  checked={
                    settings.notificationPreferences[
                      key as keyof Settings['notificationPreferences']
                    ] !== false
                  }
                  onChange={(e) =>
                    updateNotifications(
                      key as keyof Settings['notificationPreferences'],
                      e.target.checked,
                    )
                  }
                  aria-label={label}
                  className="rounded border-ink-700 text-focus focus:ring-0 disabled:opacity-40"
                />
              </div>
            ))}

            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-ink-100">Quiet Hours</div>
                  <div className="text-[11px] text-ink-400">
                    Mute all notifications during nighttime hours.
                  </div>
                </div>
                <Toggle
                  checked={!!settings.notificationPreferences.quietHoursEnabled}
                  onChange={(v) => updateNotifications('quietHoursEnabled', v)}
                  label="Quiet hours toggle"
                />
              </div>

              {settings.notificationPreferences.quietHoursEnabled && (
                <div className="flex items-center gap-3 pt-2 text-xs">
                  <span>From</span>
                  <select
                    value={settings.notificationPreferences.quietHoursStart}
                    onChange={(e) =>
                      updateNotifications('quietHoursStart', Number(e.target.value))
                    }
                    className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-xs"
                  >
                    {[20, 21, 22, 23, 0].map((h) => (
                      <option key={h} value={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                  <span>to</span>
                  <select
                    value={settings.notificationPreferences.quietHoursEnd}
                    onChange={(e) => updateNotifications('quietHoursEnd', Number(e.target.value))}
                    className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-xs"
                  >
                    {[5, 6, 7, 8, 9].map((h) => (
                      <option key={h} value={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* 6. AUDIO */}
      {effectiveTab === 'audio' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Audio & Ambient Soundscape</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Completion Chimes</div>
                <div className="text-[11px] text-ink-400">
                  Play pleasant audio chime when timers conclude.
                </div>
              </div>
              <Toggle
                checked={settings.soundEnabled !== false}
                onChange={(v) => save({ soundEnabled: v })}
                label="Toggle sound"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Soundscape Preset</div>
                <div className="text-[11px] text-ink-400">
                  Preferred ambient audio for focus sessions.
                </div>
              </div>
              <select
                value={settings.defaultSoundPreset ?? 'none'}
                onChange={(e) =>
                  save({ defaultSoundPreset: e.target.value as Settings['defaultSoundPreset'] })
                }
                aria-label="Default Soundscape Preset"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="none">Silent</option>
                <option value="rain">Soft Rain</option>
                <option value="brown_noise">Warm Brown Noise</option>
                <option value="lofi_chime">Minimal Chime</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Volume</div>
                <div className="text-[11px] text-ink-400">
                  {settings.defaultVolume ?? 60}% playback level.
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.defaultVolume ?? 60}
                onChange={(e) => save({ defaultVolume: Number(e.target.value) })}
                aria-label="Default Volume"
                className="w-36 accent-[var(--primary)]"
              />
            </div>
          </div>
        </Card>
      )}

      {/* 7. WEBSITE BLOCKING */}
      {effectiveTab === 'blocking' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Website Blocking & Shielding</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Master Website Blocking</div>
                <div className="text-[11px] text-ink-400">
                  Enable distraction rules during active focus sessions.
                </div>
              </div>
              <Toggle
                checked={settings.masterBlockingEnabled !== false}
                onChange={(v) => save({ masterBlockingEnabled: v })}
                label="Master website blocking"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">
                  Default Intervention Sensitivity
                </div>
                <div className="text-[11px] text-ink-400">
                  Controls how firmly distraction check-ins prompt you.
                </div>
              </div>
              <select
                value={settings.defaultSensitivity}
                onChange={(e) => save({ defaultSensitivity: e.target.value as Settings['defaultSensitivity'] })}
                aria-label="Default Intervention Sensitivity"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="gentle">Gentle Nudge (Corner notification)</option>
                <option value="moderate">Moderate (Centered intervention)</option>
                <option value="strict">Strict (Lockout breath timer)</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">
                  Temporary Whitelist Exception Window
                </div>
                <div className="text-[11px] text-ink-400">
                  How long &ldquo;Yes, this is relevant&rdquo; unblocks a domain.
                </div>
              </div>
              <select
                value={settings.whitelistMinutes}
                onChange={(e) => save({ whitelistMinutes: Number(e.target.value) as 5 | 10 })}
                aria-label="Temporary Whitelist Exception Window"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Strict Lockout Breath Cooldown</div>
                <div className="text-[11px] text-ink-400">
                  Seconds before unlock options enable in strict mode.
                </div>
              </div>
              <input
                type="number"
                min="5"
                max="60"
                step="5"
                aria-label="Strict Lockout Breath Cooldown"
                value={settings.strictCooldownSec}
                onChange={(e) =>
                  save({
                    strictCooldownSec: Math.max(5, Math.min(60, Number(e.target.value) || 20)),
                  })
                }
                className="w-20 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-100 focus:outline-none text-right"
              />
            </div>
          </div>
        </Card>
      )}

      {/* 8. PRIVACY & SECURITY */}
      {effectiveTab === 'privacy' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Privacy & Security Controls</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">
                  Record Recovery & Distraction Events
                </div>
                <div className="text-[11px] text-ink-400">
                  Save voluntary distraction logs locally for personal analytics. Never collects
                  silent browsing history.
                </div>
              </div>
              <Toggle
                checked={settings.recordDistractionsOptIn !== false}
                onChange={(v) => save({ recordDistractionsOptIn: v })}
                label="Record distraction events"
              />
            </div>

            <div className="pt-4 space-y-1.5 text-xs text-ink-300">
              <div className="font-medium text-ink-100">Local-First Data Guarantee</div>
              <p className="text-[11px] text-ink-400 leading-relaxed">
                Your tasks, habits, focus journal reflections, and distraction notes are stored in
                your browser&apos;s IndexedDB / local storage and only sync if you explicitly sign
                in and enable Cloud Sync.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* 9. DATA MANAGEMENT */}
      {effectiveTab === 'data' && (
        <Card className="p-6 space-y-6">
          {(storageHealth.quotaExceeded || storageHealth.corruptedKeys.length > 0) && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              <strong>Storage Health Warning:</strong> {storageHealth.lastError}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-ink-100">Backup, Export & Recovery</h3>
            <p className="text-xs text-ink-400">
              Export versioned JSON snapshots or restore verified session backups.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-3">
              <div className="font-semibold text-xs text-ink-100">Export Backup</div>
              <p className="text-[11px] text-ink-400">
                Download a complete versioned JSON snapshot of your rules, history, and settings.
              </p>
              <Button variant="subtle" className="w-full text-xs" onClick={handleExportBackup}>
                <Download size={13} /> Export JSON Backup
              </Button>
            </div>

            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-3">
              <div className="font-semibold text-xs text-ink-100">Restore Backup</div>
              <p className="text-[11px] text-ink-400">
                Restore settings and merge verified historical sessions from a JSON backup.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />
              <Button
                variant="subtle"
                className="w-full text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} /> Select Backup File
              </Button>
            </div>
          </div>

          {importStatus && (
            <div
              className={cx(
                'rounded-lg p-3 text-xs',
                importStatus.isError ? 'bg-rose-500/15 text-rose-300' : 'bg-focus/15 text-focus',
              )}
            >
              {importStatus.msg}
            </div>
          )}

          <DataExport history={history} settings={settings} />

          <div className="pt-4 border-t border-ink-800 space-y-4">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider">
              <AlertTriangle size={14} /> Danger Zone
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-950 bg-rose-950/20 p-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Reset Settings to Defaults</div>
                <div className="text-[11px] text-ink-400">
                  Restores default timers, rules, and sensitivity without erasing history.
                </div>
              </div>
              {confirmAction === 'reset' ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="danger"
                    className="text-xs"
                    onClick={() => {
                      void repo.resetSettings();
                      setConfirmAction(null);
                      showSaved('Settings reset to defaults');
                    }}
                  >
                    Confirm Reset
                  </Button>
                  <Button variant="ghost" className="text-xs" onClick={() => setConfirmAction(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  className="text-xs text-rose-400 hover:text-rose-300 border border-rose-900/50"
                  onClick={() => setConfirmAction('reset')}
                >
                  <RotateCcw size={13} /> Reset Settings
                </Button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-950 bg-rose-950/20 p-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Clear Session History</div>
                <div className="text-[11px] text-ink-400">
                  Permanently delete all logged focus records and analytics data.
                </div>
              </div>
              {confirmAction === 'clear' ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="danger"
                    className="text-xs"
                    onClick={() => {
                      void repo.clearHistory();
                      setConfirmAction(null);
                      showSaved('Session history cleared');
                    }}
                  >
                    Confirm Clear
                  </Button>
                  <Button variant="ghost" className="text-xs" onClick={() => setConfirmAction(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  className="text-xs text-rose-400 hover:text-rose-300 border border-rose-900/50"
                  onClick={() => setConfirmAction('clear')}
                >
                  <Trash2 size={13} /> Clear History
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* 10. ABOUT */}
      {effectiveTab === 'about' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink-100">About FocusFlow</h3>
              <p className="text-xs text-ink-400">
                FocusFlow Workspace &amp; Extension Suite · v2.0
              </p>
            </div>
            <Button
              variant="primary"
              className="text-xs"
              onClick={() => setReadinessOpen(true)}
            >
              <ClipboardCheck size={14} /> Open Launch Readiness Checklist
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-1">
              <div className="font-semibold text-ink-100">Release Highlights</div>
              <p className="text-[11px] text-ink-400 leading-relaxed">
                Includes Smart Daily Planner, Focus Recovery Mode, Privacy-First Distraction
                Analytics, Habit Tracker, Focus Journal, Cloud Sync, and consolidated 10-category
                Settings.
              </p>
            </div>
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-1">
              <div className="font-semibold text-ink-100">Keyboard Shortcuts &amp; Terms</div>
              <p className="text-[11px] text-ink-400 leading-relaxed">
                Press <kbd className="px-1 py-0.5 rounded bg-ink-800 border border-ink-700">?</kbd>{' '}
                anywhere in the dashboard for keyboard shortcuts, or{' '}
                <kbd className="px-1 py-0.5 rounded bg-ink-800 border border-ink-700">Ctrl+K</kbd>{' '}
                for Quick Search. Data remains local-first under your control.
              </p>
            </div>
          </div>
        </Card>
      )}

      <LaunchReadinessModal open={readinessOpen} onClose={() => setReadinessOpen(false)} />
    </div>
  );
}
