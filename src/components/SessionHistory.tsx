import { useState } from 'react';
import {
  History,
  Search,
  Trash2,
  CheckCircle2,
  Square,
  Download,
  Brain,
} from 'lucide-react';
import type { SessionRecord } from '../types';
import { dur } from '../utils/time';
import { repo } from '../shared/repository';
import { Button, Card, Label } from './ui';

export function SessionHistory({ history }: { history: SessionRecord[] }) {
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'Early'>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'longest'>('newest');
  const [selectedRecord, setSelectedRecord] = useState<SessionRecord | null>(null);

  // Filter & Search
  const filtered = history.filter((rec) => {
    const matchesSearch =
      rec.goal.toLowerCase().includes(search.toLowerCase()) ||
      rec.tasks?.some((t) => t.title.toLowerCase().includes(search.toLowerCase())) ||
      (rec.scratchpad && rec.scratchpad.toLowerCase().includes(search.toLowerCase()));

    const matchesTag = tagFilter === 'All' || rec.tag === tagFilter;
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Completed' && rec.completed) ||
      (statusFilter === 'Early' && !rec.completed);

    return matchesSearch && matchesTag && matchesStatus;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return b.startedAt - a.startedAt;
    if (sortBy === 'oldest') return a.startedAt - b.startedAt;
    return b.focusedMs - a.focusedMs;
  });

  const handleDeleteRecord = async (id: string) => {
    if (!confirm('Are you sure you want to delete this session record?')) return;
    const current = await repo.getHistory();
    const updated = current.filter((r) => r.id !== id);
    await repo.importHistory(updated); // Re-sets clean history
    if (selectedRecord?.id === id) setSelectedRecord(null);
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Date', 'Goal', 'Tag', 'Planned (min)', 'Focused (min)', 'Completed', 'Interventions Heeded'];
    const rows = history.map((r) => [
      r.id,
      new Date(r.startedAt).toISOString(),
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
    link.download = `focusflow-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalFocusedAll = history.reduce((acc, r) => acc + r.focusedMs, 0);

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header & Summary Bar */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <History size={20} className="text-focus" />
              <h2 className="font-serif text-2xl text-ink-100">Session History</h2>
            </div>
            <p className="text-xs text-ink-400 mt-1">
              Complete verifiable log of every completed and concluded focus block.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="subtle" className="text-xs px-3 py-1.5" onClick={handleExportCSV}>
              <Download size={13} /> Export CSV
            </Button>
            <div className="text-right">
              <div className="text-sm font-semibold tabular-nums text-focus">{dur(totalFocusedAll)}</div>
              <div className="text-[10px] text-ink-400 uppercase">Total Lifetime Focus</div>
            </div>
          </div>
        </div>

        {/* 2. Search, Filters & Sorting */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-ink-800">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-2.5 text-ink-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by goal, task, or thought..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-1.5 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {['Study', 'Deep Work', 'Writing', 'Research', 'Admin'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
            >
              <option value="All">All Outcomes</option>
              <option value="Completed">Completed Only</option>
              <option value="Early">Ended Early Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="longest">Sort: Longest Duration</option>
            </select>
          </div>
        </div>
      </Card>

      {/* 3. Session Records List */}
      <div className="space-y-3">
        {sorted.length === 0 ? (
          <Card className="p-8 text-center text-xs text-ink-400">
            No matching session records found.
          </Card>
        ) : (
          sorted.map((rec) => (
            <Card
              key={rec.id}
              className="p-4 space-y-3 hover:border-ink-600 transition-colors cursor-pointer"
              onClick={() => setSelectedRecord(rec)}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {rec.completed ? (
                      <CheckCircle2 size={16} className="text-focus shrink-0" />
                    ) : (
                      <Square size={15} className="text-ink-400 shrink-0" />
                    )}
                    <span className="font-semibold text-ink-100 text-sm">{rec.goal}</span>
                    <span className="rounded-full bg-ink-800 px-2 py-0.5 text-[10px] text-ink-300">
                      {rec.tag}
                    </span>
                  </div>
                  <div className="text-xs text-ink-400 flex items-center gap-3">
                    <span>{new Date(rec.startedAt).toLocaleDateString()}</span>
                    <span>{new Date(rec.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span>{rec.completed ? 'Goal Complete' : 'Concluded Early'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs tabular-nums self-end sm:self-auto">
                  <div className="text-right">
                    <div className="font-semibold text-focus text-sm">{dur(rec.focusedMs)}</div>
                    <div className="text-ink-400 text-[11px]">{dur(rec.plannedMs)} planned</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteRecord(rec.id);
                    }}
                    className="p-1.5 text-ink-400 hover:text-rose-400 transition-colors"
                    title="Delete record"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Parked Thoughts Snippet */}
              {((rec.scratchpadItems && rec.scratchpadItems.length > 0) || rec.scratchpad) && (
                <div className="rounded-lg border border-ink-800 bg-ink-950/40 p-2.5 text-xs text-ink-300 flex items-center gap-2">
                  <Brain size={13} className="text-nudge shrink-0" />
                  <span className="truncate">
                    {rec.scratchpadItems
                      ? `${rec.scratchpadItems.length} parked thought${rec.scratchpadItems.length === 1 ? '' : 's'}: "${rec.scratchpadItems[0].text}"`
                      : rec.scratchpad}
                  </span>
                </div>
              )}
            </Card>
          ))
        )}
      </div>

      {/* 4. Detailed Modal View */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider text-focus">Session Record Details</div>
              <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => setSelectedRecord(null)}>
                Close
              </Button>
            </div>

            <div>
              <h3 className="font-serif text-2xl text-ink-100">{selectedRecord.goal}</h3>
              <div className="mt-1 flex gap-2 text-xs text-ink-300">
                <span className="rounded-full bg-ink-800 px-2.5 py-0.5">{selectedRecord.tag}</span>
                <span className="rounded-full bg-ink-800 px-2.5 py-0.5">
                  {selectedRecord.completed ? 'Goal Completed' : 'Ended Early'}
                </span>
                <span className="rounded-full bg-ink-800 px-2.5 py-0.5">
                  Sensitivity: {selectedRecord.sensitivity}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-lg bg-ink-800 p-2.5">
                <span className="text-ink-400 block text-[10px] uppercase">Focused Time</span>
                <span className="font-semibold text-focus text-sm">{dur(selectedRecord.focusedMs)}</span>
              </div>
              <div className="rounded-lg bg-ink-800 p-2.5">
                <span className="text-ink-400 block text-[10px] uppercase">Planned Time</span>
                <span className="font-semibold text-ink-100 text-sm">{dur(selectedRecord.plannedMs)}</span>
              </div>
              <div className="rounded-lg bg-ink-800 p-2.5">
                <span className="text-ink-400 block text-[10px] uppercase">Nudges Shown</span>
                <span className="font-semibold text-ink-100 text-sm">{selectedRecord.nudgesShown}</span>
              </div>
              <div className="rounded-lg bg-ink-800 p-2.5">
                <span className="text-ink-400 block text-[10px] uppercase">Nudges Heeded</span>
                <span className="font-semibold text-focus text-sm">{selectedRecord.nudgesHeeded}</span>
              </div>
            </div>

            {/* Micro-tasks if any */}
            {selectedRecord.tasks && selectedRecord.tasks.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <Label>Completed Subtasks</Label>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {selectedRecord.tasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 text-xs text-ink-200">
                      <span>{t.completed ? '✓' : '○'}</span>
                      <span className={t.completed ? 'line-through text-ink-400' : ''}>{t.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Parked Thoughts if any */}
            {selectedRecord.scratchpadItems && selectedRecord.scratchpadItems.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <Label>Parked Distraction Thoughts</Label>
                <div className="space-y-1 max-h-32 overflow-y-auto rounded-lg border border-ink-800 bg-ink-950/60 p-2.5">
                  {selectedRecord.scratchpadItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 text-xs text-ink-300">
                      <span className={item.handled ? 'text-focus' : 'text-ink-400'}>
                        {item.handled ? '✓' : '•'}
                      </span>
                      <span className={item.handled ? 'line-through text-ink-400' : 'text-ink-200'}>
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="ghost"
                className="text-xs text-rose-400 hover:text-rose-300"
                onClick={() => void handleDeleteRecord(selectedRecord.id)}
              >
                <Trash2 size={13} /> Delete Session Record
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
