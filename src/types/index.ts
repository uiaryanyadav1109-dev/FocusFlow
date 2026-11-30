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
  completedAt?: number;
  tag?: Tag;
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
