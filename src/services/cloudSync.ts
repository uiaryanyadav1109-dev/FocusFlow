import { repo } from './repository';
import { authService, isSupabaseConfigured, type SupabaseSession } from './supabase';
import { persistenceManager } from './persistenceManager';
import {
  loadDashboardLayout,
  normalizeLayoutConfig,
  saveDashboardLayout,
  type DashboardLayoutConfig,
} from '../shared/dashboardLayout';
import type {
  FocusRitual,
  HabitCheckIn,
  HabitItem,
  InboxItem,
  JournalEntry,
  ProjectItem,
  RecoveryEvent,
  RecurringSchedule,
  Session,
  SessionRecord,
  Settings,
  SyncStatus,
  TaskItem,
  TaskTemplate,
  TimeBlock,
  TrashedTaskItem,
  UnlockedAchievement,
  WeeklyReview,
  XPTransaction,
} from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';

const LAST_SYNC_KEY = 'focusflow_last_sync_at';
const PENDING_SYNC_KEY = 'focusflow_sync_pending';
const AUTO_SNAPSHOT_KEY = 'focusflow_auto_snapshot_v1';
const DELETED_TASKS_KEY = 'focusflow_deleted_task_ids';
const SYNC_CHANNEL_NAME = 'focusflow_sync_bus';

export function readDeletedTaskIds(): Record<string, number> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(DELETED_TASKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function writeDeletedTaskIds(map: Record<string, number>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const cutoff = Date.now() - 90 * 24 * 60 * 60_000;
    const pruned: Record<string, number> = {};
    for (const [k, v] of Object.entries(map)) {
      if (v >= cutoff) pruned[k] = v;
    }
    localStorage.setItem(DELETED_TASKS_KEY, JSON.stringify(pruned));
  } catch {
    /* ignore */
  }
}

export function recordDeletedTaskIds(ids: string[], deletedAt = Date.now()): void {
  if (ids.length === 0) return;
  const current = readDeletedTaskIds();
  for (const id of ids) {
    if (id) current[id] = Math.max(current[id] ?? 0, deletedAt);
  }
  writeDeletedTaskIds(current);
}

export interface WorkspaceSnapshot {
  schemaVersion: number;
  updatedAt: number;
  settings: Settings;
  activeSession?: Session | null;
  deletedTaskIds?: Record<string, number>;
  trashedTasks?: TrashedTaskItem[];
  history: SessionRecord[];
  tasks: TaskItem[];
  habits: HabitItem[];
  habitCheckIns: HabitCheckIn[];
  journalEntries: JournalEntry[];
  projects: ProjectItem[];
  timeBlocks: TimeBlock[];
  recurringSchedules: RecurringSchedule[];
  weeklyReviews: WeeklyReview[];
  customRituals: FocusRitual[];
  customTemplates: TaskTemplate[];
  inboxItems: InboxItem[];
  recoveryEvents: RecoveryEvent[];
  dashboardLayout?: DashboardLayoutConfig;
  xpLedger?: XPTransaction[];
  unlockedAchievements?: UnlockedAchievement[];
  favoriteQuoteIds?: string[];
  audioPreferences?: {
    favorites?: string[];
    timerPrefs?: Record<string, unknown>;
    customMixes?: unknown[];
  };
}

/**
 * Merges two arrays of records by stable `id`, preferring the record with the newer
 * `updatedAt` (or `completedAt` / `createdAt` fallback) so older local data never
 * overwrites newer remote changes.
 */
export function mergeTimestampedRecords<
  T extends { id: string; updatedAt?: number; createdAt?: number },
>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of remote) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of local) {
    if (!item || !item.id) continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      continue;
    }
    const localTs = item.updatedAt ?? item.createdAt ?? 0;
    const remoteTs = existing.updatedAt ?? existing.createdAt ?? 0;
    if (localTs >= remoteTs) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeDeletedTaskIds(
  localMap?: Record<string, number>,
  remoteMap?: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const src of [remoteMap, localMap]) {
    if (!src || typeof src !== 'object') continue;
    for (const [id, ts] of Object.entries(src)) {
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        merged[id] = Math.max(merged[id] ?? 0, ts);
      }
    }
  }
  const keys = Object.keys(merged);
  if (keys.length > 500) {
    const cutoff = Date.now() - 90 * 24 * 60 * 60_000;
    for (const k of keys) {
      if (merged[k] < cutoff) delete merged[k];
    }
  }
  return merged;
}

export function pruneDeletedTasks(
  tasks: TaskItem[],
  deletedMap: Record<string, number>,
): TaskItem[] {
  return tasks.filter((t) => {
    const delTs = deletedMap[t.id];
    if (!delTs) return true;
    const taskTs = t.updatedAt ?? t.completedAt ?? t.createdAt ?? 0;
    return taskTs > delTs;
  });
}

export function mergeActiveSession(
  local: Session | null | undefined,
  remote: Session | null | undefined,
  completedSessionIds: Set<string>,
): Session | null {
  const isDone = (s: Session | null | undefined): boolean =>
    !s || Boolean(s.finalizedAt) || completedSessionIds.has(s.id);

  const localActive = isDone(local) ? null : local!;
  const remoteActive = isDone(remote) ? null : remote!;

  if (!localActive && !remoteActive) return null;
  if (localActive && !remoteActive) {
    if (remote && remote.id === localActive.id && remote.finalizedAt) return null;
    return localActive;
  }
  if (!localActive && remoteActive) {
    if (local && local.id === remoteActive.id && local.finalizedAt) return null;
    return remoteActive;
  }

  const localTs = localActive!.updatedAt ?? localActive!.startedAt ?? 0;
  const remoteTs = remoteActive!.updatedAt ?? remoteActive!.startedAt ?? 0;
  return remoteTs > localTs ? remoteActive! : localActive!;
}

export function mergeWorkspaceSnapshots(
  local: WorkspaceSnapshot,
  remote: Partial<WorkspaceSnapshot> | null,
): WorkspaceSnapshot {
  if (!remote || typeof remote !== 'object') return local;
  const localDirtyAt = persistenceManager.getLocalDirtyAt() || 0;
  const effectiveLocalTs = Math.max(local.updatedAt || 0, localDirtyAt);
  const remoteIsNewer = (remote.updatedAt || 0) > effectiveLocalTs;

  const mergedXp = mergeTimestampedRecords(
    local.xpLedger ?? [],
    Array.isArray(remote.xpLedger) ? remote.xpLedger : [],
  );

  const achievementMap = new Map<string, UnlockedAchievement>();
  for (const a of [...(remote.unlockedAchievements ?? []), ...(local.unlockedAchievements ?? [])]) {
    if (!a || !a.id) continue;
    const prev = achievementMap.get(a.id);
    if (!prev || a.unlockedAt < prev.unlockedAt) {
      achievementMap.set(a.id, a);
    }
  }

  const mergedQuotes = Array.from(
    new Set([...(local.favoriteQuoteIds ?? []), ...(Array.isArray(remote.favoriteQuoteIds) ? remote.favoriteQuoteIds : [])]),
  );

  const mergedLayout =
    remoteIsNewer && remote.dashboardLayout
      ? normalizeLayoutConfig(remote.dashboardLayout)
      : local.dashboardLayout;

  const mergedHistory = mergeTimestampedRecords(
    local.history,
    Array.isArray(remote.history) ? remote.history : [],
  );
  const completedIds = new Set(mergedHistory.map((h) => h.id));
  const mergedDeletedTasks = mergeDeletedTaskIds(local.deletedTaskIds, remote.deletedTaskIds);
  const mergedTasks = pruneDeletedTasks(
    mergeTimestampedRecords(local.tasks, Array.isArray(remote.tasks) ? remote.tasks : []),
    mergedDeletedTasks,
  );
  const mergedSession = mergeActiveSession(local.activeSession, remote.activeSession, completedIds);
  const activeTaskIds = new Set(mergedTasks.map((t) => t.id));
  const mergedTrashedTasks = mergeTimestampedRecords(
    local.trashedTasks ?? [],
    Array.isArray(remote.trashedTasks) ? remote.trashedTasks : [],
  ).filter((t) => !activeTaskIds.has(t.id));

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: Math.max(effectiveLocalTs, remote.updatedAt || 0, Date.now()),
    settings: remoteIsNewer && remote.settings ? remote.settings : local.settings,
    activeSession: mergedSession,
    deletedTaskIds: mergedDeletedTasks,
    trashedTasks: mergedTrashedTasks,
    history: mergedHistory,
    tasks: mergedTasks,
    habits: mergeTimestampedRecords(
      local.habits,
      Array.isArray(remote.habits) ? remote.habits : [],
    ),
    habitCheckIns: mergeTimestampedRecords(
      local.habitCheckIns,
      Array.isArray(remote.habitCheckIns) ? remote.habitCheckIns : [],
    ),
    journalEntries: mergeTimestampedRecords(
      local.journalEntries,
      Array.isArray(remote.journalEntries) ? remote.journalEntries : [],
    ),
    projects: mergeTimestampedRecords(
      local.projects,
      Array.isArray(remote.projects) ? remote.projects : [],
    ),
    timeBlocks: mergeTimestampedRecords(
      local.timeBlocks,
      Array.isArray(remote.timeBlocks) ? remote.timeBlocks : [],
    ),
    recurringSchedules: mergeTimestampedRecords(
      local.recurringSchedules,
      Array.isArray(remote.recurringSchedules) ? remote.recurringSchedules : [],
    ),
    weeklyReviews: mergeTimestampedRecords(
      local.weeklyReviews,
      Array.isArray(remote.weeklyReviews) ? remote.weeklyReviews : [],
    ),
    customRituals: mergeTimestampedRecords(
      local.customRituals,
      Array.isArray(remote.customRituals) ? remote.customRituals : [],
    ),
    customTemplates: mergeTimestampedRecords(
      local.customTemplates,
      Array.isArray(remote.customTemplates) ? remote.customTemplates : [],
    ),
    inboxItems: mergeTimestampedRecords(
      local.inboxItems,
      Array.isArray(remote.inboxItems) ? remote.inboxItems : [],
    ),
    recoveryEvents: mergeTimestampedRecords(
      local.recoveryEvents,
      Array.isArray(remote.recoveryEvents) ? remote.recoveryEvents : [],
    ),
    dashboardLayout: mergedLayout,
    xpLedger: mergedXp,
    unlockedAchievements: Array.from(achievementMap.values()),
    favoriteQuoteIds: mergedQuotes,
    audioPreferences:
      remoteIsNewer && remote.audioPreferences
        ? remote.audioPreferences
        : local.audioPreferences,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastErr;
}

function getSupabaseConfig() {
  const env = (import.meta as unknown as { env?: Record<string, string> }).env || {};
  const url = env.VITE_SUPABASE_URL || '';
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
  return { url, anonKey };
}

export async function gatherLocalSnapshot(): Promise<WorkspaceSnapshot> {
  const [
    settings,
    activeSession,
    history,
    tasks,
    trashedTasks,
    habits,
    habitCheckIns,
    journalEntries,
    projects,
    timeBlocks,
    recurringSchedules,
    weeklyReviews,
    customRituals,
    customTemplates,
    inboxItems,
    recoveryEvents,
    xpLedger,
    unlockedAchievements,
    favoriteQuoteIds,
  ] = await Promise.all([
    repo.getSettings(),
    repo.getSession(),
    repo.getHistory(),
    repo.getTasks(),
    repo.getTrashedTasks(),
    repo.getHabits(),
    repo.getHabitCheckIns(),
    repo.getJournalEntries(),
    repo.getProjects(),
    repo.getTimeBlocks(),
    repo.getRecurringSchedules(),
    repo.getWeeklyReviews(),
    repo.getFocusRituals(),
    repo.getTaskTemplates(),
    repo.getInboxItems(),
    repo.getRecoveryEvents(),
    repo.getXPTransactions(),
    repo.getUnlockedAchievements(),
    repo.getFavoriteQuoteIds(),
  ]);

  let updatedAt = Date.now();
  try {
    const last = Number(localStorage.getItem(LAST_SYNC_KEY) || '0');
    const dirty = persistenceManager.getLocalDirtyAt() || 0;
    updatedAt = Math.max(last, dirty, 0) || Date.now();
  } catch {
    /* noop */
  }

  let audioPreferences: WorkspaceSnapshot['audioPreferences'];
  try {
    if (typeof localStorage !== 'undefined') {
      const favRaw = localStorage.getItem('focusflow_audio_favorites');
      const timerRaw = localStorage.getItem('focusflow_audio_timer_prefs');
      const mixesRaw = localStorage.getItem('focusflow_audio_custom_mixes');
      audioPreferences = {
        favorites: favRaw ? (JSON.parse(favRaw) as string[]) : undefined,
        timerPrefs: timerRaw ? (JSON.parse(timerRaw) as Record<string, unknown>) : undefined,
        customMixes: mixesRaw ? (JSON.parse(mixesRaw) as unknown[]) : undefined,
      };
    }
  } catch {
    /* noop */
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt,
    settings,
    activeSession,
    deletedTaskIds: readDeletedTaskIds(),
    trashedTasks,
    history,
    tasks,
    habits,
    habitCheckIns,
    journalEntries,
    projects,
    timeBlocks,
    recurringSchedules,
    weeklyReviews,
    customRituals,
    customTemplates,
    inboxItems,
    recoveryEvents,
    dashboardLayout: loadDashboardLayout(),
    xpLedger,
    unlockedAchievements,
    favoriteQuoteIds,
    audioPreferences,
  };
}

async function applyMergedSnapshotLocally(merged: WorkspaceSnapshot): Promise<void> {
  await persistenceManager.runRemoteHydration(async () => {
    await Promise.all([
      repo.saveSettings(merged.settings),
      merged.activeSession !== undefined
        ? repo.setSession(merged.activeSession)
        : Promise.resolve(),
      repo.importHistory(merged.history),
      repo.saveTasks(merged.tasks),
      merged.trashedTasks ? repo.saveTrashedTasks(merged.trashedTasks) : Promise.resolve(),
      repo.saveHabits(merged.habits),
      repo.saveHabitCheckIns(merged.habitCheckIns),
      repo.saveJournalEntries(merged.journalEntries),
      repo.saveProjects(merged.projects),
      repo.saveTimeBlocks(merged.timeBlocks),
      repo.saveRecurringSchedules(merged.recurringSchedules),
      repo.saveFocusRituals(merged.customRituals),
      repo.saveTaskTemplates(merged.customTemplates),
      repo.saveInboxItems(merged.inboxItems),
      ...(merged.xpLedger ?? []).map((tx) => repo.recordXPTransaction(tx)),
      ...(merged.unlockedAchievements ?? []).map((a) => repo.recordUnlockedAchievement(a.id)),
    ]);
    if (merged.dashboardLayout) {
      saveDashboardLayout(merged.dashboardLayout, { silent: true });
    }
    if (merged.audioPreferences && typeof localStorage !== 'undefined') {
      try {
        if (Array.isArray(merged.audioPreferences.favorites)) {
          localStorage.setItem(
            'focusflow_audio_favorites',
            JSON.stringify(merged.audioPreferences.favorites),
          );
        }
        if (merged.audioPreferences.timerPrefs) {
          localStorage.setItem(
            'focusflow_audio_timer_prefs',
            JSON.stringify(merged.audioPreferences.timerPrefs),
          );
        }
        if (Array.isArray(merged.audioPreferences.customMixes)) {
          localStorage.setItem(
            'focusflow_audio_custom_mixes',
            JSON.stringify(merged.audioPreferences.customMixes),
          );
        }
      } catch {
        /* noop */
      }
    }
    if (merged.deletedTaskIds) {
      writeDeletedTaskIds(merged.deletedTaskIds);
    }
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({ type: 'SYNC_COMPLETED', syncedAt: Date.now() });
        ch.close();
      } catch {
        /* ignore */
      }
    }
  });
}

export interface SyncResult {
  status: SyncStatus;
  syncedAt: number | null;
  message: string;
}

export async function performCloudSync(): Promise<SyncResult> {
  let session: SupabaseSession | null = authService.getSession();
  if (!session?.user) {
    return { status: 'offline', syncedAt: null, message: 'Not signed in. Running locally.' };
  }

  // Auto-refresh token if within 30s of expiry
  const nowSec = Math.floor(Date.now() / 1000);
  if (isSupabaseConfigured && session.expires_at && session.expires_at <= nowSec + 30) {
    session = await authService.refreshSession();
    if (!session?.user) {
      return {
        status: 'error',
        syncedAt: getLastSyncTimestamp(),
        message: 'Session expired. Please sign in again to sync.',
      };
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    try {
      localStorage.setItem(PENDING_SYNC_KEY, '1');
    } catch {
      /* noop */
    }
    return {
      status: 'offline',
      syncedAt: null,
      message: 'Offline. Changes are saved locally and queued for sync.',
    };
  }

  const local = await gatherLocalSnapshot();

  if (!isSupabaseConfigured) {
    const now = Date.now();
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(now));
      localStorage.removeItem(PENDING_SYNC_KEY);
    } catch {
      /* noop */
    }
    return {
      status: 'synced',
      syncedAt: now,
      message: `Local snapshot verified (${local.history.length} sessions, ${local.tasks.length} tasks). Configure Supabase env vars for remote sync.`,
    };
  }

  try {
    const { url, anonKey } = getSupabaseConfig();
    let activeToken = session.access_token;
    const makeHeaders = (token: string) => ({
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });

    const merged = await withRetry(async () => {
      let headers = makeHeaders(activeToken);
      let getRes = await fetch(
        `${url}/rest/v1/user_workspace_snapshots?user_id=eq.${encodeURIComponent(session!.user.id)}&select=*`,
        { headers },
      );

      // Recover once if the access token was rejected with 401
      if (getRes.status === 401) {
        const refreshed = await authService.refreshSession();
        if (!refreshed?.access_token) {
          throw new Error('NO_RETRY:Session expired. Saved locally — sign in again to sync.');
        }
        activeToken = refreshed.access_token;
        headers = makeHeaders(activeToken);
        getRes = await fetch(
          `${url}/rest/v1/user_workspace_snapshots?user_id=eq.${encodeURIComponent(refreshed.user.id)}&select=*`,
          { headers },
        );
      }

      if (getRes.status === 404) {
        throw new Error('TABLE_MISSING:Cloud snapshot table not found.');
      }
      if (!getRes.ok) {
        if (getRes.status === 401 || getRes.status === 403) {
          const errBody = (await getRes.json().catch(() => null)) as { message?: string; code?: string } | null;
          const detail = errBody?.code || errBody?.message ? ` (${errBody.code || errBody.message})` : '';
          throw new Error(`NO_RETRY:Cloud sync unauthorized (${getRes.status})${detail}. Saved locally.`);
        }
        throw new Error(`Remote read failed (${getRes.status})`);
      }

      const rows = (await getRes.json()) as { snapshot_json?: Partial<WorkspaceSnapshot>; updated_at?: number }[];
      const remoteRow = rows[0];
      const remoteSnap = remoteRow?.snapshot_json
        ? { ...remoteRow.snapshot_json, updatedAt: remoteRow.updated_at }
        : null;

      const combined = mergeWorkspaceSnapshots(local, remoteSnap);

      const postRes = await fetch(`${url}/rest/v1/user_workspace_snapshots?on_conflict=user_id`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          user_id: session!.user.id,
          schema_version: CURRENT_SCHEMA_VERSION,
          snapshot_json: combined,
          updated_at: combined.updatedAt,
        }),
      });
      if (!postRes.ok) {
        if (postRes.status === 401 || postRes.status === 403) {
          const errBody = (await postRes.json().catch(() => null)) as { message?: string; code?: string } | null;
          const detail = errBody?.code || errBody?.message ? ` (${errBody.code || errBody.message})` : '';
          throw new Error(`NO_RETRY:Cloud sync unauthorized (${postRes.status})${detail}. Saved locally.`);
        }
        throw new Error(`Remote write failed (${postRes.status})`);
      }

      // Keep normalized user_settings row synchronized
      await fetch(`${url}/rest/v1/user_settings?on_conflict=user_id`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          user_id: session!.user.id,
          schema_version: CURRENT_SCHEMA_VERSION,
          settings_json: combined.settings,
          audio_prefs: combined.audioPreferences ?? {},
        }),
      }).catch(() => {});

      return combined;
    }).catch((err) => {
      if (err instanceof Error && err.message.startsWith('NO_RETRY:')) {
        throw new Error(err.message.replace(/^NO_RETRY:/, ''));
      }
      throw err;
    });

    await applyMergedSnapshotLocally(merged);

    const now = Date.now();
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(now));
      localStorage.removeItem(PENDING_SYNC_KEY);
    } catch {
      /* noop */
    }

    return {
      status: 'synced',
      syncedAt: now,
      message: `Synchronized ${merged.history.length} sessions, ${merged.tasks.length} tasks, and ${merged.habits.length} habits.`,
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('TABLE_MISSING:')) {
      return {
        status: 'offline',
        syncedAt: getLastSyncTimestamp(),
        message: 'Saved locally. Run Supabase cloud_sync migration to enable remote snapshots.',
      };
    }
    return {
      status: 'error',
      syncedAt: getLastSyncTimestamp(),
      message: err instanceof Error ? err.message : 'Sync failed. Local data remains safe.',
    };
  }
}

export async function deleteCloudAccountData(): Promise<{ ok: boolean; error?: string }> {
  const session = authService.getSession();
  if (!session?.user) return { ok: false, error: 'No active session.' };
  if (!isSupabaseConfigured) {
    await repo.clearAllData();
    return { ok: true };
  }

  const { url, anonKey } = getSupabaseConfig();
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${session.access_token}`,
  };
  const uid = encodeURIComponent(session.user.id);
  const tables = [
    'user_workspace_snapshots',
    'session_records',
    'tasks',
    'user_settings',
    'xp_ledger',
    'user_achievements',
  ];

  try {
    await Promise.all(
      tables.map((tbl) => fetch(`${url}/rest/v1/${tbl}?user_id=eq.${uid}`, { method: 'DELETE', headers })),
    );
    await repo.clearAllData();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete cloud data.' };
  }
}

export function getLastSyncTimestamp(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

export function hasPendingSync(): boolean {
  try {
    return localStorage.getItem(PENDING_SYNC_KEY) === '1';
  } catch {
    return false;
  }
}

export async function saveLocalAutoSnapshot(): Promise<boolean> {
  if (typeof localStorage === 'undefined') return false;
  try {
    const snap = await gatherLocalSnapshot();
    const payload = {
      version: CURRENT_SCHEMA_VERSION,
      savedAt: Date.now(),
      snapshot: snap,
    };
    localStorage.setItem(AUTO_SNAPSHOT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalAutoSnapshot(): { savedAt: number; snapshot: WorkspaceSnapshot } | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTO_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; snapshot?: WorkspaceSnapshot };
    if (!parsed?.snapshot || !parsed.savedAt) return null;
    return { savedAt: parsed.savedAt, snapshot: parsed.snapshot };
  } catch {
    return null;
  }
}

export async function restoreFromAutoSnapshot(): Promise<{ ok: boolean; error?: string }> {
  const saved = loadLocalAutoSnapshot();
  if (!saved) {
    return { ok: false, error: 'No automatic local snapshot is available yet.' };
  }
  await applyMergedSnapshotLocally(saved.snapshot);
  return { ok: true };
}

let autoSyncInitialized = false;

/**
 * Registers automatic sync, browser lifecycle listeners, and strict account isolation
 * so switching accounts or signing out never leaks local data across users.
 */
export function initAutoSyncAndIsolation(): () => void {
  persistenceManager.registerSyncHandlers({
    executeSync: performCloudSync,
    isAuthenticated: () => Boolean(authService.getUser()),
  });
  persistenceManager.attachLifecycleListeners();

  if (autoSyncInitialized) {
    return () => {};
  }
  autoSyncInitialized = true;

  let handlingAuth = false;
  const unsubAuth = authService.onAuthStateChange(async (session) => {
    if (handlingAuth) return;
    handlingAuth = true;
    try {
      const nextUserId = session?.user?.id ?? null;
      const prevUserId = persistenceManager.getActiveAccountId();

      if (nextUserId) {
        if (prevUserId && prevUserId !== nextUserId) {
          // Strict account isolation: wipe previous user's local cache before hydrating new user
          await repo.clearAllData();
          persistenceManager.clearSyncMetadata();
        }
        persistenceManager.setActiveAccountId(nextUserId);
        await persistenceManager.triggerSyncNow();
      } else if (prevUserId) {
        // Explicit sign-out: isolate sensitive local user data
        persistenceManager.setActiveAccountId(null);
        persistenceManager.clearSyncMetadata();
        await repo.clearAllData();
      }
    } finally {
      handlingAuth = false;
    }
  });

  // Periodically capture a rolling local auto-snapshot every 5 minutes when active
  const snapshotInterval =
    typeof window !== 'undefined'
      ? window.setInterval(() => {
          void saveLocalAutoSnapshot();
        }, 5 * 60_000)
      : null;

  // Visibility-gated recovery sync every 60s when signed in and online
  const recoveryInterval =
    typeof window !== 'undefined'
      ? window.setInterval(() => {
          if (
            typeof document !== 'undefined' &&
            document.visibilityState === 'visible' &&
            (typeof navigator === 'undefined' || navigator.onLine !== false) &&
            authService.getUser()
          ) {
            void persistenceManager.triggerSyncNow();
          }
        }, 60_000)
      : null;

  let syncChannel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      syncChannel.onmessage = (ev) => {
        if (ev?.data?.type === 'SYNC_COMPLETED') {
          window.dispatchEvent(new CustomEvent('focusflow:layout-updated'));
        }
      };
    } catch {
      syncChannel = null;
    }
  }

  return () => {
    unsubAuth();
    if (snapshotInterval !== null) window.clearInterval(snapshotInterval);
    if (recoveryInterval !== null) window.clearInterval(recoveryInterval);
    if (syncChannel) syncChannel.close();
    autoSyncInitialized = false;
  };
}
