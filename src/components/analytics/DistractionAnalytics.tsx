import { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Lock,
  Plus,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  DistractionCategory,
  RecoveryEvent,
  SessionRecord,
  TaskItem,
} from '../../types';
import { dur } from '../../utils/time';
import {
  DISTRACTION_CATEGORIES,
  computeDistractionSummary,
  exportDistractionHistoryJSON,
} from '../../shared/distractions';
import { Button, Card } from '../ui/primitives';

interface DistractionAnalyticsProps {
  events: RecoveryEvent[];
  history: SessionRecord[];
  tasks: TaskItem[];
  onAddEvent: (event: RecoveryEvent) => void;
  onUpdateEvent: (event: RecoveryEvent) => void;
  onDeleteEvent: (id: string) => void;
}

export function DistractionAnalytics({
  events,
  history,
  tasks,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
}: DistractionAnalyticsProps) {
  const [category, setCategory] = useState<DistractionCategory>('Notifications');
  const [note, setNote] = useState('');
  const [durationMin, setDurationMin] = useState<string>('');
  const [taskId, setTaskId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState('');
  const [editCat, setEditCat] = useState<DistractionCategory>('Other');

  const summary = useMemo(
    () => computeDistractionSummary(events, history),
    [events, history],
  );

  const handleLogManual = () => {
    const mins = durationMin ? Math.max(1, Number(durationMin)) : undefined;
    const newEvent: RecoveryEvent = {
      id: `dist-${Date.now()}`,
      timestamp: Date.now(),
      sessionId: 'manual-log',
      sessionGoal: tasks.find((t) => t.id === taskId)?.title || 'Manual Log',
      trigger: 'manual',
      action: 'note-only',
      category,
      durationMinutes: mins,
      taskId: taskId || undefined,
      distractionNote: note.trim() || undefined,
      resumedSuccessfully: true,
    };
    onAddEvent(newEvent);
    setNote('');
    setDurationMin('');
    setTaskId('');
  };

  const handleExport = () => {
    const json = exportDistractionHistoryJSON(events);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusflow-distractions-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const maxTodCount = Math.max(1, ...summary.timeOfDayCounts.map((t) => t.count));

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Privacy Notice */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <ShieldAlert size={15} /> Distraction Analytics
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Understand What Interrupts Your Flow
            </h2>
          </div>
          <Button variant="subtle" onClick={handleExport} className="text-xs px-3.5 py-2 shrink-0">
            <Download size={13} /> Export JSON
          </Button>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 text-xs text-[var(--foreground-secondary)]">
          <Lock size={15} className="shrink-0 text-[var(--primary)] mt-0.5" />
          <span>
            <strong>Privacy Guarantee:</strong> FocusFlow never secretly monitors your browsing history
            or sends notes to external servers. Only distractions you explicitly log—plus aggregate
            blocker check-in counts—are stored locally on your device.
          </span>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Weekly / Monthly</div>
            <div className="font-mono text-xl font-semibold text-[var(--foreground)]">
              {summary.weeklyCount} / {summary.monthlyCount}
            </div>
            <div className="text-[11px] text-[var(--muted)]">{summary.totalLogged} total logged</div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Recovery Rate</div>
            <div className="font-mono text-xl font-semibold text-[var(--primary)]">
              {summary.recoverySuccessRatePct}%
            </div>
            <div className="text-[11px] text-[var(--muted)]">Resumed after interruption</div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Per Session Avg</div>
            <div className="font-mono text-xl font-semibold text-[var(--foreground)]">
              {summary.interruptionFrequencyPerSession}
            </div>
            <div className="text-[11px] text-[var(--muted)]">Interruptions per session</div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Blocker Shield</div>
            <div className="font-mono text-xl font-semibold text-[var(--primary)]">
              {summary.blockerHeeded}/{summary.blockerCheckIns}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              ~{dur(summary.blockerSavedMs)} protected
            </div>
          </div>
        </div>
      </Card>

      {/* Manual Distraction Logger */}
      <Card className="p-5 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
          Log a Distraction Manually
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
          <select
            aria-label="Distraction category"
            value={category}
            onChange={(e) => setCategory(e.target.value as DistractionCategory)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          >
            {DISTRACTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Associated task (optional)"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          >
            <option value="">Associate task (optional)</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            max={180}
            value={durationMin}
            onChange={(e) => setDurationMin(e.target.value)}
            placeholder="Minutes (optional)"
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)] placeholder-[var(--muted)]"
          />

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogManual()}
            placeholder="Optional note..."
            className="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)] placeholder-[var(--muted)]"
          />

          <Button variant="primary" onClick={handleLogManual} className="text-xs">
            <Plus size={14} /> Log Entry
          </Button>
        </div>
      </Card>

      {/* Categories & Time of Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Shield size={14} /> Frequent Categories
          </div>
          {summary.topCategories.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">No distraction categories logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.topCategories.map((c) => (
                <div key={c.category} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--foreground)]">{c.category}</span>
                    <span className="font-mono text-[var(--muted)]">
                      {c.count} ({c.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
                    <div
                      className="h-full rounded-full bg-[var(--primary)]"
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Sparkles size={14} /> Time of Day &amp; Suggestions
          </div>

          <div className="grid grid-cols-4 gap-2 items-end h-24 pt-2">
            {summary.timeOfDayCounts.map((t) => {
              const pct = Math.max(8, Math.round((t.count / maxTodCount) * 100));
              return (
                <div key={t.period} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="font-mono text-[10px] text-[var(--muted)]">{t.count}</span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end rounded-lg bg-[var(--subtle-fill)] p-1">
                    <div
                      className="w-full rounded bg-amber-400/80"
                      style={{ height: `${t.count === 0 ? 6 : pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--foreground-secondary)]">{t.period}</span>
                </div>
              );
            })}
          </div>

          <ul className="space-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--foreground-secondary)] list-disc list-inside">
            {summary.suggestions.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Recorded Log with Edit / Delete */}
      <Card className="p-5 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
          Recorded Events ({events.length})
        </div>
        {events.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">No distraction or recovery logs recorded.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs"
              >
                {editingId === ev.id ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <select
                      value={editCat}
                      onChange={(e) => setEditCat(e.target.value as DistractionCategory)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs"
                    >
                      {DISTRACTION_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs"
                    />
                    <Button
                      variant="primary"
                      onClick={() => {
                        onUpdateEvent({ ...ev, category: editCat, distractionNote: editNote.trim() || undefined });
                        setEditingId(null);
                      }}
                      className="px-2.5 py-1 text-[11px]"
                    >
                      Save
                    </Button>
                    <Button variant="ghost" onClick={() => setEditingId(null)} className="px-2 py-1 text-[11px]">
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                          {ev.category || 'Other'}
                        </span>
                        <span className="font-medium text-[var(--foreground)] truncate">
                          {ev.sessionGoal}
                        </span>
                        {ev.durationMinutes && (
                          <span className="font-mono text-[10px] text-[var(--muted)]">
                            {ev.durationMinutes}m
                          </span>
                        )}
                      </div>
                      {ev.distractionNote && (
                        <div className="text-[11px] text-[var(--foreground-secondary)]">
                          {ev.distractionNote}
                        </div>
                      )}
                      <div className="text-[10px] text-[var(--muted)]">
                        {new Date(ev.timestamp).toLocaleString()} &middot; Action: {ev.action}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(ev.id);
                          setEditCat(ev.category || 'Other');
                          setEditNote(ev.distractionNote || '');
                        }}
                        aria-label="Edit distraction record"
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        aria-label="Delete distraction record"
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
