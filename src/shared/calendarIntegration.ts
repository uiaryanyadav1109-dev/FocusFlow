import type { ExternalCalendarEvent } from '../types';
import { getLocalDateStr } from './planner';

export interface CalendarSource {
  id: string;
  summary: string;
  primary?: boolean;
}

export interface AvailableFocusGap {
  date: string;
  startMinute: number;
  durationMinutes: number;
}

export function dedupeCalendarEvents(events: ExternalCalendarEvent[]): ExternalCalendarEvent[] {
  const seen = new Set<string>();
  const out: ExternalCalendarEvent[] = [];
  for (const ev of events) {
    if (!ev || !ev.id || seen.has(ev.id)) continue;
    seen.add(ev.id);
    out.push(ev);
  }
  return out.sort((a, b) => a.startTime - b.startTime);
}

/**
 * Finds open focus gaps (>= minGapMinutes) between external calendar events on `dateStr`.
 */
export function findAvailableGaps(
  events: ExternalCalendarEvent[],
  dateStr: string = getLocalDateStr(),
  startHour = 8,
  endHour = 20,
  minGapMinutes = 25,
): AvailableFocusGap[] {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayStart = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  const windowStartMin = startHour * 60;
  const windowEndMin = endHour * 60;

  const dayBusy = events
    .filter((ev) => !ev.allDay && getLocalDateStr(new Date(ev.startTime)) === dateStr)
    .map((ev) => ({
      start: Math.max(windowStartMin, Math.floor((ev.startTime - dayStart) / 60_000)),
      end: Math.min(windowEndMin, Math.ceil((ev.endTime - dayStart) / 60_000)),
    }))
    .filter((b) => b.end > b.start)
    .sort((a, b) => a.start - b.start);

  const gaps: AvailableFocusGap[] = [];
  let cursor = windowStartMin;

  for (const busy of dayBusy) {
    if (busy.start - cursor >= minGapMinutes) {
      gaps.push({
        date: dateStr,
        startMinute: cursor,
        durationMinutes: busy.start - cursor,
      });
    }
    cursor = Math.max(cursor, busy.end);
  }

  if (windowEndMin - cursor >= minGapMinutes) {
    gaps.push({
      date: dateStr,
      startMinute: cursor,
      durationMinutes: windowEndMin - cursor,
    });
  }

  return gaps;
}

export function isCalendarIntegrationSupported(): {
  supported: boolean;
  mode: 'extension-oauth' | 'server-proxy' | 'unavailable';
} {
  const env = (import.meta as unknown as { env?: Record<string, string> }).env || {};
  if (env.VITE_GCAL_PROXY_ENDPOINT) {
    return { supported: true, mode: 'server-proxy' };
  }
  if (typeof chrome !== 'undefined' && Boolean(chrome.identity?.getAuthToken)) {
    return { supported: true, mode: 'extension-oauth' };
  }
  return { supported: false, mode: 'unavailable' };
}

export async function connectGoogleCalendar(): Promise<{
  connected: boolean;
  token?: string;
  calendars?: CalendarSource[];
  error?: string;
}> {
  const support = isCalendarIntegrationSupported();
  if (!support.supported) {
    return {
      connected: false,
      error:
        'Google Calendar OAuth requires either the Chrome Extension identity API or a configured server-side OAuth proxy (VITE_GCAL_PROXY_ENDPOINT). Internal FocusFlow calendar remains fully functional.',
    };
  }

  if (support.mode === 'extension-oauth') {
    return new Promise((resolve) => {
      chrome.identity.getAuthToken({ interactive: true }, async (token) => {
        if (chrome.runtime.lastError || !token) {
          resolve({
            connected: false,
            error: chrome.runtime.lastError?.message || 'Google authorization cancelled.',
          });
          return;
        }
        try {
          const res = await fetch(
            'https://www.googleapis.com/calendar/v3/users/me/calendarList',
            { headers: { Authorization: `Bearer ${token}` } },
          );
          if (!res.ok) throw new Error(`Calendar API error (${res.status})`);
          const data = (await res.json()) as {
            items?: { id: string; summary: string; primary?: boolean }[];
          };
          const calendars = (data.items || []).map((c) => ({
            id: c.id,
            summary: c.summary,
            primary: c.primary,
          }));
          resolve({ connected: true, token, calendars });
        } catch (err) {
          resolve({
            connected: false,
            error: err instanceof Error ? err.message : 'Failed to fetch calendars.',
          });
        }
      });
    });
  }

  return { connected: false, error: 'Server proxy OAuth flow ready when endpoint is configured.' };
}

export async function fetchUpcomingCalendarEvents(
  token: string,
  calendarId = 'primary',
): Promise<ExternalCalendarEvent[]> {
  const timeMin = new Date().toISOString();
  const timeMax = new Date(Date.now() + 7 * 86_400_000).toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId,
  )}/events?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(
    timeMin,
  )}&timeMax=${encodeURIComponent(timeMax)}`;

  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Failed to load calendar events (${res.status})`);
  const data = (await res.json()) as {
    items?: {
      id: string;
      summary?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }[];
  };

  const events: ExternalCalendarEvent[] = (data.items || [])
    .filter((item) => item.start?.dateTime || item.start?.date)
    .map((item) => ({
      id: item.id,
      calendarId,
      title: item.summary || '(Untitled Event)',
      startTime: new Date(item.start!.dateTime || item.start!.date!).getTime(),
      endTime: new Date(item.end?.dateTime || item.end?.date || item.start!.dateTime!).getTime(),
      allDay: Boolean(item.start?.date && !item.start?.dateTime),
    }));

  return dedupeCalendarEvents(events);
}
