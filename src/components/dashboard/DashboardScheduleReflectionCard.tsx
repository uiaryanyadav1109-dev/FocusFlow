import { useState } from 'react';
import { BookOpen, Calendar, Check, Clock, Plus } from 'lucide-react';
import type { JournalEntry, TimeBlock } from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import { Button, Card } from '../ui/primitives';

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function DashboardScheduleReflectionCard({
  timeBlocks,
  journalEntries,
  onSaveIntention,
  onOpenPlanning,
  onOpenCalendar,
  onOpenJournal,
}: {
  timeBlocks: TimeBlock[];
  journalEntries: JournalEntry[];
  onSaveIntention: (text: string) => void;
  onOpenPlanning: () => void;
  onOpenCalendar: () => void;
  onOpenJournal: () => void;
}) {
  const [intention, setIntention] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const todayKey = getLocalDateStr();
  const todayBlocks = timeBlocks
    .filter((b) => b.date === todayKey)
    .sort((a, b) => a.startMinute - b.startMinute)
    .slice(0, 3);

  const todayEntries = journalEntries
    .filter((e) => e.dateKey === todayKey)
    .sort((a, b) => b.createdAt - a.createdAt);
  const latestEntry = todayEntries[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = intention.trim();
    if (!trimmed) return;
    onSaveIntention(trimmed);
    setIntention('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Top: Today's Scheduled Blocks */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Calendar size={14} aria-hidden="true" /> Today&apos;s Schedule
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onOpenPlanning}
              className="font-medium text-[var(--foreground-secondary)] hover:text-[var(--primary)] transition-colors"
            >
              Daily Planner
            </button>
            <button
              type="button"
              onClick={onOpenCalendar}
              className="font-medium text-[var(--primary)] hover:underline"
            >
              Time Blocking &rarr;
            </button>
          </div>
        </div>

        {todayBlocks.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-xs">
            <span className="text-[var(--muted-foreground)]">
              No time blocks scheduled for today yet. Map out your deep-work windows.
            </span>
            <Button
              variant="subtle"
              onClick={onOpenCalendar}
              className="text-xs py-1.5 px-3 shrink-0"
            >
              <Plus size={13} /> Schedule Block
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {todayBlocks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={onOpenCalendar}
                className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-left hover:border-[var(--border-hover)] transition-colors"
              >
                <div className="text-xs font-medium text-[var(--foreground)] truncate">{b.title}</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                  <Clock size={11} aria-hidden="true" />
                  <span>{formatMinutes(b.startMinute)}</span>
                  <span>&middot; {b.durationMinutes}m</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom: Quick Daily Intention / Journal */}
      <div className="border-t border-[var(--border)] pt-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--foreground-secondary)]">
            <BookOpen size={14} className="text-[var(--primary)]" aria-hidden="true" /> Daily Intention &amp; Journal
          </div>
          <button
            type="button"
            onClick={onOpenJournal}
            className="text-xs font-medium text-[var(--primary)] hover:underline"
          >
            Open Journal &rarr;
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder={
              latestEntry
                ? `Latest note: "${latestEntry.title}" — add another reflection...`
                : 'Write your main intention or quick reflection for today...'
            }
            aria-label="Quick daily intention or journal note"
            maxLength={180}
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]"
          />
          <Button
            type="submit"
            variant="subtle"
            disabled={!intention.trim()}
            success={savedNotice}
            className="text-xs py-2 px-3.5 shrink-0"
          >
            {savedNotice ? (
              <>
                <Check size={13} /> Saved
              </>
            ) : (
              'Save Note'
            )}
          </Button>
        </form>
      </div>
    </Card>
  );
}
