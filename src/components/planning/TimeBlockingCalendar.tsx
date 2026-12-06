import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  SessionRecord,
  Settings,
  Tag,
  TaskItem,
  TaskPriority,
  TimeBlock,
  TimeBlockStatus,
} from '../../types';
import { TAGS } from '../../types';
import { startOfDay, startOfWeek, DAY } from '../../utils/analytics';
import { addDaysToDateStr, getLocalDateStr } from '../../shared/planner';
import {
  detectOverlappingBlockIds,
  formatMinutesAsTime,
  getBlocksForDate,
  planTasksIntoDayBlocks,
} from '../../shared/timeBlocks';
import { Button, Card, cx } from '../ui/primitives';
import { CalendarIntegrationPanel } from './CalendarIntegrationPanel';

interface TimeBlockingCalendarProps {
  blocks: TimeBlock[];
  tasks: TaskItem[];
  history: SessionRecord[];
  settings: Settings;
  onUpdateBlocks: (blocks: TimeBlock[]) => void;
  onStartBlockFocus: (block: TimeBlock) => void;
}

const TAG_STYLE: Record<Tag, string> = {
  'Deep Work': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  Study: 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]',
  Writing: 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--foreground)]',
  Research: 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
  Admin: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

export function TimeBlockingCalendar({
  blocks,
  tasks,
  history,
  onUpdateBlocks,
  onStartBlockFocus,
}: TimeBlockingCalendarProps) {
  const todayStr = getLocalDateStr();
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [startHour, setStartHour] = useState(7);
  const [endHour, setEndHour] = useState(21);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);

  // Create block form
  const [title, setTitle] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [startTimeStr, setStartTimeStr] = useState('09:00');
  const [duration, setDuration] = useState(50);
  const [tag, setTag] = useState<Tag>('Deep Work');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekdays' | 'weekly'>('none');

  const dayBlocks = useMemo(
    () => getBlocksForDate(blocks, selectedDate),
    [blocks, selectedDate],
  );
  const overlapIds = useMemo(() => detectOverlappingBlockIds(dayBlocks), [dayBlocks]);

  const weekDates = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const wStart = startOfWeek(new Date(y, m - 1, d).getTime());
    return Array.from({ length: 7 }, (_, i) => getLocalDateStr(new Date(wStart + i * DAY)));
  }, [selectedDate]);

  // Scheduled vs actual focus time on selectedDate
  const scheduledMinutes = useMemo(
    () =>
      dayBlocks
        .filter((b) => b.status !== 'skipped')
        .reduce((sum, b) => sum + b.durationMinutes, 0),
    [dayBlocks],
  );

  const actualFocusMinutes = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dStart = startOfDay(new Date(y, m - 1, d).getTime());
    const dEnd = dStart + DAY;
    const ms = history
      .filter((r) => r.startedAt >= dStart && r.startedAt < dEnd)
      .reduce((acc, r) => acc + r.focusedMs, 0);
    return Math.round(ms / 60_000);
  }, [history, selectedDate]);

  const now = new Date();
  const currentMinuteOfDay = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    selectedDate === todayStr &&
    currentMinuteOfDay >= startHour * 60 &&
    currentMinuteOfDay <= endHour * 60;

  const hours = useMemo(
    () => Array.from({ length: Math.max(1, endHour - startHour + 1) }, (_, i) => startHour + i),
    [startHour, endHour],
  );

  const handleAssignTaskChange = (taskId: string) => {
    setSelectedTaskId(taskId);
    const found = tasks.find((t) => t.id === taskId);
    if (found) {
      setTitle(found.title);
      setDuration(found.estimatedMinutes || 25);
      setTag(found.tag || 'Deep Work');
      setPriority(found.priority || 'medium');
    }
  };

  const handleCreateBlock = () => {
    const finalTitle = title.trim();
    if (!finalTitle) return;
    const [hh, mm] = startTimeStr.split(':').map(Number);
    const startMinute = (hh || 9) * 60 + (mm || 0);

    const newBlock: TimeBlock = {
      id: `blk-${Date.now()}`,
      title: finalTitle,
      date: selectedDate,
      startMinute,
      durationMinutes: duration,
      tag,
      priority,
      taskId: selectedTaskId || undefined,
      status: 'scheduled',
      recurrence,
    };
    onUpdateBlocks([...blocks, newBlock]);
    setTitle('');
    setSelectedTaskId('');
  };

  const handlePlanMyDay = () => {
    const generated = planTasksIntoDayBlocks(tasks, blocks, selectedDate, startHour, endHour);
    if (generated.length > 0) {
      onUpdateBlocks([...blocks, ...generated]);
    }
  };

  const handleMoveBlock = (id: string, deltaMinutes: number, newDate?: string) => {
    onUpdateBlocks(
      blocks.map((b) => {
        if (b.id !== id) return b;
        const nextStart = Math.max(
          startHour * 60,
          Math.min(endHour * 60 - 15, b.startMinute + deltaMinutes),
        );
        return {
          ...b,
          startMinute: nextStart,
          date: newDate ?? b.date,
          status: newDate && newDate !== b.date ? 'rescheduled' : b.status,
        };
      }),
    );
  };

  const handleResizeBlock = (id: string, deltaMinutes: number) => {
    onUpdateBlocks(
      blocks.map((b) => {
        if (b.id !== id) return b;
        const nextDur = Math.max(15, Math.min(240, b.durationMinutes + deltaMinutes));
        return { ...b, durationMinutes: nextDur };
      }),
    );
  };

  const handleSetStatus = (id: string, status: TimeBlockStatus) => {
    onUpdateBlocks(blocks.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const handleDeleteBlock = (id: string) => {
    onUpdateBlocks(blocks.filter((b) => b.id !== id));
  };

  const handleDropOnHour = (targetHour: number, targetDate: string) => {
    if (!draggedBlockId) return;
    onUpdateBlocks(
      blocks.map((b) =>
        b.id === draggedBlockId
          ? {
              ...b,
              startMinute: targetHour * 60,
              date: targetDate,
              status: targetDate !== b.date ? 'rescheduled' : b.status,
            }
          : b,
      ),
    );
    setDraggedBlockId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Controls */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <CalendarIcon size={15} /> Time Blocking Calendar
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Dedicate Time to Deep Work
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Drag blocks onto time slots or use keyboard controls to adjust timing and duration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('day')}
                className={cx(
                  'rounded-lg px-3 py-1 text-xs font-medium',
                  viewMode === 'day'
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'text-[var(--foreground-secondary)]',
                )}
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={cx(
                  'rounded-lg px-3 py-1 text-xs font-medium',
                  viewMode === 'week'
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'text-[var(--foreground-secondary)]',
                )}
              >
                Week
              </button>
            </div>

            <Button variant="subtle" onClick={handlePlanMyDay} className="text-xs px-3 py-2">
              <Sparkles size={13} className="text-[var(--primary)]" /> Plan My Day
            </Button>
          </div>
        </div>

        {/* Date Nav + Hours Config + Actual vs Scheduled */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysToDateStr(selectedDate, viewMode === 'week' ? -7 : -1))}
              aria-label="Previous date"
              className="rounded-lg border border-[var(--border)] p-1.5 hover:border-[var(--border-hover)]"
            >
              <ChevronLeft size={14} />
            </button>
            <input
              type="date"
              aria-label="Selected calendar date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-xs text-[var(--foreground)]"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysToDateStr(selectedDate, viewMode === 'week' ? 7 : 1))}
              aria-label="Next date"
              className="rounded-lg border border-[var(--border)] p-1.5 hover:border-[var(--border-hover)]"
            >
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--primary)]"
            >
              Today
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-[var(--muted)]">
              <span>Hours:</span>
              <select
                aria-label="Calendar start hour"
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-1.5 py-0.5 text-[var(--foreground)]"
              >
                {[5, 6, 7, 8, 9, 10].map((h) => (
                  <option key={h} value={h}>{h}:00</option>
                ))}
              </select>
              <span>–</span>
              <select
                aria-label="Calendar end hour"
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-1.5 py-0.5 text-[var(--foreground)]"
              >
                {[17, 18, 19, 20, 21, 22, 23].map((h) => (
                  <option key={h} value={h}>{h}:00</option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 font-mono text-[11px]">
              Actual <span className="text-[var(--primary)] font-semibold">{actualFocusMinutes}m</span> / Scheduled{' '}
              <span className="text-[var(--foreground)] font-semibold">{scheduledMinutes}m</span>
            </div>
          </div>
        </div>

        {overlapIds.size > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            <AlertTriangle size={14} className="shrink-0" />
            <span>Some scheduled blocks overlap on {selectedDate}. Adjust start times or durations to clear conflicts.</span>
          </div>
        )}
      </Card>

      {/* External Calendar Integration (Optional OAuth) */}
      <CalendarIntegrationPanel
        onScheduleGapAsBlock={(newBlock) => onUpdateBlocks([...blocks, newBlock])}
      />

      {/* Create Focus Block Bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 text-xs">
          <select
            aria-label="Assign existing task"
            value={selectedTaskId}
            onChange={(e) => handleAssignTaskChange(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          >
            <option value="">Assign task (optional)</option>
            {tasks
              .filter((t) => !t.completed)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
          </select>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateBlock()}
            placeholder="Focus block title..."
            className="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)] placeholder-[var(--muted)]"
          />

          <input
            type="time"
            aria-label="Start time"
            value={startTimeStr}
            onChange={(e) => setStartTimeStr(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          />

          <select
            aria-label="Block duration"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          >
            <option value={25}>25m</option>
            <option value={45}>45m</option>
            <option value={50}>50m</option>
            <option value={60}>60m</option>
            <option value={90}>90m</option>
          </select>

          <select
            aria-label="Block recurrence"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as 'none' | 'daily' | 'weekdays' | 'weekly')}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          >
            <option value="none">One-time</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
          </select>

          <Button variant="primary" onClick={handleCreateBlock} disabled={!title.trim()} className="text-xs">
            <Plus size={14} /> Add Block
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--muted)]">Category:</span>
          {TAGS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              className={cx(
                'rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors',
                tag === t
                  ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                  : 'border-[var(--border)] text-[var(--foreground-secondary)]',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </Card>

      {/* Day View */}
      {viewMode === 'day' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Hourly Drop Slots */}
          <Card className="lg:col-span-2 p-4 space-y-1.5">
            {hours.map((hr) => {
              const slotBlocks = dayBlocks.filter(
                (b) => Math.floor(b.startMinute / 60) === hr,
              );
              const isCurrentHour =
                showNowLine && Math.floor(currentMinuteOfDay / 60) === hr;

              return (
                <div
                  key={hr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnHour(hr, selectedDate)}
                  className={cx(
                    'relative flex min-h-[56px] gap-3 rounded-xl border border-transparent px-2 py-1.5 transition-colors',
                    draggedBlockId && 'hover:border-dashed hover:border-[var(--primary)] hover:bg-[var(--accent-soft)]',
                  )}
                >
                  <div className="w-16 shrink-0 pt-1 font-mono text-[11px] text-[var(--muted)]">
                    {formatMinutesAsTime(hr * 60)}
                  </div>

                  <div className="flex-1 space-y-2 border-l border-[var(--border)] pl-3">
                    {isCurrentHour && (
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-rose-400">
                        <span className="h-2 w-2 rounded-full bg-rose-400" />
                        <span>Now ({formatMinutesAsTime(currentMinuteOfDay)})</span>
                      </div>
                    )}

                    {slotBlocks.map((block) => {
                      const isOverlap = overlapIds.has(block.id);
                      return (
                        <div
                          key={block.id}
                          draggable
                          onDragStart={() => setDraggedBlockId(block.id)}
                          onDragEnd={() => setDraggedBlockId(null)}
                          className={cx(
                            'rounded-xl border p-3 text-xs space-y-2 cursor-grab active:cursor-grabbing',
                            TAG_STYLE[block.tag],
                            isOverlap && 'ring-2 ring-amber-400',
                            block.status === 'completed' && 'opacity-65',
                            block.status === 'skipped' && 'opacity-45 line-through',
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-[var(--foreground)] truncate">
                                {block.title}
                              </span>
                              {block.recurrence && block.recurrence !== 'none' && (
                                <Repeat size={11} className="shrink-0 opacity-80" />
                              )}
                            </div>
                            <span className="font-mono text-[11px]">
                              {formatMinutesAsTime(block.startMinute)} &middot; {block.durationMinutes}m
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(block.id, -30)}
                                aria-label="Move block 30 minutes earlier"
                                className="rounded border border-current/25 px-1.5 py-0.5 text-[10px] hover:bg-black/20"
                              >
                                -30m
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(block.id, 30)}
                                aria-label="Move block 30 minutes later"
                                className="rounded border border-current/25 px-1.5 py-0.5 text-[10px] hover:bg-black/20"
                              >
                                +30m
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResizeBlock(block.id, -15)}
                                aria-label="Shorten block by 15 minutes"
                                className="rounded border border-current/25 p-0.5 hover:bg-black/20"
                                title="Shorten 15m"
                              >
                                <Minus size={10} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResizeBlock(block.id, 15)}
                                aria-label="Extend block by 15 minutes"
                                className="rounded border border-current/25 p-0.5 hover:bg-black/20"
                                title="Extend 15m"
                              >
                                <Plus size={10} />
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onStartBlockFocus(block)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-2 py-1 text-[10px] font-semibold text-[var(--primary-foreground)]"
                              >
                                <Play size={10} fill="currentColor" /> Focus
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetStatus(block.id, 'completed')}
                                title="Mark completed"
                                className="rounded p-1 hover:bg-black/20"
                              >
                                <CheckCircle2 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetStatus(block.id, 'skipped')}
                                title="Mark skipped"
                                className="rounded p-1 hover:bg-black/20"
                              >
                                <SkipForward size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBlock(block.id)}
                                title="Delete block"
                                className="rounded p-1 hover:text-rose-400"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </Card>

          {/* Mobile/Compact Agenda Summary */}
          <Card className="p-5 space-y-3 h-fit">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Clock size={14} /> Agenda ({dayBlocks.length})
            </div>
            {dayBlocks.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                No blocks scheduled for {selectedDate}. Use &ldquo;Add Block&rdquo; or &ldquo;Plan My Day&rdquo;.
              </p>
            ) : (
              <div className="space-y-2">
                {dayBlocks.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--foreground)]">{b.title}</div>
                      <div className="text-[10px] text-[var(--muted)]">
                        {formatMinutesAsTime(b.startMinute)} &middot; {b.durationMinutes}m &middot; {b.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartBlockFocus(b)}
                      aria-label={`Start focus for ${b.title}`}
                      className="rounded-lg bg-[var(--accent-soft)] p-1.5 text-[var(--primary)]"
                    >
                      <Play size={12} fill="currentColor" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((dKey) => {
            const list = getBlocksForDate(blocks, dKey);
            const [y, m, d] = dKey.split('-').map(Number);
            const label = new Date(y, m - 1, d).toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
            });
            return (
              <div
                key={dKey}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnHour(9, dKey)}
              >
                <Card
                  className={cx(
                    'p-3 space-y-2.5 min-h-[220px]',
                    dKey === selectedDate && 'border-[var(--primary)]',
                  )}
                >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(dKey);
                    setViewMode('day');
                  }}
                  className="flex w-full items-center justify-between text-xs font-semibold text-[var(--foreground)] hover:text-[var(--primary)]"
                >
                  <span>{label}</span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">{list.length}</span>
                </button>
                <div className="space-y-1.5">
                  {list.length === 0 ? (
                    <div className="text-[11px] text-[var(--muted)] italic pt-2">Open</div>
                  ) : (
                    list.map((b) => (
                      <div
                        key={b.id}
                        draggable
                        onDragStart={() => setDraggedBlockId(b.id)}
                        className={cx('rounded-lg border p-2 text-[11px] space-y-0.5', TAG_STYLE[b.tag])}
                      >
                        <div className="truncate font-medium text-[var(--foreground)]">{b.title}</div>
                        <div className="font-mono text-[10px] opacity-80">
                          {formatMinutesAsTime(b.startMinute)} ({b.durationMinutes}m)
                        </div>
                      </div>
                    ))
                  )}
                </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
