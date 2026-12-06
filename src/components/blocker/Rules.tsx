import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Edit2,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  Unlock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { normalizeDomain, isValidDomain, PRESET_PACKS } from '../../utils/domains';
import { repo } from '../../services/repository';
import { send } from '../../services/client';
import {
  checkExtensionConnection,
  getSavedExtensionId,
  pullExtensionStateToWebsite,
  pushWebsiteStateToExtension,
  saveExtensionId,
  type ExtensionConnectionStatus,
} from '../../services/extensionBridge';
import {
  CATEGORIES,
  type BlockingAction,
  type Category,
  type Rule,
  type ScheduleWindow,
  type Settings,
} from '../../types';
import { Badge, Button, Card, Chip, ConfirmDialog, Modal, Select, Toggle, cx } from '../ui/primitives';

interface RulesProps {
  settings: Settings;
  sessionActive?: boolean;
}

const WEEKDAYS = [
  { id: 0, label: 'Sun' },
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
];

const DEFAULT_SCHEDULE: ScheduleWindow = {
  enabled: false,
  startHour: 9,
  endHour: 17,
  days: [1, 2, 3, 4, 5],
};

function detectExtensionStatus(): { connected: boolean; version: string | null } {
  if (typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id)) {
    const version =
      typeof chrome.runtime.getManifest === 'function'
        ? chrome.runtime.getManifest()?.version ?? null
        : null;
    return { connected: true, version };
  }
  return { connected: false, version: null };
}

function isScheduleCurrentlyActive(schedule?: ScheduleWindow): boolean {
  if (!schedule?.enabled) return false;
  const now = new Date();
  if (!schedule.days.includes(now.getDay())) return false;
  const hour = now.getHours();
  if (schedule.startHour <= schedule.endHour) {
    return hour >= schedule.startHour && hour < schedule.endHour;
  }
  return hour >= schedule.startHour || hour < schedule.endHour;
}

export function Rules({ settings, sessionActive = false }: RulesProps) {
  const [extStatus, setExtStatus] = useState<ExtensionConnectionStatus>(() =>
    detectExtensionStatus().connected
      ? {
          connected: true,
          mode: 'internal',
          version: detectExtensionStatus().version,
          extensionId: null,
        }
      : { connected: false, mode: 'none', version: null, extensionId: null },
  );
  const [extIdInput, setExtIdInput] = useState<string>(() => getSavedExtensionId());
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() =>
    detectExtensionStatus().connected ? Date.now() : null,
  );

  useEffect(() => {
    let alive = true;
    void checkExtensionConnection().then((res) => {
      if (!alive) return;
      setExtStatus(res);
      if (res.connected) setLastSyncedAt(Date.now());
    });
    return () => {
      alive = false;
    };
  }, []);

  // Quick-add modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [domainInput, setDomainInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<Category>('Custom');
  const [actionInput, setActionInput] = useState<BlockingAction>('nudge');
  const [noteInput, setNoteInput] = useState('');
  const [error, setError] = useState('');

  // Filters & search
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Inline edit state
  const [editingDomain, setEditingDomain] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<Category>('Custom');
  const [editAction, setEditAction] = useState<BlockingAction>('nudge');
  const [editNote, setEditNote] = useState('');

  // Confirmation dialogs
  const [confirmDeleteDomain, setConfirmDeleteDomain] = useState<string | null>(null);
  const [confirmOverrideOpen, setConfirmOverrideOpen] = useState(false);

  const masterEnabled = settings.masterBlockingEnabled !== false;
  const isEmergencyOverride = (settings.emergencyOverrideUntil ?? 0) > Date.now();
  const overrideMinutesLeft = Math.max(
    0,
    Math.ceil(((settings.emergencyOverrideUntil ?? 0) - Date.now()) / 60_000),
  );
  const schedule = settings.schedule ?? DEFAULT_SCHEDULE;
  const scheduleActiveNow = isScheduleCurrentlyActive(schedule);

  const saveSettings = (updated: Partial<Settings>) => {
    void repo.saveSettings({ ...settings, ...updated }).then(async () => {
      if (extStatus.connected && extStatus.mode === 'external') {
        const res = await pushWebsiteStateToExtension();
        if (res.ok) setLastSyncedAt(res.syncedAt ?? Date.now());
      } else if (extStatus.connected) {
        setLastSyncedAt(Date.now());
      }
    });
  };

  const setRules = (rules: Rule[]) => {
    saveSettings({ rules });
  };

  const handleRecheckExtension = async () => {
    saveExtensionId(extIdInput);
    setSyncMessage(null);
    const next = await checkExtensionConnection(extIdInput);
    setExtStatus(next);
    if (next.connected) {
      setLastSyncedAt(Date.now());
      setSyncMessage('Extension connection verified.');
    } else if (next.error) {
      setSyncMessage(next.error);
    }
  };

  const handlePushSync = async () => {
    const res = await pushWebsiteStateToExtension();
    if (res.ok) {
      setLastSyncedAt(res.syncedAt ?? Date.now());
      setSyncMessage('Pushed rules and tasks to Chrome extension.');
    } else {
      setSyncMessage(res.error || 'Push sync failed.');
    }
  };

  const handlePullSync = async () => {
    const res = await pullExtensionStateToWebsite();
    if (res.ok) {
      setLastSyncedAt(res.syncedAt ?? Date.now());
      setSyncMessage('Pulled latest rules and tasks from Chrome extension.');
    } else {
      setSyncMessage(res.error || 'Pull sync failed.');
    }
  };

  const handleAdd = () => {
    const raw = domainInput.trim();
    if (!raw) {
      setError('Please enter a website domain.');
      return;
    }
    const normalized = normalizeDomain(raw);
    if (!normalized || !isValidDomain(normalized)) {
      setError('Invalid domain format. Enter a valid domain like "youtube.com" or "news.ycombinator.com".');
      return;
    }
    if (settings.rules.some((r) => r.domain === normalized)) {
      setError(`"${normalized}" is already configured in your rules.`);
      return;
    }

    setError('');
    const newRule: Rule = {
      domain: normalized,
      category: categoryInput,
      enabled: true,
      action: actionInput,
      note: noteInput.trim() || undefined,
    };
    setRules([...settings.rules, newRule]);
    setDomainInput('');
    setNoteInput('');
    setAddModalOpen(false);
  };

  const handleToggleRule = (domain: string) => {
    setRules(
      settings.rules.map((r) => (r.domain === domain ? { ...r, enabled: !r.enabled } : r)),
    );
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteDomain) return;
    setRules(settings.rules.filter((r) => r.domain !== confirmDeleteDomain));
    setConfirmDeleteDomain(null);
  };

  const handleStartEdit = (r: Rule) => {
    setEditingDomain(r.domain);
    setEditCategory(r.category);
    setEditAction(r.action || 'nudge');
    setEditNote(r.note || '');
  };

  const handleSaveEdit = (domain: string) => {
    setRules(
      settings.rules.map((r) =>
        r.domain === domain
          ? { ...r, category: editCategory, action: editAction, note: editNote.trim() || undefined }
          : r,
      ),
    );
    setEditingDomain(null);
  };

  const handleApplyPreset = (pack: (typeof PRESET_PACKS)[number]) => {
    const existingSet = new Set(settings.rules.map((r) => r.domain));
    const toAdd: Rule[] = pack.domains
      .filter((d) => !existingSet.has(d))
      .map((d) => ({
        domain: d,
        category: pack.category,
        enabled: true,
        action: 'nudge' as BlockingAction,
      }));
    if (toAdd.length > 0) {
      setRules([...settings.rules, ...toAdd]);
    }
  };

  const updateSchedule = (patch: Partial<ScheduleWindow>) => {
    saveSettings({
      schedule: {
        ...schedule,
        ...patch,
      },
    });
  };

  const toggleScheduleDay = (dayId: number) => {
    const exists = schedule.days.includes(dayId);
    const nextDays = exists
      ? schedule.days.filter((d) => d !== dayId)
      : [...schedule.days, dayId].sort((a, b) => a - b);
    updateSchedule({ days: nextDays });
  };

  const filteredRules = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return settings.rules.filter((r) => {
      const matchesCat = selectedCategory === 'All' || r.category === selectedCategory;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && r.enabled) ||
        (statusFilter === 'inactive' && !r.enabled);
      const matchesSearch =
        !q ||
        r.domain.toLowerCase().includes(q) ||
        (r.note && r.note.toLowerCase().includes(q));
      return matchesCat && matchesStatus && matchesSearch;
    });
  }, [settings.rules, selectedCategory, statusFilter, filterQuery]);

  const activeCount = settings.rules.filter((r) => r.enabled).length;
  const blockedDomainsCount = settings.rules.filter((r) => r.enabled && r.action !== 'allow').length;
  const blockingCurrentlyActive =
    extStatus.connected && masterEnabled && !isEmergencyOverride && (sessionActive || scheduleActiveNow);

  return (
    <div data-page="blocker" className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header & Master Shield Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Shield size={22} className="text-[var(--lavender-muted)]" />
            <h2 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
              Website Blocker
            </h2>
            <Badge
              tone={
                !masterEnabled
                  ? 'rose'
                  : isEmergencyOverride
                    ? 'amber'
                    : blockingCurrentlyActive
                      ? 'lavender'
                      : 'neutral'
              }
            >
              {!masterEnabled
                ? 'Shield Paused'
                : isEmergencyOverride
                  ? `Override (${overrideMinutesLeft}m)`
                  : blockingCurrentlyActive
                    ? 'Blocking Active'
                    : 'Standby'}
            </Badge>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Manage distraction rules, blocking modes, schedules, and Chrome Extension synchronization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
            <span className="text-xs font-medium text-[var(--foreground-secondary)]">Master Shield</span>
            <Toggle
              checked={masterEnabled}
              onChange={(enabled) => void send({ type: 'TOGGLE_MASTER_BLOCKING', enabled })}
              label="Master Shield Toggle"
            />
          </div>

          <Button
            variant="gold"
            size="sm"
            onClick={() => {
              setError('');
              setAddModalOpen(true);
            }}
          >
            <Plus size={14} /> Add Website
          </Button>
        </div>
      </div>

      {/* 2. Blocker Dashboard KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          {
            label: 'Blocked Domains',
            value: String(blockedDomainsCount),
            sub: `${activeCount} active rules`,
            tone: 'text-[var(--lavender-muted)]',
          },
          {
            label: 'Total Rules',
            value: String(settings.rules.length),
            sub: `${settings.rules.length - activeCount} paused`,
            tone: 'text-[var(--foreground)]',
          },
          {
            label: 'Blocking State',
            value: !masterEnabled
              ? 'Paused'
              : isEmergencyOverride
                ? 'Override'
                : blockingCurrentlyActive
                  ? 'Active'
                  : 'Inactive',
            sub: extStatus.connected ? 'Extension confirmed' : 'Web mode only',
            tone: blockingCurrentlyActive
              ? 'text-[var(--lavender-muted)]'
              : isEmergencyOverride || !masterEnabled
                ? 'text-[var(--terracotta)]'
                : 'text-[var(--muted)]',
          },
          {
            label: 'Focus Protection',
            value: sessionActive ? 'Protected' : 'Idle',
            sub: sessionActive ? 'Session running' : 'No active session',
            tone: sessionActive ? 'text-[var(--sage)]' : 'text-[var(--muted)]',
          },
          {
            label: 'Schedule',
            value: schedule.enabled
              ? `${String(schedule.startHour).padStart(2, '0')}:00–${String(schedule.endHour).padStart(2, '0')}:00`
              : 'Off',
            sub: scheduleActiveNow ? 'Window active now' : schedule.enabled ? 'Scheduled' : 'Manual/session',
            tone: scheduleActiveNow ? 'text-[var(--lavender-muted)]' : 'text-[var(--foreground)]',
          },
          {
            label: 'Extension',
            value: extStatus.connected ? 'Connected' : 'Disconnected',
            sub: extStatus.connected && extStatus.version ? `v${extStatus.version}` : 'Not in extension',
            tone: extStatus.connected ? 'text-[var(--sage)]' : 'text-[var(--terracotta)]',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {kpi.label}
            </div>
            <div className={cx('font-mono text-lg font-semibold truncate', kpi.tone)}>
              {kpi.value}
            </div>
            <div className="text-[11px] text-[var(--muted)] truncate">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* 3. Extension Connection & Synchronization Panel */}
      <Card
        className={cx(
          'p-5 space-y-3',
          extStatus.connected ? 'border-[var(--lavender-muted-border)]' : 'border-[var(--terracotta-border)]',
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cx(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                extStatus.connected
                  ? 'border-[var(--lavender-muted-border)] bg-[var(--lavender-muted-soft)] text-[var(--lavender-muted)]'
                  : 'border-[var(--terracotta-border)] bg-[var(--terracotta-soft)] text-[var(--terracotta)]',
              )}
            >
              {extStatus.connected ? <Wifi size={18} /> : <WifiOff size={18} />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[var(--foreground)]">
                  {extStatus.connected
                    ? 'Chrome Extension Connected'
                    : 'Chrome Extension Disconnected (Web Workspace Mode)'}
                </span>
                {extStatus.connected && (
                  <Badge tone="lavender">
                    Rules Synchronized{extStatus.version ? ` · v${extStatus.version}` : ''}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[var(--muted-foreground)] mt-1 leading-relaxed">
                {extStatus.connected
                  ? `Active blocking rules are enforced by the FocusFlow Manifest V3 extension.${
                      lastSyncedAt ? ` Last synced at ${new Date(lastSyncedAt).toLocaleTimeString()}.` : ''
                    }`
                  : 'You are viewing FocusFlow in a standard web tab. Rules you add or edit are saved locally, but live cross-tab website blocking only runs inside the FocusFlow Chrome Extension.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {extStatus.mode !== 'internal' && (
              <>
                <input
                  type="text"
                  value={extIdInput}
                  onChange={(e) => setExtIdInput(e.target.value)}
                  placeholder="Chrome Extension ID"
                  aria-label="Chrome Extension ID"
                  className="w-44 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--gold)] focus:outline-none"
                />
                {extStatus.connected && (
                  <>
                    <Button variant="secondary" size="sm" onClick={() => void handlePushSync()}>
                      Push Sync
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => void handlePullSync()}>
                      Pull Sync
                    </Button>
                  </>
                )}
              </>
            )}
            <Button variant="secondary" size="sm" onClick={() => void handleRecheckExtension()}>
              <RefreshCw size={13} /> {extStatus.mode === 'internal' ? 'Retry Check' : 'Pair & Ping'}
            </Button>
          </div>
        </div>
        {syncMessage && (
          <div className="text-xs text-[var(--muted-foreground)] border-t border-[var(--border)] pt-2">
            {syncMessage}
          </div>
        )}
      </Card>

      {/* 4. Schedule & Temporary Access Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lavender-muted)]">
              <Calendar size={14} /> Scheduled Blocking Window
            </div>
            <Toggle
              checked={schedule.enabled}
              onChange={(enabled) => updateSchedule({ enabled })}
              label="Enable scheduled blocking"
            />
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const selected = schedule.days.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleScheduleDay(day.id)}
                    aria-pressed={selected}
                    className={cx(
                      'rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      selected
                        ? 'border-[var(--lavender-muted-border)] bg-[var(--lavender-muted-soft)] text-[var(--lavender-muted)]'
                        : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--muted)] hover:text-[var(--foreground)]',
                    )}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[var(--muted)]">Start Hour</span>
                <Select
                  value={String(schedule.startHour)}
                  onChange={(e) => updateSchedule({ startHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </Select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--muted)]">End Hour</span>
                <Select
                  value={String(schedule.endHour)}
                  onChange={(e) => updateSchedule({ endHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--platinum)]">
              <Clock size={14} /> Temporary Access &amp; Override
            </div>
            {isEmergencyOverride && <Badge tone="amber">{overrideMinutesLeft}m left</Badge>}
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div>
                <div className="font-medium text-[var(--foreground)]">Allowlist Exception Duration</div>
                <div className="text-[11px] text-[var(--muted)]">
                  Duration when temporarily allowing a site during a check-in.
                </div>
              </div>
              <div className="flex gap-1.5">
                {([5, 10] as const).map((mins) => (
                  <Chip
                    key={mins}
                    active={settings.whitelistMinutes === mins}
                    onClick={() => saveSettings({ whitelistMinutes: mins })}
                  >
                    {mins}m
                  </Chip>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
              <div>
                <div className="font-medium text-[var(--foreground)]">Emergency Shield Pause</div>
                <div className="text-[11px] text-[var(--muted)]">
                  Temporarily pause blocking for 15 minutes across all rules.
                </div>
              </div>
              {isEmergencyOverride ? (
                <Button
                  variant="amber"
                  size="sm"
                  onClick={() => void send({ type: 'CLEAR_EMERGENCY_OVERRIDE' })}
                >
                  <Shield size={13} /> Resume Shield
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmOverrideOpen(true)}
                >
                  <Unlock size={13} /> Pause 15m
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* 5. Preset Packs */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackagePlus size={16} className="text-[var(--lavender-muted)]" />
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Quick-Add Preset Packs</h3>
          </div>
          <span className="text-xs text-[var(--muted)]">Curated distractor lists</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {PRESET_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => handleApplyPreset(pack)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-left hover:border-[var(--lavender-muted-border)] transition-all group"
            >
              <div className="font-semibold text-xs text-[var(--foreground)] group-hover:text-[var(--lavender-muted)]">
                {pack.name}
              </div>
              <div className="mt-1 text-[11px] text-[var(--muted)] line-clamp-2">{pack.description}</div>
              <div className="mt-2 text-[10px] text-[var(--gold)] font-medium flex items-center gap-1">
                <Plus size={11} /> Add {pack.domains.length} domains
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* 6. Website Rules List, Search & Filters */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search domain or label..."
              aria-label="Search blocked websites"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--lavender-muted)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'inactive'] as const).map((st) => (
              <Chip key={st} active={statusFilter === st} onClick={() => setStatusFilter(st)}>
                {st === 'all' ? 'All Status' : st === 'active' ? 'Active' : 'Paused'}
              </Chip>
            ))}
            {['All', ...CATEGORIES].map((cat) => (
              <Chip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {filteredRules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] py-8 text-center text-xs text-[var(--muted)] space-y-2">
              <ShieldOff size={24} className="mx-auto opacity-50" />
              <div>No website rules match your current filters.</div>
            </div>
          ) : (
            filteredRules.map((rule) => {
              const isEditing = editingDomain === rule.domain;
              return (
                <div
                  key={rule.domain}
                  className={cx(
                    'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border p-3.5 text-xs transition-colors',
                    rule.enabled
                      ? 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--border-hover)]'
                      : 'border-[var(--border)] bg-[var(--surface)] opacity-70',
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Toggle
                      checked={rule.enabled}
                      onChange={() => handleToggleRule(rule.domain)}
                      label={`Toggle ${rule.domain}`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--foreground)]">{rule.domain}</span>
                        <Badge tone="neutral">{rule.category}</Badge>
                        <Badge
                          tone={
                            rule.action === 'block'
                              ? 'terracotta'
                              : rule.action === 'allow'
                                ? 'sage'
                                : 'lavender'
                          }
                        >
                          {rule.action === 'block'
                            ? 'Restricted'
                            : rule.action === 'allow'
                              ? 'Allowlisted'
                              : 'Gentle Nudge'}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-[var(--muted)] mt-0.5 truncate">
                        {rule.note ? `${rule.note} · ` : ''}
                        Matches <code className="text-[var(--foreground-secondary)]">*.{rule.domain}</code>
                      </div>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="Optional label..."
                        className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--foreground)]"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as Category)}
                        className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--foreground)]"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editAction}
                        onChange={(e) => setEditAction(e.target.value as BlockingAction)}
                        className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--foreground)]"
                      >
                        <option value="nudge">Gentle Nudge</option>
                        <option value="block">Restricted Shield</option>
                        <option value="allow">Allowlisted</option>
                      </select>
                      <Button variant="gold" size="sm" onClick={() => handleSaveEdit(rule.domain)}>
                        <Check size={12} /> Save
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditingDomain(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(rule)}
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] transition-colors"
                        title="Edit rule"
                        aria-label={`Edit ${rule.domain}`}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDomain(rule.domain)}
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400 hover:bg-[var(--hover-surface)] transition-colors"
                        title="Delete rule"
                        aria-label={`Delete ${rule.domain}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Quick-Add Website Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Website Rule"
        description="Normalize a domain and choose how FocusFlow handles visits during focus sessions."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" onClick={handleAdd}>
              <Plus size={14} /> Save Rule
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-[var(--foreground-secondary)]">Domain or URL *</span>
            <input
              type="text"
              value={domainInput}
              onChange={(e) => {
                setDomainInput(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="e.g. youtube.com or https://reddit.com"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--lavender-muted)] focus:outline-none"
              autoFocus
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-medium text-[var(--foreground-secondary)]">Category</span>
              <Select
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value as Category)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="font-medium text-[var(--foreground-secondary)]">Blocking Mode</span>
              <Select
                value={actionInput}
                onChange={(e) => setActionInput(e.target.value as BlockingAction)}
              >
                <option value="nudge">Gentle Nudge (Check-in)</option>
                <option value="block">Restricted Shield (Block)</option>
                <option value="allow">Allowlisted (Always Allow)</option>
              </Select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-[var(--foreground-secondary)]">
              Label / Reason (Optional)
            </span>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g. Video distraction during deep work"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--lavender-muted)] focus:outline-none"
            />
          </label>

          {error && (
            <div role="alert" className="flex items-center gap-1.5 text-xs text-[var(--terracotta)]">
              <AlertCircle size={13} /> {error}
            </div>
          )}
        </div>
      </Modal>

      {/* Delete Rule Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDeleteDomain)}
        onClose={() => setConfirmDeleteDomain(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Website Rule?"
        description={`Remove "${confirmDeleteDomain ?? ''}" from your distraction blocker rules?`}
        confirmLabel="Remove Rule"
        cancelLabel="Cancel"
        tone="danger"
      />

      {/* Emergency Override Confirmation */}
      <ConfirmDialog
        open={confirmOverrideOpen}
        onClose={() => setConfirmOverrideOpen(false)}
        onConfirm={() => {
          setConfirmOverrideOpen(false);
          void send({ type: 'SET_EMERGENCY_OVERRIDE', minutes: 15 });
        }}
        title="Pause Website Shield for 15 Minutes?"
        description="This temporarily disables distraction interventions across all configured domains for 15 minutes."
        confirmLabel="Pause for 15m"
        cancelLabel="Keep Shield Armed"
        tone="accent"
      />
    </div>
  );
}
