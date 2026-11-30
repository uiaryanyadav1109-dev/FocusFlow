/**
 * Tiny key-value layer. Everything stays on the user's device:
 *  - chrome.storage.local inside the extension
 *  - localStorage when the dashboard is served as a plain web app (`npm run dev`)
 *  - an in-memory map for tests
 */
export interface KV {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  subscribe(cb: (keys: string[]) => void): () => void;
}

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
    window.addEventListener('storage', (e) => {
      if (e.key?.startsWith(PREFIX)) this.emit([e.key.slice(PREFIX.length)]);
    });
  }
  private emit(keys: string[]) {
    this.listeners.forEach((l) => l(keys));
  }
  async get<T>(key: string) {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }
  async set<T>(key: string, value: T) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    this.emit([key]);
  }
  async remove(key: string) {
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
    if (typeof chrome !== 'undefined' && chrome.storage?.local) kv = new ChromeKV();
    else if (typeof localStorage !== 'undefined' && typeof window !== 'undefined') kv = new WebKV();
    else kv = new MemoryKV();
  }
  return kv;
}

export function setKV(next: KV) {
  kv = next;
}
