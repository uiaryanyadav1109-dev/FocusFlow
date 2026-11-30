import { getKV } from './storage';
import { DEFAULT_RULES } from './domains';
import { makeMockHistory } from './mock';
import type { Session, SessionRecord, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  rules: DEFAULT_RULES,
  whitelistMinutes: 10,
  defaultSensitivity: 'moderate',
  strictCooldownSec: 10,
  notifications: true,
  dailyGoalMinutes: 120,
};

/**
 * Data-access boundary. The UI and engine only talk to this interface, so a
 * Supabase/PostgreSQL implementation can replace LocalRepository without touching them.
 *
 * Suggested Postgres schema for a remote implementation:
 *   create table sessions (
 *     id uuid primary key, user_id uuid references auth.users, goal text, tag text,
 *     sensitivity text, started_at timestamptz, ended_at timestamptz,
 *     planned_ms int, focused_ms int, completed boolean,
 *     nudges_shown int, nudges_heeded int, saved_ms int
 *   );
 *   create table watch_rules (user_id uuid, domain text, category text, enabled boolean,
 *     primary key (user_id, domain));
 * (Row-level security: user_id = auth.uid().)
 */
export interface FocusRepository {
  getSession(): Promise<Session | null>;
  setSession(s: Session | null): Promise<void>;
  getHistory(): Promise<SessionRecord[]>;
  addRecord(r: SessionRecord): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  clearSampleData(): Promise<void>;
  subscribe(cb: () => void): () => void;
}

const WATCHED_KEYS = ['session', 'history', 'settings', 'seeded'];

class LocalRepository implements FocusRepository {
  async getSession() {
    return (await getKV().get<Session>('session')) ?? null;
  }
  async setSession(s: Session | null) {
    if (s) await getKV().set('session', s);
    else await getKV().remove('session');
  }
  private async ensureSeeded() {
    const kv = getKV();
    if (await kv.get<boolean>('seeded')) return;
    await kv.set('history', makeMockHistory());
    await kv.set('seeded', true);
  }
  async getHistory() {
    await this.ensureSeeded();
    return (await getKV().get<SessionRecord[]>('history')) ?? [];
  }
  async addRecord(r: SessionRecord) {
    const h = await this.getHistory();
    h.push(r);
    await getKV().set('history', h.slice(-500));
  }
  async getSettings() {
    const s = await getKV().get<Partial<Settings>>('settings');
    return { ...DEFAULT_SETTINGS, ...s } as Settings;
  }
  async saveSettings(s: Settings) {
    await getKV().set('settings', s);
  }
  async clearSampleData() {
    const h = await this.getHistory();
    await getKV().set(
      'history',
      h.filter((r) => !r.id.startsWith('mock-')),
    );
  }
  subscribe(cb: () => void) {
    return getKV().subscribe((keys) => {
      if (keys.some((k) => WATCHED_KEYS.includes(k))) cb();
    });
  }
}

export let repo: FocusRepository = new LocalRepository();

export function setRepository(next: FocusRepository) {
  repo = next;
}
