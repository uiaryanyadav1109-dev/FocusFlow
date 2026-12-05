import { getKV } from './storage';
import { persistenceManager } from './persistenceManager';
import { DEFAULT_RULES } from '../utils/domains';
import { makeMockHistory } from '../utils/mock';
import {
  CURRENT_SCHEMA_VERSION,
  type Settings,
  type Session,
  type SessionRecord,
  type BackupPayload,
  type TaskItem,
  type TrashedTaskItem,
  type XPTransaction,
  type UnlockedAchievement,
  type InboxItem,
  type RecurringSchedule,
  type TaskTemplate,
  type RecoveryEvent,
  type TimeBlock,
  type WeeklyReview,
  type FocusRitual,
  type RitualCompletion,
  type CoachFeedback,
  type ChallengeItem,
  type ClaimedChallengeReward,
  type HabitItem,
  type HabitCheckIn,
  type JournalEntry,
  type AppNotification,
  type ProjectItem,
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
  accentColor: 'emerald',
  layoutDensity: 'comfortable',
  customCursorEnabled: true,
  defaultTaskPriority: 'medium',
  defaultTaskSort: 'priority',
  defaultTaskView: 'list',
  defaultSoundPreset: 'none',
  defaultVolume: 60,
  recordDistractionsOptIn: true,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  preferredTimerMode: 'pomodoro',
  productivityGoals: [],
  timeFormat: '12h',
  dateFormat: 'long',
  greetingPreferences: {
    personalizedEnabled: true,
    activityMessagesEnabled: true,
    animationsEnabled: true,
    tone: 'motivational',
    preferredDisplayName: '',
  },
  onboardingCompleted: false,
};

const WATCHED_KEYS = [
  'session',
  'settings',
  'history',
  'tasks',
  'xp_ledger',
  'unlocked_achievements',
  'favorite_quotes',
  'inbox_items',
  'recurring_schedules',
  'task_templates',
  'recovery_events',
  'time_blocks',
  'weekly_reviews',
  'focus_rituals',
  'ritual_history',
  'custom_challenges',
  'claimed_challenges',
  'coach_feedback',
  'habits',
  'habit_checkins',
  'journal_entries',
  'app_notifications',
  'shortcut_overrides',
  'projects',
];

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
  getTrashedTasks(): Promise<TrashedTaskItem[]>;
  saveTrashedTasks(items: TrashedTaskItem[]): Promise<void>;
  restoreTrashedTask(id: string): Promise<boolean>;
  permanentlyDeleteTrashedTask(id: string): Promise<void>;
  getXPTransactions(): Promise<XPTransaction[]>;
  recordXPTransaction(tx: XPTransaction): Promise<void>;
  getUnlockedAchievements(): Promise<UnlockedAchievement[]>;
  recordUnlockedAchievement(achievementId: string): Promise<void>;
  getFavoriteQuoteIds(): Promise<string[]>;
  toggleFavoriteQuote(quoteId: string): Promise<string[]>;
  getShownMilestones(): Promise<string[]>;
  markMilestoneShown(milestoneKey: string): Promise<void>;
  getInboxItems(): Promise<InboxItem[]>;
  saveInboxItems(items: InboxItem[]): Promise<void>;
  getRecurringSchedules(): Promise<RecurringSchedule[]>;
  saveRecurringSchedules(schedules: RecurringSchedule[]): Promise<void>;
  getTaskTemplates(): Promise<TaskTemplate[]>;
  saveTaskTemplates(templates: TaskTemplate[]): Promise<void>;
  getRecoveryEvents(): Promise<RecoveryEvent[]>;
  addRecoveryEvent(event: RecoveryEvent): Promise<void>;
  updateRecoveryEvent(event: RecoveryEvent): Promise<void>;
  deleteRecoveryEvent(id: string): Promise<void>;
  getTimeBlocks(): Promise<TimeBlock[]>;
  saveTimeBlocks(blocks: TimeBlock[]): Promise<void>;
  getWeeklyReviews(): Promise<WeeklyReview[]>;
  saveWeeklyReview(review: WeeklyReview): Promise<void>;
  getFocusRituals(): Promise<FocusRitual[]>;
  saveFocusRituals(rituals: FocusRitual[]): Promise<void>;
  getRitualHistory(): Promise<RitualCompletion[]>;
  addRitualCompletion(entry: RitualCompletion): Promise<void>;
  getCustomChallenges(): Promise<ChallengeItem[]>;
  saveCustomChallenges(challenges: ChallengeItem[]): Promise<void>;
  getClaimedChallengeRewards(): Promise<ClaimedChallengeReward[]>;
  claimChallengeReward(reward: ClaimedChallengeReward): Promise<boolean>;
  getCoachFeedback(): Promise<CoachFeedback[]>;
  saveCoachFeedback(feedback: CoachFeedback): Promise<void>;
  getHabits(): Promise<HabitItem[]>;
  saveHabits(habits: HabitItem[]): Promise<void>;
  getHabitCheckIns(): Promise<HabitCheckIn[]>;
  saveHabitCheckIns(checkIns: HabitCheckIn[]): Promise<void>;
  getJournalEntries(): Promise<JournalEntry[]>;
  saveJournalEntries(entries: JournalEntry[]): Promise<void>;
  getAppNotifications(): Promise<AppNotification[]>;
  saveAppNotifications(notifications: AppNotification[]): Promise<void>;
  getShortcutOverrides(): Promise<Record<string, string>>;
  saveShortcutOverrides(overrides: Record<string, string>): Promise<void>;
  getProjects(): Promise<ProjectItem[]>;
  saveProjects(projects: ProjectItem[]): Promise<void>;
  createBackup(): Promise<BackupPayload>;
  restoreBackup(backup: unknown): Promise<{ success: boolean; error?: string; restoredCount?: number }>;
  seedSampleData(): Promise<void>;
  clearSampleData(): Promise<void>;
  subscribe(cb: () => void): () => void;
}

export class LocalRepository implements FocusRepository {
  private async write<T>(key: string, value: T, critical = false): Promise<void> {
    await persistenceManager.trackLocalSave(key, () => getKV().set(key, value), { critical });
  }

  async getSession(): Promise<Session | null> {
    const s = await getKV().get<Session>('session');
    return s ?? null;
  }

  async setSession(s: Session | null): Promise<void> {
    if (s) {
      await this.write('session', s, true);
    } else {
      await persistenceManager.trackLocalSave('session', () => getKV().remove('session'), {
        critical: true,
      });
    }
  }

  async getHistory(): Promise<SessionRecord[]> {
    return (await getKV().get<SessionRecord[]>('history')) ?? [];
  }

  async addRecord(r: SessionRecord): Promise<void> {
    const h = await this.getHistory();
    // Validate and deduplicate record before saving
    if (!r.id || !r.goal) return;
    if (h.some((existing) => existing.id === r.id)) return;
    h.push(r);
    await this.write('history', h, true);
  }

  async importHistory(records: SessionRecord[]): Promise<void> {
    const current = await this.getHistory();
    const existingIds = new Set(current.map((r) => r.id));
    const validNew = records.filter((r) => r && r.id && !existingIds.has(r.id));
    const combined = [...current, ...validNew];
    await this.write('history', combined, true);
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
    await this.write('settings', { ...s, schemaVersion: CURRENT_SCHEMA_VERSION }, true);
  }

  async resetSettings(): Promise<void> {
    await this.write('settings', { ...DEFAULT_SETTINGS }, true);
  }

  async clearHistory(): Promise<void> {
    await this.write('history', [], true);
  }

  async clearAllData(): Promise<void> {
    await getKV().remove('session');
    await getKV().set('history', []);
    await getKV().set('tasks', []);
    await getKV().set('xp_ledger', []);
    await getKV().set('unlocked_achievements', []);
    await getKV().set('favorite_quotes', []);
    await getKV().set('shown_milestones', []);
    await getKV().set('inbox_items', []);
    await getKV().set('recurring_schedules', []);
    await getKV().set('task_templates', []);
    await getKV().set('recovery_events', []);
    await getKV().set('time_blocks', []);
    await getKV().set('weekly_reviews', []);
    await getKV().set('focus_rituals', []);
    await getKV().set('ritual_history', []);
    await getKV().set('custom_challenges', []);
    await getKV().set('claimed_challenges', []);
    await getKV().set('coach_feedback', []);
    await getKV().set('habits', []);
    await getKV().set('habit_checkins', []);
    await getKV().set('journal_entries', []);
    await getKV().set('app_notifications', []);
    await getKV().set('shortcut_overrides', {});
    await getKV().set('projects', []);
    await getKV().set('settings', { ...DEFAULT_SETTINGS });
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem('focusflow_dashboard_widgets');
      } catch {
        /* noop */
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('focusflow:layout-updated'));
    }
  }

  async getTasks(): Promise<TaskItem[]> {
    return (await getKV().get<TaskItem[]>('tasks')) ?? [];
  }

  async saveTasks(tasks: TaskItem[]): Promise<void> {
    if (!persistenceManager.isHydratingRemote()) {
      try {
        const prev = await this.getTasks();
        const nextIds = new Set(tasks.map((t) => t.id));
        const removedTasks = prev.filter((t) => !nextIds.has(t.id));
        if (removedTasks.length > 0) {
          const now = Date.now();
          if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem('focusflow_deleted_task_ids');
            const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
            for (const t of removedTasks) map[t.id] = now;
            localStorage.setItem('focusflow_deleted_task_ids', JSON.stringify(map));
          }
          const existingTrash = await this.getTrashedTasks();
          const trashMap = new Map<string, TrashedTaskItem>();
          for (const item of existingTrash) trashMap.set(item.id, item);
          const ownerId =
            typeof localStorage !== 'undefined'
              ? localStorage.getItem('focusflow_active_account_id') || undefined
              : undefined;
          for (const t of removedTasks) {
            trashMap.set(t.id, { ...t, deletedAt: now, ownerId });
          }
          await this.saveTrashedTasks(Array.from(trashMap.values()));
        }
      } catch {
        /* ignore tombstone/trash storage errors */
      }
    }
    await this.write('tasks', tasks, false);
  }

  async getTrashedTasks(): Promise<TrashedTaskItem[]> {
    return (await getKV().get<TrashedTaskItem[]>('trashed_tasks')) ?? [];
  }

  async saveTrashedTasks(items: TrashedTaskItem[]): Promise<void> {
    await this.write('trashed_tasks', items, false);
  }

  async restoreTrashedTask(id: string): Promise<boolean> {
    const trash = await this.getTrashedTasks();
    const target = trash.find((t) => t.id === id);
    if (!target) return false;
    const { deletedAt: _deletedAt, ownerId: _ownerId, ...taskFields } = target;
    const restored: TaskItem = { ...taskFields, updatedAt: Date.now() };
    const currentTasks = await this.getTasks();
    if (!currentTasks.some((t) => t.id === restored.id)) {
      await this.write('tasks', [restored, ...currentTasks], false);
    }
    await this.saveTrashedTasks(trash.filter((t) => t.id !== id));
    return true;
  }

  async permanentlyDeleteTrashedTask(id: string): Promise<void> {
    const trash = await this.getTrashedTasks();
    await this.saveTrashedTasks(trash.filter((t) => t.id !== id));
  }

  async getXPTransactions(): Promise<XPTransaction[]> {
    return (await getKV().get<XPTransaction[]>('xp_ledger')) ?? [];
  }

  async recordXPTransaction(tx: XPTransaction): Promise<void> {
    const list = await this.getXPTransactions();
    // Prevent duplicate transaction IDs
    if (list.some((existing) => existing.id === tx.id)) return;
    list.push(tx);
    await this.write('xp_ledger', list, true);
  }

  async getUnlockedAchievements(): Promise<UnlockedAchievement[]> {
    return (await getKV().get<UnlockedAchievement[]>('unlocked_achievements')) ?? [];
  }

  async recordUnlockedAchievement(achievementId: string): Promise<void> {
    const list = await this.getUnlockedAchievements();
    if (list.some((u) => u.id === achievementId)) return;
    list.push({ id: achievementId, unlockedAt: Date.now() });
    await this.write('unlocked_achievements', list, true);
  }

  async getFavoriteQuoteIds(): Promise<string[]> {
    return (await getKV().get<string[]>('favorite_quotes')) ?? [];
  }

  async toggleFavoriteQuote(quoteId: string): Promise<string[]> {
    const current = await this.getFavoriteQuoteIds();
    const exists = current.includes(quoteId);
    const next = exists ? current.filter((id) => id !== quoteId) : [quoteId, ...current];
    await getKV().set('favorite_quotes', next);
    return next;
  }

  async getShownMilestones(): Promise<string[]> {
    return (await getKV().get<string[]>('shown_milestones')) ?? [];
  }

  async markMilestoneShown(milestoneKey: string): Promise<void> {
    const current = await this.getShownMilestones();
    if (current.includes(milestoneKey)) return;
    await getKV().set('shown_milestones', [...current, milestoneKey].slice(-200));
  }

  async getInboxItems(): Promise<InboxItem[]> {
    return (await getKV().get<InboxItem[]>('inbox_items')) ?? [];
  }

  async saveInboxItems(items: InboxItem[]): Promise<void> {
    await getKV().set('inbox_items', items);
  }

  async getRecurringSchedules(): Promise<RecurringSchedule[]> {
    return (await getKV().get<RecurringSchedule[]>('recurring_schedules')) ?? [];
  }

  async saveRecurringSchedules(schedules: RecurringSchedule[]): Promise<void> {
    await getKV().set('recurring_schedules', schedules);
  }

  async getTaskTemplates(): Promise<TaskTemplate[]> {
    return (await getKV().get<TaskTemplate[]>('task_templates')) ?? [];
  }

  async saveTaskTemplates(templates: TaskTemplate[]): Promise<void> {
    await getKV().set('task_templates', templates);
  }

  async getRecoveryEvents(): Promise<RecoveryEvent[]> {
    return (await getKV().get<RecoveryEvent[]>('recovery_events')) ?? [];
  }

  async addRecoveryEvent(event: RecoveryEvent): Promise<void> {
    const list = await this.getRecoveryEvents();
    await getKV().set('recovery_events', [event, ...list].slice(0, 500));
  }

  async updateRecoveryEvent(event: RecoveryEvent): Promise<void> {
    const list = await this.getRecoveryEvents();
    await getKV().set(
      'recovery_events',
      list.map((e) => (e.id === event.id ? event : e)),
    );
  }

  async deleteRecoveryEvent(id: string): Promise<void> {
    const list = await this.getRecoveryEvents();
    await getKV().set(
      'recovery_events',
      list.filter((e) => e.id !== id),
    );
  }

  async getTimeBlocks(): Promise<TimeBlock[]> {
    return (await getKV().get<TimeBlock[]>('time_blocks')) ?? [];
  }

  async saveTimeBlocks(blocks: TimeBlock[]): Promise<void> {
    await getKV().set('time_blocks', blocks);
  }

  async getWeeklyReviews(): Promise<WeeklyReview[]> {
    return (await getKV().get<WeeklyReview[]>('weekly_reviews')) ?? [];
  }

  async saveWeeklyReview(review: WeeklyReview): Promise<void> {
    const list = await this.getWeeklyReviews();
    const filtered = list.filter((r) => r.weekStartDate !== review.weekStartDate);
    await getKV().set('weekly_reviews', [review, ...filtered].slice(0, 100));
  }

  async getFocusRituals(): Promise<FocusRitual[]> {
    return (await getKV().get<FocusRitual[]>('focus_rituals')) ?? [];
  }

  async saveFocusRituals(rituals: FocusRitual[]): Promise<void> {
    await getKV().set('focus_rituals', rituals);
  }

  async getRitualHistory(): Promise<RitualCompletion[]> {
    return (await getKV().get<RitualCompletion[]>('ritual_history')) ?? [];
  }

  async addRitualCompletion(entry: RitualCompletion): Promise<void> {
    const list = await this.getRitualHistory();
    await getKV().set('ritual_history', [entry, ...list].slice(0, 300));
  }

  async getCustomChallenges(): Promise<ChallengeItem[]> {
    return (await getKV().get<ChallengeItem[]>('custom_challenges')) ?? [];
  }

  async saveCustomChallenges(challenges: ChallengeItem[]): Promise<void> {
    await getKV().set('custom_challenges', challenges);
  }

  async getClaimedChallengeRewards(): Promise<ClaimedChallengeReward[]> {
    return (await getKV().get<ClaimedChallengeReward[]>('claimed_challenges')) ?? [];
  }

  async claimChallengeReward(reward: ClaimedChallengeReward): Promise<boolean> {
    const list = await this.getClaimedChallengeRewards();
    if (list.some((r) => r.claimKey === reward.claimKey)) return false;
    await getKV().set('claimed_challenges', [reward, ...list].slice(0, 500));
    return true;
  }

  async getCoachFeedback(): Promise<CoachFeedback[]> {
    return (await getKV().get<CoachFeedback[]>('coach_feedback')) ?? [];
  }

  async saveCoachFeedback(feedback: CoachFeedback): Promise<void> {
    const list = await this.getCoachFeedback();
    const filtered = list.filter((f) => f.recommendationId !== feedback.recommendationId);
    await getKV().set('coach_feedback', [feedback, ...filtered].slice(0, 200));
  }

  async getHabits(): Promise<HabitItem[]> {
    return (await getKV().get<HabitItem[]>('habits')) ?? [];
  }

  async saveHabits(habits: HabitItem[]): Promise<void> {
    await this.write('habits', habits, false);
  }

  async getHabitCheckIns(): Promise<HabitCheckIn[]> {
    return (await getKV().get<HabitCheckIn[]>('habit_checkins')) ?? [];
  }

  async saveHabitCheckIns(checkIns: HabitCheckIn[]): Promise<void> {
    await this.write('habit_checkins', checkIns, false);
  }

  async getJournalEntries(): Promise<JournalEntry[]> {
    return (await getKV().get<JournalEntry[]>('journal_entries')) ?? [];
  }

  async saveJournalEntries(entries: JournalEntry[]): Promise<void> {
    await this.write('journal_entries', entries, false);
  }

  async getAppNotifications(): Promise<AppNotification[]> {
    return (await getKV().get<AppNotification[]>('app_notifications')) ?? [];
  }

  async saveAppNotifications(notifications: AppNotification[]): Promise<void> {
    await this.write('app_notifications', notifications.slice(0, 200), false);
  }

  async getShortcutOverrides(): Promise<Record<string, string>> {
    return (await getKV().get<Record<string, string>>('shortcut_overrides')) ?? {};
  }

  async saveShortcutOverrides(overrides: Record<string, string>): Promise<void> {
    await this.write('shortcut_overrides', overrides, false);
  }

  async getProjects(): Promise<ProjectItem[]> {
    return (await getKV().get<ProjectItem[]>('projects')) ?? [];
  }

  async saveProjects(projects: ProjectItem[]): Promise<void> {
    await this.write('projects', projects, false);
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

      // Restore tasks if present
      if (Array.isArray(b.tasks)) {
        const validTasks: TaskItem[] = b.tasks.filter(
          (t): t is TaskItem => Boolean(t && typeof t.id === 'string' && typeof t.title === 'string'),
        );
        await this.saveTasks(validTasks);
      }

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
