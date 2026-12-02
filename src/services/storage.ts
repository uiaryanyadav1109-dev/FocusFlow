/**
 * Unified Key-Value Storage Layer.
 * - IndexedDBKV: For standalone Web App / PWA with large storage quota.
 * - ChromeKV: For Chrome Extension Manifest V3 (chrome.storage.local).
 * - WebKV: LocalStorage fallback for older browsers.
 * - MemoryKV: In-memory store for fast deterministic test suites.
 */

export interface KV {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  subscribe(cb: (keys: string[]) => void): () => void;
}

/**
 * Robust, zero-dependency IndexedDB driver for standalone Web App & PWA.
 */
export class IndexedDBKV implements KV {
  private dbName = 'focusflow_db';
  private storeName = 'keyval';
  private dbPromise: Promise<IDBDatabase> | null = null;
  private listeners = new Set<(keys: string[]) => void>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel('focusflow_idb_sync');
        this.channel.onmessage = (e) => {
          if (e.data?.keys && Array.isArray(e.data.keys)) {
            this.emit(e.data.keys, false);
          }
        };
      } catch {
        /* BroadcastChannel not available */
      }
    }
  }

  private openDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    return this.dbPromise;
  }

  private emit(keys: string[], broadcast = true) {
    this.listeners.forEach((l) => l(keys));
    if (broadcast && this.channel) {
      try {
        this.channel.postMessage({ keys });
      } catch {
        /* channel closed or error */
      }
    }
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      const db = await this.openDB();
      return new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readonly');
        const store = tx.objectStore(this.storeName);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return undefined;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readwrite');
        const store = tx.objectStore(this.storeName);
        const req = store.put(value, key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      this.emit([key]);
    } catch (err) {
      recordStorageFailure(key, err);
      throw err;
    }
  }

  async remove(key: string): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readwrite');
        const store = tx.objectStore(this.storeName);
        const req = store.delete(key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      this.emit([key]);
    } catch {
      /* noop */
    }
  }

  subscribe(cb: (keys: string[]) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

/**
 * Chrome Storage driver for Manifest V3 Extension.
 */
class ChromeKV implements KV {
  async get<T>(key: string) {
    const r = await chrome.storage.local.get(key);
    return r[key] as T | undefined;
  }
  async set<T>(key: string, value: T) {
    await chrome.storage.local.set({ [key]: value });
  }
  async remove(key: string) {
    await chrome.storage.local.remove(key);
  }
  subscribe(cb: (keys: string[]) => void) {
    const fn = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local') cb(Object.keys(changes));
    };
    chrome.storage.onChanged.addListener(fn);
    return () => chrome.storage.onChanged.removeListener(fn);
  }
}

const PREFIX = 'focusflow:';

class WebKV implements KV {
  private listeners = new Set<(keys: string[]) => void>();
  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key?.startsWith(PREFIX)) this.emit([e.key.slice(PREFIX.length)]);
      });
    }
  }
  private emit(keys: string[]) {
    this.listeners.forEach((l) => l(keys));
  }
  async get<T>(key: string) {
    if (typeof localStorage === 'undefined') return undefined;
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch (err) {
      recordCorruptedKey(key, err);
      return undefined;
    }
  }
  async set<T>(key: string, value: T) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      this.emit([key]);
    } catch (err) {
      recordStorageFailure(key, err);
      throw err;
    }
  }
  async remove(key: string) {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(PREFIX + key);
    this.emit([key]);
  }
  subscribe(cb: (keys: string[]) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

export class MemoryKV implements KV {
  private data = new Map<string, unknown>();
  private listeners = new Set<(keys: string[]) => void>();
  async get<T>(key: string) {
    const v = this.data.get(key);
    return v === undefined ? undefined : (structuredClone(v) as T);
  }
  async set<T>(key: string, value: T) {
    this.data.set(key, structuredClone(value));
    this.listeners.forEach((l) => l([key]));
  }
  async remove(key: string) {
    this.data.delete(key);
    this.listeners.forEach((l) => l([key]));
  }
  subscribe(cb: (keys: string[]) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

let kv: KV | null = null;

export function getKV(): KV {
  if (!kv) {
    // 1. Chrome Extension context
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      kv = new ChromeKV();
    }
    // 2. Standalone Web App / PWA context (prefer IndexedDB)
    else if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
      kv = new IndexedDBKV();
    }
    // 3. Fallback to localStorage if available
    else if (typeof localStorage !== 'undefined' && typeof window !== 'undefined') {
      kv = new WebKV();
    }
    // 4. In-memory fallback (e.g. testing or SSR)
    else {
      kv = new MemoryKV();
    }
  }
  return kv;
}

export function setKV(next: KV) {
  kv = next;
}

export interface StorageHealthStatus {
  quotaExceeded: boolean;
  corruptedKeys: string[];
  lastError: string | null;
}

const storageHealth: StorageHealthStatus = {
  quotaExceeded: false,
  corruptedKeys: [],
  lastError: null,
};

const healthListeners = new Set<(status: StorageHealthStatus) => void>();

function notifyStorageHealth() {
  const snapshot: StorageHealthStatus = {
    quotaExceeded: storageHealth.quotaExceeded,
    corruptedKeys: [...storageHealth.corruptedKeys],
    lastError: storageHealth.lastError,
  };
  healthListeners.forEach((cb) => cb(snapshot));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('focusflow:storage-health', { detail: snapshot }));
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    (typeof e.message === 'string' && e.message.toLowerCase().includes('quota'))
  );
}

export function recordStorageFailure(key: string, err: unknown) {
  if (isQuotaExceededError(err)) {
    storageHealth.quotaExceeded = true;
    storageHealth.lastError = `Storage quota exceeded while saving "${key}".`;
  } else {
    storageHealth.lastError =
      err instanceof Error ? err.message : `Failed to persist "${key}".`;
  }
  notifyStorageHealth();
}

export function recordCorruptedKey(key: string, err?: unknown) {
  if (!storageHealth.corruptedKeys.includes(key)) {
    storageHealth.corruptedKeys.push(key);
  }
  storageHealth.lastError =
    err instanceof Error
      ? `Recovered from corrupted data in "${key}": ${err.message}`
      : `Recovered from corrupted data in "${key}".`;
  notifyStorageHealth();
}

export function clearStorageHealthIssue(key?: string) {
  if (key) {
    storageHealth.corruptedKeys = storageHealth.corruptedKeys.filter((k) => k !== key);
  } else {
    storageHealth.quotaExceeded = false;
    storageHealth.corruptedKeys = [];
    storageHealth.lastError = null;
  }
  notifyStorageHealth();
}

export function getStorageHealth(): StorageHealthStatus {
  return {
    quotaExceeded: storageHealth.quotaExceeded,
    corruptedKeys: [...storageHealth.corruptedKeys],
    lastError: storageHealth.lastError,
  };
}

export function subscribeStorageHealth(cb: (status: StorageHealthStatus) => void): () => void {
  healthListeners.add(cb);
  return () => healthListeners.delete(cb);
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T, keyLabel = 'json'): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    recordCorruptedKey(keyLabel, err);
    return fallback;
  }
}

export function safeStorageSetItem(key: string, value: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    recordStorageFailure(key, err);
    return false;
  }
}
