export const TAGS = ['Study', 'Deep Work', 'Writing', 'Research', 'Admin'] as const;
export type Tag = (typeof TAGS)[number];

export type Sensitivity = 'gentle' | 'moderate' | 'strict';

export const CATEGORIES = ['Social Media', 'Entertainment', 'News', 'Custom'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Rule {
  domain: string;
  category: Category;
  enabled: boolean;
}

export interface Settings {
  rules: Rule[];
  whitelistMinutes: 5 | 10;
  defaultSensitivity: Sensitivity;
  strictCooldownSec: number;
  notifications: boolean;
  dailyGoalMinutes: number;
}

export type SessionStatus = 'active' | 'paused' | 'break' | 'reflect';
export type FocusMode = 'pomodoro' | 'flow' | 'sprint' | 'ultradian' | 'custom';

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface Session {
  id: string;
  goal: string;
  tag: Tag;
  sensitivity: Sensitivity;
  mode?: FocusMode;
  plannedMs: number;
  startedAt: number;
  status: SessionStatus;
  /** Wall-clock end time; only meaningful while status === 'active'. */
  endsAt: number;
  /** Time left while paused / on break; 0 in reflect. */
  remainingMs: number;
  breakEndsAt: number;
  nudgesShown: number;
  nudgesHeeded: number;
  savedMs: number;
  whitelist: { domain: string; until: number }[];
  lastNudge: Record<string, number>;
  tasks?: TaskItem[];
  scratchpad?: string;
}

export interface SessionRecord {
  id: string;
  goal: string;
  tag: Tag;
  sensitivity: Sensitivity;
  mode?: FocusMode;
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
}

export type NudgeChoice = 'back' | 'relevant' | 'break';

export interface NudgePayload {
  domain: string;
  goal: string;
  sensitivity: Sensitivity;
  strictCooldownSec: number;
  whitelistMinutes: number;
}

export type CheckResult =
  | { show: true; payload: NudgePayload }
  | {
      show: false;
      reason: 'no-session' | 'not-active' | 'not-watched' | 'whitelisted' | 'cooldown';
      until?: number;
    };

export type Msg =
  | { type: 'START'; goal: string; tag: Tag; minutes: number; sensitivity: Sensitivity; mode?: FocusMode; tasks?: TaskItem[] }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'BREAK' }
  | { type: 'COMPLETE' }
  | { type: 'END'; finished: boolean }
  | { type: 'CHECK'; hostname: string; simulate?: boolean }
  | { type: 'CHOICE'; choice: NudgeChoice; domain: string }
  | { type: 'RECONCILE' }
  | { type: 'UPDATE_TASKS'; tasks: TaskItem[] }
  | { type: 'UPDATE_SCRATCHPAD'; text: string };

export type Reply = { ok: true; result?: CheckResult } | { ok: false; error: string };
