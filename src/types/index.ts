export const CURRENT_SCHEMA_VERSION = 2;

export const TAGS = ['Study', 'Deep Work', 'Writing', 'Research', 'Admin'] as const;
export type Tag = (typeof TAGS)[number];

export type Sensitivity = 'gentle' | 'moderate' | 'strict';

export const CATEGORIES = ['Social Media', 'Entertainment', 'News', 'Shopping', 'Gaming', 'Custom'] as const;
export type Category = (typeof CATEGORIES)[number];

export type BlockingAction = 'block' | 'nudge' | 'allow';

export interface ScheduleWindow {
  enabled: boolean;
  startHour: number; // 0 - 23
  endHour: number;   // 0 - 23
  days: number[];    // 0 = Sun, 1 = Mon...
}

export interface Rule {
  domain: string;
  category: Category;
  enabled: boolean;
  action?: BlockingAction;
  note?: string;
  schedule?: ScheduleWindow;
}

export interface CustomRulePack {
  id: string;
  name: string;
  domains: string[];
}

export interface FocusProfile {
  id: string;
  name: string;
  description: string;
  duration: number; // minutes
  breakDuration: number; // minutes
  sensitivity: Sensitivity;
  tag: Tag;
  soundPreset?: string;
  zenModeDefault?: boolean;
}

export interface PlannedTask {
  id: string;
  title: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  completed: boolean;
  scheduledTime?: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  suggestedFocusMinutes?: number;
}

export interface NotificationPreferences {
  enabled: boolean;
  sessionStart: boolean;
  sessionComplete: boolean;
  breakStart: boolean;
  breakComplete: boolean;
  dailyGoalReached: boolean;
  streakMilestone: boolean;
  soundEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: number;
  quietHoursEnd: number;
}

export interface AccessibilitySettings {
  reducedMotion: boolean;
  highContrast: boolean;
  fontScale: 'normal' | 'large' | 'xlarge';
}

export interface GreetingPreferences {
  personalizedEnabled: boolean;
  activityMessagesEnabled: boolean;
  animationsEnabled: boolean;
  tone: 'concise' | 'motivational';
  preferredDisplayName?: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  bio?: string;
  createdAt?: string;
  lastLoginAt?: string;
  onboardingCompleted: boolean;
  productivityGoals: string[];
  timeFormat?: '12h' | '24h';
  dateFormat?: 'long' | 'short' | 'iso';
}

export interface Settings {
  schemaVersion?: number;
  rules: Rule[];
  whitelistMinutes: 5 | 10;
  defaultSensitivity: Sensitivity;
  strictCooldownSec: number;
  dailyGoalMinutes: number;
  theme: 'dark' | 'light' | 'system';
  defaultFocusDuration: number;
  defaultBreakDuration: number;
  autoStartBreak: boolean;
  autoStartNextSession: boolean;
  masterBlockingEnabled?: boolean;
  schedule?: ScheduleWindow;
  emergencyOverrideUntil?: number;
  customPacks?: CustomRulePack[];
  profiles?: FocusProfile[];
  plannedTasks?: PlannedTask[];
  googleCalendarConnected?: boolean;
  notifications: boolean;
  notificationPreferences: NotificationPreferences;
  accessibility: AccessibilitySettings;
  soundEnabled: boolean;
  gamificationEnabled?: boolean;
  accentColor?: 'emerald' | 'indigo' | 'amber' | 'rose';
  layoutDensity?: 'comfortable' | 'compact';
  customCursorEnabled?: boolean;
  defaultTaskPriority?: TaskPriority;
  defaultTaskSort?: 'priority' | 'dueDate' | 'created';
  defaultTaskView?: 'list' | 'kanban';
  defaultSoundPreset?: 'none' | 'rain' | 'brown_noise' | 'lofi_chime';
  defaultVolume?: number;
  recordDistractionsOptIn?: boolean;
  longBreakDuration?: number;
  sessionsBeforeLongBreak?: number;
  preferredTimerMode?: FocusMode;
  productivityGoals?: string[];
  timeFormat?: '12h' | '24h';
  dateFormat?: 'long' | 'short' | 'iso';
  greetingPreferences?: GreetingPreferences;
  onboardingCompleted?: boolean;
}

export type SessionStatus = 'active' | 'paused' | 'break' | 'reflect';
export type FocusMode = 'pomodoro' | 'flow' | 'sprint' | 'ultradian' | 'custom';

export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskStatus = 'todo' | 'in-progress' | 'completed';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority?: TaskPriority;
  description?: string;
  dueDate?: string; // YYYY-MM-DD
  estimatedMinutes?: number;
  actualMinutes?: number;
  subtasks?: Subtask[];
  status?: TaskStatus;
  createdAt?: number;
  updatedAt?: number;
  completedAt?: number;
  tag?: Tag;
  project?: string;
  isTodaysFocus?: boolean;
  plannerOrder?: number;
  recurrenceSeriesId?: string;
  occurrenceDate?: string; // YYYY-MM-DD
}

export interface TrashedTaskItem extends TaskItem {
  deletedAt: number;
  ownerId?: string;
}

export type CaptureType = 'task' | 'idea' | 'note' | 'reminder' | 'distraction';

export interface InboxItem {
  id: string;
  text: string;
  type: CaptureType;
  priority?: TaskPriority;
  category?: Tag;
  dueDate?: string;
  project?: string;
  createdAt: number;
  archived?: boolean;
  convertedTaskId?: string;
}

export type RecurrenceFrequency = 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'custom';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number; // e.g., every 1 week, every 3 days
  daysOfWeek?: number[]; // 0 = Sun .. 6 = Sat
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  paused?: boolean;
}

export interface RecurringSchedule {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  estimatedMinutes: number;
  tag: Tag;
  subtasks?: Subtask[];
  rule: RecurrenceRule;
  lastGeneratedDate?: string;
  createdAt: number;
}

export interface TaskTemplate {
  id: string;
  name: string;
  description?: string;
  priority: TaskPriority;
  estimatedMinutes: number;
  suggestedFocusMinutes: number;
  tag: Tag;
  subtasks: string[];
  isBuiltIn?: boolean;
}

export type RecoveryActionType =
  | 'resume'
  | 'reset-2m'
  | 'recovery-5m'
  | 'switch-task'
  | 'break'
  | 'note-only';

export type DistractionCategory =
  | 'Social Media'
  | 'Notifications'
  | 'Browsing'
  | 'Environment'
  | 'Fatigue'
  | 'Multitasking'
  | 'Other';

export interface RecoveryEvent {
  id: string;
  timestamp: number;
  sessionId: string;
  sessionGoal: string;
  trigger: 'manual' | 'extended-pause' | 'early-exit';
  action: RecoveryActionType;
  category?: DistractionCategory;
  durationMinutes?: number;
  taskId?: string;
  distractionNote?: string;
  resumedSuccessfully: boolean;
}

export interface CoachFeedback {
  id: string;
  recommendationId: string;
  helpful: boolean;
  timestamp: number;
}

export type ChallengePeriod = 'daily' | 'weekly';
export type ChallengeMetric = 'sessions' | 'minutes' | 'tasks' | 'days' | 'breaks';

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  period: ChallengePeriod;
  metric: ChallengeMetric;
  target: number;
  xpReward: number;
  isCustom?: boolean;
}

export interface ClaimedChallengeReward {
  claimKey: string; // e.g., `${challengeId}:${periodKey}`
  challengeId: string;
  title: string;
  xpAwarded: number;
  claimedAt: number;
}

export type HabitFrequency = 'daily' | 'weekly' | 'custom';
export type HabitTargetPeriod = 'daily' | 'weekly' | 'monthly';

export interface HabitItem {
  id: string;
  title: string;
  category: string;
  frequency: HabitFrequency;
  targetPeriod: HabitTargetPeriod;
  targetCount: number;
  reminderTime?: string; // HH:mm
  notes?: string;
  linkedTaskId?: string;
  linkedTag?: Tag;
  paused?: boolean;
  archived?: boolean;
  createdAt: number;
}

export interface HabitCheckIn {
  id: string;
  habitId: string;
  dateKey: string; // YYYY-MM-DD local
  count: number;
  note?: string;
  timestamp: number;
}

export type JournalEntryType = 'session' | 'daily' | 'weekly' | 'freeform';

export interface JournalPrompts {
  workedOn?: string;
  wentWell?: string;
  distracted?: string;
  learned?: string;
  nextStep?: string;
}

export interface JournalEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD local
  title: string;
  content: string;
  type: JournalEntryType;
  mood?: 1 | 2 | 3 | 4 | 5;
  energy?: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  favorite?: boolean;
  linkedSessionId?: string;
  linkedTaskId?: string;
  linkedHabitId?: string;
  prompts?: JournalPrompts;
  createdAt: number;
  updatedAt: number;
}

export type AppNotificationCategory =
  | 'session'
  | 'break'
  | 'deadline'
  | 'planning'
  | 'habit'
  | 'weekly'
  | 'milestone'
  | 'achievement'
  | 'schedule';

export interface AppNotification {
  id: string;
  category: AppNotificationCategory;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  dedupeKey?: string;
  targetRoute?: string;
}

export type WorkspaceCategory = 'College' | 'Personal' | 'Projects' | 'Career' | 'Learning';

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  description?: string;
  workspace: WorkspaceCategory;
  color: string;
  deadline?: string; // YYYY-MM-DD
  priority: TaskPriority;
  status: 'active' | 'completed' | 'archived';
  milestones: ProjectMilestone[];
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

export interface ExternalCalendarEvent {
  id: string;
  calendarId: string;
  title: string;
  startTime: number;
  endTime: number;
  allDay?: boolean;
}

export type TimeBlockStatus = 'scheduled' | 'completed' | 'skipped' | 'rescheduled';

export interface TimeBlock {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startMinute: number; // minutes from midnight (0..1439)
  durationMinutes: number;
  tag: Tag;
  priority: TaskPriority;
  taskId?: string;
  status: TimeBlockStatus;
  recurrence?: 'none' | 'daily' | 'weekdays' | 'weekly';
  notes?: string;
}

export interface WeeklyReview {
  id: string;
  weekStartDate: string; // YYYY-MM-DD (Monday)
  savedAt: number;
  wentWell: string;
  distractions: string;
  toImprove: string;
  nextWeekGoal: string;
  weeklyGoalMinutes: number;
  topPriorities: string[];
}

export interface FocusRitual {
  id: string;
  name: string;
  description: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  tag: Tag;
  sensitivity: Sensitivity;
  zenMode: boolean;
  fullscreen: boolean;
  ambientPresetId?: string; // 'none' or MIX_PRESETS id
  notificationsEnabled: boolean;
  checklist: string[];
  defaultIntention?: string;
  isBuiltIn?: boolean;
  isDefault?: boolean;
}

export interface RitualCompletion {
  id: string;
  ritualId: string;
  ritualName: string;
  completedAt: number;
  intention?: string;
}

export interface XPTransaction {
  id: string;
  timestamp: number;
  amount: number;
  reason: string;
  sourceSessionId?: string;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}


export interface ScratchpadItem {
  id: string;
  text: string;
  handled: boolean;
  createdAt: number;
}

export interface Session {
  id: string;
  goal: string;
  tag: Tag;
  sensitivity: Sensitivity;
  mode?: FocusMode;
  profileId?: string;
  plannedMs: number;
  startedAt: number;
  updatedAt?: number;
  status: SessionStatus;
  endsAt: number;
  remainingMs: number;
  breakEndsAt: number;
  nudgesShown: number;
  nudgesHeeded: number;
  savedMs: number;
  whitelist: { domain: string; until: number }[];
  lastNudge: Record<string, number>;
  tasks?: TaskItem[];
  scratchpad?: string;
  scratchpadItems?: ScratchpadItem[];
  sessionBlockedDomains?: string[];
  finalizedAt?: number;
}

export interface SessionRecord {
  id: string;
  goal: string;
  tag: Tag;
  sensitivity: Sensitivity;
  mode?: FocusMode;
  profileId?: string;
  startedAt: number;
  endedAt: number;
  plannedMs: number;
  focusedMs: number;
  completed: boolean;
  nudgesShown: number;
  nudgesHeeded: number;
  savedMs: number;
  tasks?: TaskItem[];
  scratchpad?: string;
  scratchpadItems?: ScratchpadItem[];
  notes?: string;
}

export type NudgeChoice = 'back' | 'relevant' | 'break' | 'override';

export interface NudgePayload {
  domain: string;
  goal: string;
  sensitivity: Sensitivity;
  strictCooldownSec: number;
  whitelistMinutes: number;
  action?: BlockingAction;
}

export type CheckResult =
  | { show: true; payload: NudgePayload }
  | {
      show: false;
      reason:
        | 'no-session'
        | 'not-active'
        | 'not-watched'
        | 'whitelisted'
        | 'cooldown'
        | 'master-disabled'
        | 'emergency-override'
        | 'out-of-schedule'
        | 'rule-disabled'
        | 'allowed-action';
      until?: number;
    };

export interface BackupPayload {
  version: number;
  exportedAt: string;
  app: 'FocusFlow';
  settings: Settings;
  history: SessionRecord[];
  tasks?: TaskItem[];
  customMixes?: unknown[];
}

export type Msg =
  | { type: 'START'; goal: string; tag: Tag; minutes: number; sensitivity: Sensitivity; mode?: FocusMode; profileId?: string; tasks?: TaskItem[]; sessionBlockedDomains?: string[] }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RESET' }
  | { type: 'CANCEL' }
  | { type: 'BREAK'; minutes?: number }
  | { type: 'EXTEND_BREAK'; minutes: number }
  | { type: 'SKIP_BREAK' }
  | { type: 'COMPLETE' }
  | { type: 'END'; finished: boolean }
  | { type: 'CHECK'; hostname: string; simulate?: boolean }
  | { type: 'CHOICE'; choice: NudgeChoice; domain: string }
  | { type: 'RECONCILE' }
  | { type: 'UPDATE_TASKS'; tasks: TaskItem[] }
  | { type: 'UPDATE_SCRATCHPAD'; text: string }
  | { type: 'UPDATE_SCRATCHPAD_ITEMS'; items: ScratchpadItem[] }
  | { type: 'TOGGLE_MASTER_BLOCKING'; enabled: boolean }
  | { type: 'SET_EMERGENCY_OVERRIDE'; minutes: number }
  | { type: 'CLEAR_EMERGENCY_OVERRIDE' }
  | { type: 'ADD_WHITELIST_EXCEPTION'; domain: string; minutes: number }
  | { type: 'NOTIFY'; title: string; body: string; eventType?: keyof NotificationPreferences };

export type Reply = { ok: true; result?: CheckResult } | { ok: false; error: string };
