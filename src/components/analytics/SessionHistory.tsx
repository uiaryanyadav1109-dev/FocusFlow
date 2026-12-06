import { useMemo, useState } from 'react';
import {
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  Filter,
  History,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import type { SessionRecord } from '../../types';
import { TAGS } from '../../types';
import { DAY, sanitizeSessionRecords, startOfDay, startOfMonth, startOfWeek } from '../../utils/analytics';
import { getLocalDateStr } from '../../shared/planner';
import { dur } from '../../utils/time';
import { repo } from '../../services/repository';
import { Badge, Button, Card, Chip, ConfirmDialog, Label, Modal, cx } from '../ui/primitives';

type DateRangeKey = 'all' | '7d' | '30d' | 'month' | 'custom';
type DurationFilterKey = 'all' | 'short' | 'medium' | 'long';
type StatusFilterKey = 'all' | 'completed' | 'early';
type SortKey = 'newest' | 'oldest' | 'longest';

function getTimelineGroup(ts: number, now: number): string {
  const todayStart = startOfDay(now);
  const yesterdayStart = todayStart - DAY;
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  if (ts >= todayStart) return 'Today';
  if (ts >= yesterdayStart) return 'Yesterday';
  if (ts >= weekStart) return 'Earlier This Week';
  if (ts >= monthStart) return 'Previous Weeks';
  return 'Previous Months';
}

export function SessionHistory({ history }: { history: SessionRecord[] }) {
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [customStart, setCustomStart] = useState(() =>
    new Date(Date.now() - 13 * DAY).toISOString().slice(0, 10),
  );
  const [customEnd, setCustomEnd] = useState(() => getLocalDateStr());
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [durationFilter, setDurationFilter] = useState<DurationFilterKey>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [selectedRecord, setSelectedRecord] = useState<SessionRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const now = Date.now();

  const cleanHistory = useMemo(() => sanitizeSessionRecords(history), [history]);

  // Summary statistics strictly from valid session records
  const stats = useMemo(() => {
    const total = cleanHistory.length;
    const totalFocusedMs = cleanHistory.reduce((acc, r) => acc + r.focusedMs, 0);
    const avgDurationMs = total > 0 ? Math.round(totalFocusedMs / total) : 0;
    const completed = cleanHistory.filter((r) => r.completed).length;
    const weekStart = startOfWeek(now);
    const thisWeek = cleanHistory.filter((r) => r.startedAt >= weekStart).length;
    const longestMs = cleanHistory.reduce((max, r) => Math.max(max, r.focusedMs), 0);
    return { total, totalFocusedMs, avgDurationMs, completed, thisWeek, longestMs };
  }, [cleanHistory, now]);

  const { fromTs, toTs } = useMemo(() => {
    if (dateRange === '7d') return { fromTs: startOfDay(now - 6 * DAY), toTs: Infinity };
    if (dateRange === '30d') return { fromTs: startOfDay(now - 29 * DAY), toTs: Infinity };
    if (dateRange === 'month') return { fromTs: startOfMonth(now), toTs: Infinity };
    if (dateRange === 'custom') {
      const s = new Date(`${customStart}T00:00:00`).getTime();
      const e = new Date(`${customEnd}T23:59:59.999`).getTime();
      const validS = Number.isFinite(s) ? s : 0;
      const validE = Number.isFinite(e) && e >= validS ? e + 1 : Infinity;
      return { fromTs: validS, toTs: validE };
    }
    return { fromTs: 0, toTs: Infinity };
  }, [dateRange, customStart, customEnd, now]);

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = cleanHistory.filter((rec) => {
      if (rec.startedAt < fromTs || rec.startedAt >= toTs) return false;

      if (q) {
        const matchGoal = rec.goal.toLowerCase().includes(q);
        const matchTag = rec.tag.toLowerCase().includes(q);
        const matchTask = rec.tasks?.some((t) => t.title.toLowerCase().includes(q));
        const matchPad =
          (rec.scratchpad && rec.scratchpad.toLowerCase().includes(q)) ||
          rec.scratchpadItems?.some((i) => i.text.toLowerCase().includes(q));
        if (!matchGoal && !matchTag && !matchTask && !matchPad) return false;
      }

      if (tagFilter !== 'All' && rec.tag !== tagFilter) return false;

      if (statusFilter === 'completed' && !rec.completed) return false;
      if (statusFilter === 'early' && rec.completed) return false;

      const mins = Math.round(rec.focusedMs / 60_000);
      if (durationFilter === 'short' && mins >= 25) return false;
      if (durationFilter === 'medium' && (mins < 25 || mins > 50)) return false;
      if (durationFilter === 'long' && mins <= 50) return false;

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') return b.startedAt - a.startedAt;
      if (sortBy === 'oldest') return a.startedAt - b.startedAt;
      return b.focusedMs - a.focusedMs;
    });
  }, [cleanHistory, fromTs, toTs, search, tagFilter, statusFilter, durationFilter, sortBy]);

  const groupedTimeline = useMemo(() => {
    if (sortBy === 'longest') {
      return sorted.length > 0 ? [{ group: 'Sorted by Longest Duration', items: sorted }] : [];
    }
    const groups: { group: string; items: SessionRecord[] }[] = [];
    const map = new Map<string, SessionRecord[]>();
    for (const rec of sorted) {
      const label = getTimelineGroup(rec.startedAt, now);
      if (!map.has(label)) {
        const arr: SessionRecord[] = [];
        map.set(label, arr);
        groups.push({ group: label, items: arr });
      }
      map.get(label)!.push(rec);
    }
    return groups;
  }, [sorted, sortBy, now]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    dateRange !== 'all' ||
    tagFilter !== 'All' ||
    durationFilter !== 'all' ||
    statusFilter !== 'all' ||
    sortBy !== 'newest';

  const clearFilters = () => {
    setSearch('');
    setDateRange('all');
    setTagFilter('All');
    setDurationFilter('all');
    setStatusFilter('all');
    setSortBy('newest');
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    const current = await repo.getHistory();
    const updated = current.filter((r) => r.id !== confirmDeleteId);
    await repo.importHistory(updated);
    if (selectedRecord?.id === confirmDeleteId) setSelectedRecord(null);
    setConfirmDeleteId(null);
  };

  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Started',
      'Ended',
      'Goal',
      'Tag',
      'Planned (min)',
      'Focused (min)',
      'Completed',
      'Check-ins Heeded',
    ];
    const rows = sorted.map((r) => [
      r.id,
      new Date(r.startedAt).toISOString(),
      r.endedAt ? new Date(r.endedAt).toISOString() : '',
      `"${r.goal.replace(/"/g, '""')}"`,
      r.tag,
      Math.round(r.plannedMs / 60_000),
      Math.round(r.focusedMs / 60_000),
      r.completed ? 'Yes' : 'No',
      r.nudgesHeeded || 0,
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusflow-history-${getLocalDateStr()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      dateRange,
      count: sorted.length,
      sessions: sorted,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusflow-history-${getLocalDateStr()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-page="history" className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header & Date Range + Exports */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <History size={22} className="text-[var(--rose-dust)]" />
            <h2 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">Focus History</h2>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Searchable archive of every recorded focus session ({stats.total} sessions &middot;{' '}
            {dur(stats.totalFocusedMs)} total).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Chip active={dateRange === 'all'} onClick={() => setDateRange('all')}>
              All
            </Chip>
            <Chip active={dateRange === '7d'} onClick={() => setDateRange('7d')}>
              7 Days
            </Chip>
            <Chip active={dateRange === '30d'} onClick={() => setDateRange('30d')}>
              30 Days
            </Chip>
            <Chip active={dateRange === 'month'} onClick={() => setDateRange('month')}>
              This Month
            </Chip>
            <Chip active={dateRange === 'custom'} onClick={() => setDateRange('custom')}>
              Custom
            </Chip>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              disabled={sorted.length === 0}
              title="Export filtered sessions as CSV"
            >
              <Download size={13} /> CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportJSON}
              disabled={sorted.length === 0}
              title="Export filtered sessions as JSON"
            >
              <FileJson size={13} /> JSON
            </Button>
          </div>
        </div>
      </div>

      {dateRange === 'custom' && (
        <Card className="p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--foreground-secondary)]">Custom Date Range:</span>
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)]">From</span>
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 text-xs text-[var(--foreground)]"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)]">To</span>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={getLocalDateStr()}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 text-xs text-[var(--foreground)]"
            />
          </label>
        </Card>
      )}

      {/* 2. Summary Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Total Sessions', value: String(stats.total), tone: 'text-[var(--foreground)]' },
          { label: 'Total Duration', value: dur(stats.totalFocusedMs), tone: 'text-[var(--gold)]' },
          { label: 'Avg Session', value: dur(stats.avgDurationMs), tone: 'text-[var(--platinum)]' },
          { label: 'Completed', value: String(stats.completed), tone: 'text-[var(--sage)]' },
          { label: 'This Week', value: String(stats.thisWeek), tone: 'text-[var(--lavender-muted)]' },
          { label: 'Longest Session', value: dur(stats.longestMs), tone: 'text-[var(--copper)]' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {item.label}
            </div>
            <div className={cx('font-mono text-xl font-semibold tabular-nums', item.tone)}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* 3. Search & Combined Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 text-xs">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by goal, task name, category, or parked thought..."
              aria-label="Search focus history"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--rose-dust)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter size={14} className="text-[var(--muted)]" />
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-xs text-[var(--foreground)] focus:outline-none"
            >
              <option value="All">All Categories</option>
              {TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value as DurationFilterKey)}
              aria-label="Filter by duration"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-xs text-[var(--foreground)] focus:outline-none"
            >
              <option value="all">All Durations</option>
              <option value="short">Under 25m</option>
              <option value="medium">25m – 50m</option>
              <option value="long">Over 50m</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilterKey)}
              aria-label="Filter by completion status"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-xs text-[var(--foreground)] focus:outline-none"
            >
              <option value="all">All Outcomes</option>
              <option value="completed">Completed Only</option>
              <option value="early">Interrupted / Early</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort sessions"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-xs text-[var(--foreground)] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="longest">Longest Duration</option>
            </select>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear All
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 4. Chronological Grouped Session Timeline */}
      {groupedTimeline.length === 0 ? (
        <Card className="p-10 text-center space-y-2.5 border-dashed">
          <Clock size={28} className="mx-auto text-[var(--muted)] opacity-60" />
          <div className="text-sm font-semibold text-[var(--foreground)]">
            {cleanHistory.length === 0 ? 'No focus sessions recorded yet' : 'No sessions match your filters'}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] max-w-sm mx-auto">
            {cleanHistory.length === 0
              ? 'Complete a focus session to start building your verifiable focus archive.'
              : 'Try clearing or adjusting your search query, date range, or status filters.'}
          </p>
          {hasActiveFilters && (
            <div className="pt-1">
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear All Filters
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedTimeline.map(({ group, items }) => (
            <section key={group} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rose-dust)]">
                  {group}
                </h3>
                <span className="text-[11px] text-[var(--muted)] font-mono">
                  {items.length} session{items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="relative space-y-3 pl-5 border-l border-[var(--border)]">
                {items.map((rec) => {
                  const firstTask = rec.tasks?.[0]?.title;
                  return (
                    <div key={rec.id} className="relative">
                      <span
                        aria-hidden="true"
                        className={cx(
                          'absolute -left-[25px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[var(--background)]',
                          rec.completed ? 'bg-[var(--gold)]' : 'bg-[var(--rose-dust)]',
                        )}
                      />

                      <Card
                        interactive
                        onClick={() => setSelectedRecord(rec)}
                        className="p-4 space-y-2.5 hover:border-[var(--border-hover)]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {rec.completed ? (
                                <CheckCircle2 size={15} className="text-[var(--sage)] shrink-0" />
                              ) : (
                                <Square size={14} className="text-[var(--rose-dust)] shrink-0" />
                              )}
                              <span className="font-semibold text-[var(--foreground)] text-sm truncate">
                                {rec.goal}
                              </span>
                              <Badge tone="lavender">{rec.tag}</Badge>
                              <Badge tone={rec.completed ? 'sage' : 'roseDust'}>
                                {rec.completed ? 'Completed' : 'Interrupted'}
                              </Badge>
                            </div>
                            <div className="text-xs text-[var(--muted)] flex flex-wrap items-center gap-2.5">
                              <span>{new Date(rec.startedAt).toLocaleDateString()}</span>
                              <span>
                                {new Date(rec.startedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {firstTask && (
                                <span className="text-[var(--foreground-secondary)] truncate">
                                  &middot; Task: {firstTask}
                                  {rec.tasks && rec.tasks.length > 1 ? ` (+${rec.tasks.length - 1})` : ''}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-xs tabular-nums self-end sm:self-auto shrink-0">
                            <div className="text-right">
                              <div className="font-mono font-semibold text-[var(--copper)] text-sm">
                                {dur(rec.focusedMs)}
                              </div>
                              <div className="text-[var(--muted)] text-[11px]">
                                {dur(rec.plannedMs)} planned
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(rec.id);
                              }}
                              className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400 hover:bg-[var(--hover-surface)] transition-colors"
                              title="Delete session record"
                              aria-label={`Delete session "${rec.goal}"`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {((rec.scratchpadItems && rec.scratchpadItems.length > 0) || rec.scratchpad) && (
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--foreground-secondary)] flex items-center gap-2">
                            <Brain size={13} className="text-[var(--teal-muted)] shrink-0" />
                            <span className="truncate">
                              {rec.scratchpadItems && rec.scratchpadItems.length > 0
                                ? `${rec.scratchpadItems.length} note${rec.scratchpadItems.length === 1 ? '' : 's'}: "${rec.scratchpadItems[0].text}"`
                                : rec.scratchpad}
                            </span>
                          </div>
                        )}
                      </Card>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 5. Detailed Session Modal */}
      <Modal
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title="Session Record Details"
        description={
          selectedRecord
            ? `${selectedRecord.tag} · ${selectedRecord.completed ? 'Goal Completed' : 'Ended Early'}`
            : undefined
        }
        footer={
          selectedRecord ? (
            <div className="flex w-full items-center justify-between">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmDeleteId(selectedRecord.id)}
              >
                <Trash2 size={13} /> Delete Record
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedRecord(null)}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div>
              <h3 className="font-serif text-2xl text-[var(--foreground)]">{selectedRecord.goal}</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone="lavender">{selectedRecord.tag}</Badge>
                <Badge tone={selectedRecord.completed ? 'sage' : 'roseDust'}>
                  {selectedRecord.completed ? 'Completed' : 'Interrupted'}
                </Badge>
                <Badge tone="neutral">Sensitivity: {selectedRecord.sensitivity}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Started</span>
                <span className="font-mono text-[var(--foreground)]">
                  {new Date(selectedRecord.startedAt).toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Ended</span>
                <span className="font-mono text-[var(--foreground)]">
                  {selectedRecord.endedAt
                    ? new Date(selectedRecord.endedAt).toLocaleString()
                    : 'Not recorded'}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Focused Time</span>
                <span className="font-mono font-semibold text-[var(--copper)] text-sm">
                  {dur(selectedRecord.focusedMs)}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Planned Time</span>
                <span className="font-mono font-semibold text-[var(--foreground)] text-sm">
                  {dur(selectedRecord.plannedMs)}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Check-ins Shown</span>
                <span className="font-mono font-semibold text-[var(--foreground)] text-sm">
                  {selectedRecord.nudgesShown}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                <span className="text-[var(--muted)] block text-[10px] uppercase">Check-ins Heeded</span>
                <span className="font-mono font-semibold text-[var(--teal-muted)] text-sm">
                  {selectedRecord.nudgesHeeded}
                </span>
              </div>
            </div>

            {selectedRecord.tasks && selectedRecord.tasks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <Label>Associated Tasks</Label>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {selectedRecord.tasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                      {t.completed ? (
                        <Check size={12} className="shrink-0 text-[var(--sage)]" />
                      ) : (
                        <Square size={12} className="shrink-0 text-[var(--muted)]" />
                      )}
                      <span className={t.completed ? 'line-through text-[var(--muted)]' : ''}>{t.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedRecord.scratchpadItems && selectedRecord.scratchpadItems.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <Label>Parked Distraction Thoughts</Label>
                <div className="space-y-1 max-h-36 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3">
                  {selectedRecord.scratchpadItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                      <span className={item.handled ? 'text-[var(--rose-dust)]' : 'text-[var(--muted)]'}>
                        {item.handled ? <Check size={12} /> : <Square size={10} />}
                      </span>
                      <span className={item.handled ? 'line-through text-[var(--muted)]' : ''}>
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* 6. Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Session Record?"
        description="This will permanently remove this session from your focus history. This action cannot be undone."
        confirmLabel="Delete Session"
        cancelLabel="Keep Record"
        tone="danger"
      />
    </div>
  );
}
