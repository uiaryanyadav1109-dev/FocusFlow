import { getKV } from './storage';
import { DEFAULT_RULES } from '../utils/domains';
import { makeMockHistory } from '../utils/mock';
import {
  CURRENT_SCHEMA_VERSION,
  type Settings,
  type Session,
  type SessionRecord,
  type BackupPayload,
  type TaskItem,
  type XPTransaction,
  type UnlockedAchievement,
} from '../types';

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  rules: DEFAULT_RULES,
  whitelistMinutes: 5,
  defaultSensitivity: 'moderate',
  strictCooldownSec: 20,
  notifications: true,
  dailyGoalMinutes: 120,
  theme: 'dark',
  defaultFocusDuration: 25,
  defaultBreakDuration: 5,
  autoStartBreak: false,
  autoStartNextSession: false,
  masterBlockingEnabled: true,
  soundEnabled: true,
  notificationPreferences: {
    enabled: true,
    sessionStart: true,
    sessionComplete: true,
    breakStart: true,
    breakComplete: true,
    dailyGoalReached: true,
    streakMilestone: true,
    soundEnabled: true,
    quietHoursEnabled: false,
    quietHoursStart: 22,
    quietHoursEnd: 7,
  },
  accessibility: {
    reducedMotion: false,
    highContrast: false,
    fontScale: 'normal',
  },
};

const WATCHED_KEYS = ['session', 'settings', 'history', 'tasks', 'xp_ledger', 'unlocked_achievements'];

export interface FocusRepository {
  getSession(): Promise<Session | null>;
  setSession(s: Session | null): Promise<void>;
  getHistory(): Promise<SessionRecord[]>;
  addRecord(r: SessionRecord): Promise<void>;
  importHistory(records: SessionRecord[]): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  resetSettings(): Promise<void>;
  clearHistory(): Promise<void>;
  clearAllData(): Promise<void>;
  getTasks(): Promise<TaskItem[]>;
  saveTasks(tasks: TaskItem[]): Promise<void>;
  getXPTransactions(): Promise<XPTransaction[]>;
  recordXPTransaction(tx: XPTransaction): Promise<void>;
  getUnlockedAchievements(): Promise<UnlockedAchievement[]>;
  recordUnlockedAchievement(achievementId: string): Promise<void>;
  createBackup(): Promise<BackupPayload>;
  restoreBackup(backup: unknown): Promise<{ success: boolean; error?: string; restoredCount?: number }>;
  seedSampleData(): Promise<void>;
  clearSampleData(): Promise<void>;
  subscribe(cb: () => void): () => void;
}

export class LocalRepository implements FocusRepository {
  async getSession(): Promise<Session | null> {
    const s = await getKV().get<Session>('session');
    return s ?? null;
  }

  async setSession(s: Session | null): Promise<void> {
    if (s) await getKV().set('session', s);
    else await getKV().remove('session');
  }

  async getHistory(): Promise<SessionRecord[]> {
    return (await getKV().get<SessionRecord[]>('history')) ?? [];
  }

  async addRecord(r: SessionRecord): Promise<void> {
    const h = await this.getHistory();
    // Validate record before saving
    if (!r.id || !r.goal) return;
    h.push(r);
    await getKV().set('history', h.slice(-1000));
  }

  async importHistory(records: SessionRecord[]): Promise<void> {
    const current = await this.getHistory();
    const existingIds = new Set(current.map((r) => r.id));
    const validNew = records.filter((r) => r && r.id && !existingIds.has(r.id));
    const combined = [...current, ...validNew].slice(-1000);
    await getKV().set('history', combined);
  }

  async getSettings(): Promise<Settings> {
    const raw = await getKV().get<Partial<Settings>>('settings');
    if (!raw) return { ...DEFAULT_SETTINGS };

    // Schema migration V1 -> V2
    if (!raw.schemaVersion || raw.schemaVersion < CURRENT_SCHEMA_VERSION) {
      const migrated: Settings = {
        ...DEFAULT_SETTINGS,
        ...raw,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        notificationPreferences: {
          ...DEFAULT_SETTINGS.notificationPreferences,
          ...(raw.notificationPreferences || {}),
        },
        accessibility: {
          ...DEFAULT_SETTINGS.accessibility,
          ...(raw.accessibility || {}),
        },
      };
      await this.saveSettings(migrated);
      return migrated;
    }

    return {
      ...DEFAULT_SETTINGS,
      ...raw,
      notificationPreferences: {
        ...DEFAULT_SETTINGS.notificationPreferences,
        ...(raw.notificationPreferences || {}),
      },
      accessibility: {
        ...DEFAULT_SETTINGS.accessibility,
        ...(raw.accessibility || {}),
      },
    };
  }

  async saveSettings(s: Settings): Promise<void> {
    await getKV().set('settings', { ...s, schemaVersion: CURRENT_SCHEMA_VERSION });
  }

  async resetSettings(): Promise<void> {
    await getKV().set('settings', { ...DEFAULT_SETTINGS });
  }

  async clearHistory(): Promise<void> {
    await getKV().set('history', []);
  }

  async clearAllData(): Promise<void> {
    await getKV().remove('session');
    await getKV().set('history', []);
    await getKV().set('tasks', []);
    await getKV().set('xp_ledger', []);
    await getKV().set('unlocked_achievements', []);
    await getKV().set('settings', { ...DEFAULT_SETTINGS });
  }

  async getTasks(): Promise<TaskItem[]> {
    return (await getKV().get<TaskItem[]>('tasks')) ?? [];
  }

  async saveTasks(tasks: TaskItem[]): Promise<void> {
    await getKV().set('tasks', tasks);
  }

  async getXPTransactions(): Promise<XPTransaction[]> {
    return (await getKV().get<XPTransaction[]>('xp_ledger')) ?? [];
  }

  async recordXPTransaction(tx: XPTransaction): Promise<void> {
    const list = await this.getXPTransactions();
    // Prevent duplicate transaction IDs
    if (list.some((existing) => existing.id === tx.id)) return;
    list.push(tx);
    await getKV().set('xp_ledger', list.slice(-2000));
  }

  async getUnlockedAchievements(): Promise<UnlockedAchievement[]> {
    return (await getKV().get<UnlockedAchievement[]>('unlocked_achievements')) ?? [];
  }

  async recordUnlockedAchievement(achievementId: string): Promise<void> {
    const list = await this.getUnlockedAchievements();
    if (list.some((u) => u.id === achievementId)) return;
    list.push({ id: achievementId, unlockedAt: Date.now() });
    await getKV().set('unlocked_achievements', list);
  }

  async createBackup(): Promise<BackupPayload> {
    const [settings, history, tasks] = await Promise.all([
      this.getSettings(),
      this.getHistory(),
      this.getTasks(),
    ]);
    return {
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      app: 'FocusFlow',
      settings,
      history,
      tasks,
    };
  }

  async restoreBackup(backup: unknown): Promise<{ success: boolean; error?: string; restoredCount?: number }> {
    if (!backup || typeof backup !== 'object') {
      return { success: false, error: 'Malformed backup file: expected a JSON object.' };
    }

    const b = backup as Partial<BackupPayload>;
    if (b.app !== 'FocusFlow') {
      return { success: false, error: 'Unrecognized backup file: not a FocusFlow backup.' };
    }

    if (!Array.isArray(b.history)) {
      return { success: false, error: 'Backup does not contain valid history records.' };
    }

    try {
      // Validate and sanitize history records
      const validRecords: SessionRecord[] = b.history.filter(
        (r) => r && typeof r.id === 'string' && typeof r.goal === 'string' && typeof r.focusedMs === 'number',
      );

      // Restore settings if present
      if (b.settings && typeof b.settings === 'object') {
        const mergedSettings: Settings = {
          ...DEFAULT_SETTINGS,
          ...b.settings,
          schemaVersion: CURRENT_SCHEMA_VERSION,
        };
        await this.saveSettings(mergedSettings);
      }

      // Merge history cleanly without duplicates
      await this.importHistory(validRecords);

      return { success: true, restoredCount: validRecords.length };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to restore backup.' };
    }
  }

  async seedSampleData(): Promise<void> {
    await getKV().set('history', makeMockHistory());
    await getKV().set('seeded', true);
  }

  async clearSampleData(): Promise<void> {
    const h = await this.getHistory();
    await getKV().set(
      'history',
      h.filter((r) => !r.id.startsWith('mock-')),
    );
  }

  subscribe(cb: () => void): () => void {
    return getKV().subscribe((keys) => {
      if (keys.some((k) => WATCHED_KEYS.includes(k))) cb();
    });
  }
}

export let repo: FocusRepository = new LocalRepository();

export function setRepository(next: FocusRepository) {
  repo = next;
}
