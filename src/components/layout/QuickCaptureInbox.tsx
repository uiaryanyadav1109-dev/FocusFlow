import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRightCircle,
  Bell,
  CheckCircle2,
  CheckSquare,
  FileText,
  Inbox,
  Lightbulb,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { CaptureType, InboxItem, TaskItem } from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import { Button, Card, cx } from '../ui/primitives';

interface QuickCaptureInboxProps {
  items: InboxItem[];
  onUpdateItems: (items: InboxItem[]) => void;
  onConvertToTask: (task: TaskItem, inboxItemId: string) => void;
  onOpenQuickCapture: () => void;
}

const TYPE_META: Record<CaptureType, { label: string; icon: typeof CheckSquare }> = {
  task: { label: 'Task', icon: CheckSquare },
  idea: { label: 'Idea', icon: Lightbulb },
  note: { label: 'Note', icon: FileText },
  reminder: { label: 'Reminder', icon: Bell },
  distraction: { label: 'Distraction', icon: ShieldAlert },
};

export function QuickCaptureInbox({
  items,
  onUpdateItems,
  onConvertToTask,
  onOpenQuickCapture,
}: QuickCaptureInboxProps) {
  const [filter, setFilter] = useState<'active' | CaptureType | 'archived'>('active');

  const activeItems = useMemo(() => items.filter((i) => !i.archived), [items]);
  const archivedItems = useMemo(() => items.filter((i) => i.archived), [items]);
  const totalCount = items.length;
  const processedCount = archivedItems.length;
  const inboxZeroPct =
    totalCount === 0 ? 100 : Math.round((processedCount / totalCount) * 100);

  const visibleItems = useMemo(() => {
    if (filter === 'active') return activeItems;
    if (filter === 'archived') return archivedItems;
    return activeItems.filter((i) => i.type === filter);
  }, [activeItems, archivedItems, filter]);

  const handleConvert = (item: InboxItem) => {
    const newTask: TaskItem = {
      id: `task-cap-${Date.now()}`,
      title: item.text,
      completed: false,
      status: 'todo',
      priority: item.priority || 'medium',
      tag: item.category || 'Deep Work',
      dueDate: item.dueDate || getLocalDateStr(),
      project: item.project,
      estimatedMinutes: 25,
      actualMinutes: 0,
      subtasks: [],
      createdAt: Date.now(),
    };
    onConvertToTask(newTask, item.id);
  };

  const handleArchiveToggle = (id: string) => {
    onUpdateItems(
      items.map((i) => (i.id === id ? { ...i, archived: !i.archived } : i)),
    );
  };

  const handleChangeType = (id: string, nextType: CaptureType) => {
    onUpdateItems(items.map((i) => (i.id === id ? { ...i, type: nextType } : i)));
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Inbox Zero Progress */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <Inbox size={15} /> Quick Capture Inbox
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Process Captured Thoughts
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Turn raw thoughts into scheduled tasks or archive them when resolved. Press{' '}
              <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl+Shift+Space
              </kbd>{' '}
              anywhere to capture.
            </p>
          </div>

          <Button variant="primary" onClick={onOpenQuickCapture} className="px-4 py-2 text-xs shrink-0">
            <Plus size={14} /> Quick Capture
          </Button>
        </div>

        {/* Inbox Zero Progress Bar */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--foreground)]">
              Inbox Zero Progress
            </span>
            <span className="font-mono font-semibold text-[var(--primary)]">
              {activeItems.length === 0
                ? 'Inbox Zero!'
                : `${activeItems.length} to process (${inboxZeroPct}% cleared)`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${inboxZeroPct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'active', label: `Active (${activeItems.length})` },
            { id: 'task', label: 'Task' },
            { id: 'idea', label: 'Idea' },
            { id: 'note', label: 'Note' },
            { id: 'reminder', label: 'Reminder' },
            { id: 'distraction', label: 'Distraction' },
            { id: 'archived', label: `Archived (${archivedItems.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cx(
              'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
              filter === tab.id
                ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Items List */}
      {visibleItems.length === 0 ? (
        <Card className="p-10 text-center space-y-2 border-dashed">
          <CheckCircle2 size={24} className="mx-auto text-[var(--primary)]" />
          <div className="text-sm font-medium text-[var(--foreground)]">
            {filter === 'active' ? 'Inbox Zero achieved' : 'No items in this view'}
          </div>
          <p className="text-xs text-[var(--muted)]">
            {filter === 'active'
              ? 'All captured items have been organized or converted into tasks.'
              : 'Captured items matching this filter will appear here.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.icon;
            return (
              <Card key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                      <Icon size={11} /> {meta.label}
                    </span>
                    {item.priority && (
                      <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] uppercase text-[var(--muted)]">
                        {item.priority}
                      </span>
                    )}
                    {item.category && (
                      <span className="text-[11px] text-[var(--muted)]">{item.category}</span>
                    )}
                    {item.project && (
                      <span className="text-[11px] text-[var(--muted)]">#{item.project}</span>
                    )}
                    {item.dueDate && (
                      <span className="text-[11px] font-mono text-[var(--muted)]">{item.dueDate}</span>
                    )}
                  </div>
                  <div className="text-sm text-[var(--foreground)]">{item.text}</div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {!item.archived && (
                    <>
                      <select
                        aria-label="Change capture type"
                        value={item.type}
                        onChange={(e) => handleChangeType(item.id, e.target.value as CaptureType)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-[11px] text-[var(--foreground-secondary)]"
                      >
                        <option value="task">Task</option>
                        <option value="idea">Idea</option>
                        <option value="note">Note</option>
                        <option value="reminder">Reminder</option>
                        <option value="distraction">Distraction</option>
                      </select>

                      <Button
                        variant="primary"
                        onClick={() => handleConvert(item)}
                        className="px-3 py-1.5 text-[11px]"
                      >
                        <ArrowRightCircle size={12} /> Convert to Task
                      </Button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleArchiveToggle(item.id)}
                    aria-label={item.archived ? 'Restore from archive' : 'Archive item'}
                    title={item.archived ? 'Restore' : 'Archive'}
                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
                  >
                    <Archive size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete item"
                    title="Delete"
                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
