import type { Session } from './types';

export const MIN = 60_000;
export const BREAK_MS = 5 * MIN;

export function remainingMs(s: Session, now: number): number {
  if (s.status === 'active') return Math.max(0, s.endsAt - now);
  if (s.status === 'reflect') return 0;
  return s.remainingMs;
}

export function clock(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

export function dur(ms: number): string {
  const m = Math.round(ms / MIN);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export const hoursStr = (ms: number) => (ms / 3_600_000).toFixed(1);
