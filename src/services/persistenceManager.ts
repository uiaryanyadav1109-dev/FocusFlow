import type { SyncStatus } from '../types';

export type SaveState = 'idle' | 'saving' | 'saved' | 'offline-saved' | 'syncing' | 'error';

export interface SaveStatusSnapshot {
  state: SaveState;
  lastSavedAt: number | null;
  lastSyncedAt: number | null;
  pendingSync: boolean;
  retryCount: number;
  errorMessage: string | null;
}

export interface SyncExecutorResult {
  status: SyncStatus;
  syncedAt: number | null;
  message: string;
}

const PENDING_SYNC_KEY = 'focusflow_sync_pending';
const LAST_SYNC_KEY = 'focusflow_last_sync_at';
const LOCAL_DIRTY_KEY = 'focusflow_local_dirty_at';
const ACTIVE_ACCOUNT_KEY = 'focusflow_active_account_id';
const MAX_RETRY_ATTEMPTS = 3;

function readStorageNumber(key: string): number | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function readStorageString(key: string): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageString(key: string, value: string | null) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* ignore quota/private-mode errors for status metadata */
  }
}

function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

class PersistenceManager {
  private snapshot: SaveStatusSnapshot = {
    state: isNavigatorOffline() ? 'offline-saved' : 'idle',
    lastSavedAt: null,
    lastSyncedAt: readStorageNumber(LAST_SYNC_KEY),
    pendingSync: readStorageString(PENDING_SYNC_KEY) === '1',
    retryCount: 0,
    errorMessage: null,
  };

  private activeSaves = 0;
  private listeners = new Set<(snap: SaveStatusSnapshot) => void>();
  private syncExecutor: (() => Promise<SyncExecutorResult>) | null = null;
  private isAuthenticatedFn: (() => boolean) | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlightSync: Promise<SyncExecutorResult> | null = null;
  private lifecycleAttached = false;
  private hydratingRemote = false;

  isHydratingRemote(): boolean {
    return this.hydratingRemote;
  }

  async runRemoteHydration<T>(fn: () => Promise<T>): Promise<T> {
    this.hydratingRemote = true;
    try {
      return await fn();
    } finally {
      this.hydratingRemote = false;
    }
  }

  getSnapshot(): SaveStatusSnapshot {
    return { ...this.snapshot };
  }

  subscribe(cb: (snap: SaveStatusSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => this.listeners.delete(cb);
  }

  private update(patch: Partial<SaveStatusSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    const copy = this.getSnapshot();
    this.listeners.forEach((cb) => cb(copy));
  }

  registerSyncHandlers(handlers: {
    executeSync: () => Promise<SyncExecutorResult>;
    isAuthenticated: () => boolean;
  }) {
    this.syncExecutor = handlers.executeSync;
    this.isAuthenticatedFn = handlers.isAuthenticated;
  }

  getActiveAccountId(): string | null {
    return readStorageString(ACTIVE_ACCOUNT_KEY);
  }

  setActiveAccountId(accountId: string | null) {
    writeStorageString(ACTIVE_ACCOUNT_KEY, accountId);
  }

  getLocalDirtyAt(): number | null {
    return readStorageNumber(LOCAL_DIRTY_KEY);
  }

  clearSyncMetadata() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.debounceTimer = null;
    this.retryTimer = null;
    writeStorageString(PENDING_SYNC_KEY, null);
    writeStorageString(LAST_SYNC_KEY, null);
    writeStorageString(LOCAL_DIRTY_KEY, null);
    this.update({
      state: isNavigatorOffline() ? 'offline-saved' : 'idle',
      lastSyncedAt: null,
      pendingSync: false,
      retryCount: 0,
      errorMessage: null,
    });
  }

  /**
   * Tracks an async local persistence operation and updates the Save Status indicator
   * only after the write resolves.
   */
  async trackLocalSave<T>(
    key: string,
    operation: () => Promise<T>,
    options: { critical?: boolean; skipSync?: boolean } = {},
  ): Promise<T> {
    this.activeSaves += 1;
    this.update({ state: 'saving', errorMessage: null });

    try {
      const result = await operation();
      this.activeSaves = Math.max(0, this.activeSaves - 1);
      const now = Date.now();
      writeStorageString(LOCAL_DIRTY_KEY, String(now));

      const authed = Boolean(this.isAuthenticatedFn?.()) && !this.hydratingRemote;
      const shouldQueueSync = authed && !options.skipSync;
      if (shouldQueueSync) {
        writeStorageString(PENDING_SYNC_KEY, '1');
      }

      if (this.activeSaves === 0) {
        this.update({
          state: isNavigatorOffline() ? 'offline-saved' : 'saved',
          lastSavedAt: now,
          pendingSync: shouldQueueSync ? true : this.snapshot.pendingSync,
          errorMessage: null,
        });
      } else {
        this.update({ lastSavedAt: now });
      }

      if (shouldQueueSync) {
        this.scheduleSync(options.critical ? 300 : 1500);
      }

      return result;
    } catch (err) {
      this.activeSaves = Math.max(0, this.activeSaves - 1);
      const msg =
        err instanceof Error ? err.message : `Failed to save ${key} locally.`;
      this.update({
        state: 'error',
        errorMessage: msg,
      });
      throw err;
    }
  }

  /**
   * Notifies the persistence system about synchronous localStorage preference saves
   * (e.g., dashboard layout customization).
   */
  notifySyncPreferenceSaved(options: { critical?: boolean } = {}) {
    const now = Date.now();
    writeStorageString(LOCAL_DIRTY_KEY, String(now));
    const authed = Boolean(this.isAuthenticatedFn?.());
    if (authed) {
      writeStorageString(PENDING_SYNC_KEY, '1');
    }
    this.update({
      state: isNavigatorOffline() ? 'offline-saved' : 'saved',
      lastSavedAt: now,
      pendingSync: authed ? true : this.snapshot.pendingSync,
      errorMessage: null,
    });
    if (authed) {
      this.scheduleSync(options.critical ? 300 : 1200);
    }
  }

  scheduleSync(delayMs = 1500) {
    if (!this.syncExecutor || !this.isAuthenticatedFn?.()) return;
    if (isNavigatorOffline()) {
      writeStorageString(PENDING_SYNC_KEY, '1');
      this.update({ state: 'offline-saved', pendingSync: true });
      return;
    }
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.triggerSyncNow();
    }, delayMs);
  }

  async triggerSyncNow(): Promise<SyncExecutorResult> {
    if (!this.syncExecutor) {
      return { status: 'offline', syncedAt: null, message: 'Sync handler not registered.' };
    }
    if (!this.isAuthenticatedFn?.()) {
      return {
        status: 'offline',
        syncedAt: this.snapshot.lastSyncedAt,
        message: 'Not signed in. Saved locally.',
      };
    }
    if (isNavigatorOffline()) {
      writeStorageString(PENDING_SYNC_KEY, '1');
      this.update({ state: 'offline-saved', pendingSync: true });
      return {
        status: 'offline',
        syncedAt: this.snapshot.lastSyncedAt,
        message: 'Offline — changes saved locally.',
      };
    }

    if (this.inFlightSync) {
      return this.inFlightSync;
    }

    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    this.update({ state: 'syncing', errorMessage: null });

    this.inFlightSync = (async () => {
      try {
        const res = await this.syncExecutor!();
        if (res.status === 'synced') {
          writeStorageString(PENDING_SYNC_KEY, null);
          if (res.syncedAt) writeStorageString(LAST_SYNC_KEY, String(res.syncedAt));
          this.update({
            state: 'saved',
            lastSyncedAt: res.syncedAt ?? Date.now(),
            pendingSync: false,
            retryCount: 0,
            errorMessage: null,
          });
        } else if (res.status === 'offline') {
          writeStorageString(PENDING_SYNC_KEY, '1');
          this.update({
            state: 'offline-saved',
            pendingSync: true,
          });
        } else {
          this.handleSyncFailure(res.message);
        }
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to sync changes.';
        this.handleSyncFailure(msg);
        return {
          status: 'error',
          syncedAt: this.snapshot.lastSyncedAt,
          message: msg,
        };
      } finally {
        this.inFlightSync = null;
      }
    })();

    return this.inFlightSync;
  }

  private handleSyncFailure(errorMessage: string) {
    const nextRetry = this.snapshot.retryCount + 1;
    writeStorageString(PENDING_SYNC_KEY, '1');
    this.update({
      state: 'error',
      pendingSync: true,
      retryCount: nextRetry,
      errorMessage,
    });

    if (nextRetry <= MAX_RETRY_ATTEMPTS && !isNavigatorOffline()) {
      const backoffMs = 1500 * Math.pow(2, nextRetry - 1);
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        void this.triggerSyncNow();
      }, backoffMs);
    }
  }

  attachLifecycleListeners() {
    if (this.lifecycleAttached || typeof window === 'undefined') return;
    this.lifecycleAttached = true;

    window.addEventListener('online', () => {
      if (this.isAuthenticatedFn?.() && (this.snapshot.pendingSync || readStorageString(PENDING_SYNC_KEY) === '1')) {
        void this.triggerSyncNow();
      } else {
        this.update({
          state: this.snapshot.lastSavedAt ? 'saved' : 'idle',
        });
      }
    });

    window.addEventListener('offline', () => {
      this.update({ state: 'offline-saved' });
    });

    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        !isNavigatorOffline() &&
        this.isAuthenticatedFn?.() &&
        (this.snapshot.pendingSync || readStorageString(PENDING_SYNC_KEY) === '1')
      ) {
        this.scheduleSync(300);
      }
    });
  }
}

export const persistenceManager = new PersistenceManager();
