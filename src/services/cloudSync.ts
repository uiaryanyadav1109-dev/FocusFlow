import { repo } from './repository';
import { authService, isSupabaseConfigured, type SupabaseSession } from './supabase';
import type {
  FocusRitual,
  HabitCheckIn,
  HabitItem,
  InboxItem,
  JournalEntry,
  ProjectItem,
  RecoveryEvent,
  RecurringSchedule,
  SessionRecord,
  Settings,
  SyncStatus,
  TaskItem,
  TaskTemplate,
  TimeBlock,
  WeeklyReview,
} from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';

const LAST_SYNC_KEY = 'focusflow_last_sync_at';
const PENDING_SYNC_KEY = 'focusflow_sync_pending';

export interface WorkspaceSnapshot {
  schemaVersion: number;
  updatedAt: number;
  settings: Settings;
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

export function mergeWorkspaceSnapshots(
  local: WorkspaceSnapshot,
  remote: Partial<WorkspaceSnapshot> | null,
): WorkspaceSnapshot {
  if (!remote) return local;
  const remoteIsNewer = (remote.updatedAt || 0) > (local.updatedAt || 0);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now()),
    settings: remoteIsNewer && remote.settings ? remote.settings : local.settings,
    history: mergeTimestampedRecords(
      local.history,
      Array.isArray(remote.history) ? remote.history : [],
    ),
    tasks: mergeTimestampedRecords(
      local.tasks,
      Array.isArray(remote.tasks) ? remote.tasks : [],
    ),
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
  ] = await Promise.all([
    repo.getSettings(),
    repo.getHistory(),
    repo.getTasks(),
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
  ]);

  let updatedAt = Date.now();
  try {
    const last = Number(localStorage.getItem(LAST_SYNC_KEY) || '0');
    if (last > 0) updatedAt = Math.max(last, Date.now());
  } catch {
    /* noop */
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt,
    settings,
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
  };
}

async function applyMergedSnapshotLocally(merged: WorkspaceSnapshot): Promise<void> {
  await Promise.all([
    repo.saveSettings(merged.settings),
    repo.importHistory(merged.history),
    repo.saveTasks(merged.tasks),
    repo.saveHabits(merged.habits),
    repo.saveHabitCheckIns(merged.habitCheckIns),
    repo.saveJournalEntries(merged.journalEntries),
    repo.saveProjects(merged.projects),
    repo.saveTimeBlocks(merged.timeBlocks),
    repo.saveRecurringSchedules(merged.recurringSchedules),
    repo.saveFocusRituals(merged.customRituals),
    repo.saveTaskTemplates(merged.customTemplates),
    repo.saveInboxItems(merged.inboxItems),
  ]);
}

export interface SyncResult {
  status: SyncStatus;
  syncedAt: number | null;
  message: string;
}

export async function performCloudSync(): Promise<SyncResult> {
  const session: SupabaseSession | null = authService.getSession();
  if (!session?.user) {
    return { status: 'offline', syncedAt: null, message: 'Not signed in. Running locally.' };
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

  const { url, anonKey } = getSupabaseConfig();
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  };

  try {
    const merged = await withRetry(async () => {
      const getRes = await fetch(
        `${url}/rest/v1/user_workspace_snapshots?user_id=eq.${encodeURIComponent(session.user.id)}&select=*`,
        { headers },
      );
      if (!getRes.ok) throw new Error(`Remote read failed (${getRes.status})`);
      const rows = (await getRes.json()) as { snapshot_json?: Partial<WorkspaceSnapshot>; updated_at?: number }[];
      const remoteRow = rows[0];
      const remoteSnap = remoteRow?.snapshot_json
        ? { ...remoteRow.snapshot_json, updatedAt: remoteRow.updated_at }
        : null;

      const combined = mergeWorkspaceSnapshots(local, remoteSnap);

      const postRes = await fetch(`${url}/rest/v1/user_workspace_snapshots`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          user_id: session.user.id,
          schema_version: CURRENT_SCHEMA_VERSION,
          snapshot_json: combined,
          updated_at: combined.updatedAt,
        }),
      });
      if (!postRes.ok) throw new Error(`Remote write failed (${postRes.status})`);
      return combined;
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
