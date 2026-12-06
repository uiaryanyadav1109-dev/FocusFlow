import { useMemo, useState } from 'react';
import { Calendar, Link2, RefreshCw, Unlink } from 'lucide-react';
import type { ExternalCalendarEvent, TimeBlock } from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import { formatMinutesAsTime } from '../../shared/timeBlocks';
import {
  connectGoogleCalendar,
  fetchUpcomingCalendarEvents,
  findAvailableGaps,
  type CalendarSource,
} from '../../shared/calendarIntegration';
import { Button, Card } from '../ui/primitives';

interface CalendarIntegrationPanelProps {
  onScheduleGapAsBlock: (block: TimeBlock) => void;
}

export function CalendarIntegrationPanel({
  onScheduleGapAsBlock,
}: CalendarIntegrationPanelProps) {
  const [connected, setConnected] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [calendars, setCalendars] = useState<CalendarSource[]>([]);
  const [selectedCalId, setSelectedCalId] = useState('primary');
  const [events, setEvents] = useState<ExternalCalendarEvent[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const todayStr = getLocalDateStr();
  const gaps = useMemo(() => findAvailableGaps(events, todayStr), [events, todayStr]);

  const handleConnect = async () => {
    setLoading(true);
    setStatusMsg(null);
    const res = await connectGoogleCalendar();
    if (res.connected && res.token) {
      setConnected(true);
      setToken(res.token);
      setCalendars(res.calendars || [{ id: 'primary', summary: 'Primary Calendar', primary: true }]);
      const primary = res.calendars?.find((c) => c.primary)?.id || 'primary';
      setSelectedCalId(primary);
      try {
        const evs = await fetchUpcomingCalendarEvents(res.token, primary);
        setEvents(evs);
        setStatusMsg(`Connected. Loaded ${evs.length} upcoming events.`);
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Connected, but failed to load events.');
      }
    } else {
      setStatusMsg(res.error || 'Unable to connect calendar.');
    }
    setLoading(false);
  };

  const handleDisconnect = () => {
    if (token && typeof chrome !== 'undefined' && chrome.identity?.removeCachedAuthToken) {
      chrome.identity.removeCachedAuthToken({ token }, () => undefined);
    }
    setConnected(false);
    setToken(null);
    setEvents([]);
    setCalendars([]);
    setStatusMsg('External calendar disconnected. Internal FocusFlow calendar continues locally.');
  };

  const handleRefresh = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const evs = await fetchUpcomingCalendarEvents(token, selectedCalId);
      setEvents(evs);
      setStatusMsg(`Synced ${evs.length} upcoming events.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Refresh failed.');
    }
    setLoading(false);
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Calendar size={14} /> External Calendar Sync (Read-Only OAuth)
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {connected
              ? 'Connected. Focus gaps between meetings are suggested below.'
              : 'Optional Google Calendar integration. Your internal FocusFlow calendar works independently.'}
          </p>
        </div>

        {connected ? (
          <div className="flex items-center gap-2">
            {calendars.length > 0 && (
              <select
                aria-label="Select calendar"
                value={selectedCalId}
                onChange={(e) => setSelectedCalId(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs"
              >
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>{c.summary}</option>
                ))}
              </select>
            )}
            <Button variant="subtle" onClick={() => void handleRefresh()} disabled={loading} className="text-xs px-3 py-1.5">
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Sync
            </Button>
            <Button variant="ghost" onClick={handleDisconnect} className="text-xs text-rose-400 px-2.5 py-1.5">
              <Unlink size={12} /> Disconnect
            </Button>
          </div>
        ) : (
          <Button variant="subtle" onClick={() => void handleConnect()} disabled={loading} className="text-xs px-3.5 py-2 shrink-0">
            <Link2 size={13} /> {loading ? 'Connecting...' : 'Connect Google Calendar'}
          </Button>
        )}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--foreground-secondary)]">
          {statusMsg}
        </div>
      )}

      {connected && gaps.length > 0 && (
        <div className="space-y-2 border-t border-[var(--border)] pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Suggested Focus Gaps Today
          </div>
          <div className="flex flex-wrap gap-2">
            {gaps.slice(0, 4).map((gap, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  onScheduleGapAsBlock({
                    id: `blk-gap-${Date.now()}-${idx}`,
                    title: 'Deep Focus Block',
                    date: gap.date,
                    startMinute: gap.startMinute,
                    durationMinutes: Math.min(50, gap.durationMinutes),
                    tag: 'Deep Work',
                    priority: 'high',
                    status: 'scheduled',
                    recurrence: 'none',
                  })
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:border-[var(--primary)]"
              >
                + {formatMinutesAsTime(gap.startMinute)} ({Math.min(50, gap.durationMinutes)}m free)
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
