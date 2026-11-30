import type { Session } from '../types';

export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;
export const BREAK_MS = 5 * MIN;

export const pad2 = (n: number) => String(Math.floor(Math.max(0, n))).padStart(2, '0');

export function clock(ms: number): string {
  const safeMs = Math.max(0, ms);
  const s = Math.ceil(safeMs / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${pad2(m)}:${pad2(sec)}`;
}

export function dur(ms: number): string {
  const safeMs = Math.max(0, ms);
  const m = Math.round(safeMs / MIN);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export function hoursStr(ms: number): string {
  return (Math.max(0, ms) / HOUR).toFixed(1);
}

/**
 * Calculates remaining session duration using wall-clock timestamps.
 * Guarantees a non-negative result and protects against negative drifts.
 */
export function remainingMs(s: Session, now = Date.now()): number {
  if (s.status === 'active') {
    return Math.max(0, s.endsAt - now);
  }
  if (s.status === 'reflect') {
    return 0;
  }
  // While paused or on break, remainingMs is frozen
  return Math.max(0, Math.min(s.plannedMs, s.remainingMs));
}

/**
 * Calculates remaining break duration using wall-clock timestamps.
 */
export function breakRemainingMs(s: Session, now = Date.now()): number {
  if (s.status !== 'break') return 0;
  return Math.max(0, s.breakEndsAt - now);
}
