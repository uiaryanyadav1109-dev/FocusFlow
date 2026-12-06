import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Play,
  Calendar,
  AlertCircle,
  ListChecks,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import type { TaskItem, TaskPriority } from '../../types';
import { Badge, Button, Card, cx } from '../ui/primitives';

type TaskFilter = 'all' | 'pending' | 'upcoming' | 'completed' | 'priority';

interface DashboardTodayTasksProps {
  tasks: TaskItem[];
  onUpdateTasks: (updated: TaskItem[]) => void;
  onStartTaskFocus: (task: TaskItem) => void;
  onOpenFullTasks: () => void;
}

export function DashboardTodayTasks({
  tasks,
  onUpdateTasks,
  onStartTaskFocus,
  onOpenFullTasks,
}: DashboardTodayTasksProps) {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');

  const todayStr = new Date().toISOString().split('T')[0];

  const completedCount = tasks.filter((t) => t.completed).length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    const list = tasks.filter((t) => {
      if (filter === 'pending') return !t.completed;
      if (filter === 'upcoming') return !t.completed && Boolean(t.dueDate && t.dueDate > todayStr);
      if (filter === 'completed') return t.completed;
      if (filter === 'priority') return !t.completed && t.priority === 'high';
      return true;
    });
    return list.slice(0, 6);
  }, [tasks, filter, todayStr]);

  const handleSaveEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    onUpdateTasks(
      tasks.map((t) =>
        t.id === editingId ? { ...t, title: editTitle.trim(), priority: editPriority } : t,
      ),
    );
    setEditingId(null);
  };

  const handleToggleComplete = (id: string) => {
    const updated = tasks.map((t) => {
      if (t.id !== id) return t;
      const nextCompleted = !t.completed;
      return {
        ...t,
        completed: nextCompleted,
        status: (nextCompleted ? 'completed' : 'todo') as TaskItem['status'],
        completedAt: nextCompleted ? Date.now() : undefined,
      };
    });
    onUpdateTasks(updated);
  };

  const handleAddTask = () => {
    if (!newTitle.trim()) return;
    const item: TaskItem = {
      id: `task-${Date.now()}`,
      title: newTitle.trim(),
      completed: false,
      status: 'todo',
      priority: newPriority,
      dueDate: todayStr,
      estimatedMinutes: 25,
      actualMinutes: 0,
      subtasks: [],
      tag: 'Deep Work',
      createdAt: Date.now(),
    };
    onUpdateTasks([item, ...tasks]);
    setNewTitle('');
    setShowAdd(false);
  };

  return (
    <Card className="p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <ListChecks size={14} /> Today&apos;s Tasks
          </div>
          <h3 className="font-serif text-xl text-ink-100 mt-0.5">
            Action Items &amp; Priorities
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="subtle"
            onClick={() => setShowAdd((v) => !v)}
            className="text-xs px-3 py-1.5"
          >
            <Plus size={14} /> Add Task
          </Button>
          <button
            type="button"
            onClick={onOpenFullTasks}
            className="text-xs font-medium text-[var(--sage)] hover:underline px-2"
          >
            All Tasks &rarr;
          </button>
        </div>
      </div>

      {/* Completion Progress Bar */}
      {tasks.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-ink-400">
            <span>
              {completedCount} of {tasks.length} completed
            </span>
            <span className="font-mono text-ink-200 tabular-nums">{completionPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--sage)] transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Inline Add Task Form */}
      {showAdd && (
        <div className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-[var(--ff-border)] bg-elevated/70 p-3 animate-page-enter">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask();
            }}
            placeholder="Task title..."
            aria-label="New task title"
            className="flex-1 rounded-xl border border-[var(--ff-border)] bg-surface px-3 py-2 text-xs text-ink-100 placeholder:text-ink-500 focus:border-brand-emerald/60 focus:outline-none"
          />
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
            aria-label="Task priority"
            className="rounded-xl border border-[var(--ff-border)] bg-surface px-3 py-2 text-xs text-ink-200 focus:border-brand-emerald/60 focus:outline-none"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <Button variant="primary" onClick={handleAddTask} className="text-xs px-4 py-2">
            Save
          </Button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'completed', label: 'Completed' },
            { id: 'priority', label: 'High Priority' },
          ] as { id: TaskFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cx(
              'rounded-full px-3 py-1 text-[11px] font-medium border transition-colors',
              filter === tab.id
                ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Task List (Todoist / Linear hairline-divided rows) */}
      <div>
        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] py-8 px-4 text-center text-xs text-[var(--muted-foreground)]">
            {tasks.length === 0
              ? 'No tasks added yet. Click "Add Task" above to plan your next objective.'
              : 'No tasks match the selected filter.'}
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] divide-y divide-[var(--border)] overflow-hidden">
          {filteredTasks.map((t) => {
            const subtasksTotal = t.subtasks?.length ?? 0;
            const subtasksDone = t.subtasks?.filter((s) => s.completed).length ?? 0;
            const isOverdue = Boolean(t.dueDate && t.dueDate < todayStr && !t.completed);
            const priority = t.priority ?? 'medium';

            return (
              <div
                key={t.id}
                className="group flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[var(--hover-surface)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(t.id)}
                    aria-label={t.completed ? `Mark "${t.title}" incomplete` : `Complete "${t.title}"`}
                    className={cx(
                      'shrink-0 transition-transform active:scale-90',
                      t.completed ? 'text-[var(--primary)]' : 'text-[var(--muted)] hover:text-[var(--primary)]',
                    )}
                  >
                    {t.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>

                  <div className="min-w-0 flex-1">
                    {editingId === t.id ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          aria-label="Edit task title"
                          className="min-w-[140px] flex-1 rounded-lg border border-[var(--border-hover)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--foreground)] focus:outline-none"
                          autoFocus
                        />
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                          aria-label="Edit task priority"
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--foreground)]"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          aria-label="Save task edits"
                          className="rounded-lg bg-[var(--sage-soft)] p-1 text-[var(--sage)] hover:bg-[var(--sage)] hover:text-[var(--sage-foreground)]"
                        >
                          <Check size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel editing"
                          className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          className={cx(
                            'truncate font-medium transition-colors',
                            t.completed ? 'line-through text-[var(--muted)]' : 'text-[var(--foreground)]',
                          )}
                        >
                          {t.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--muted-foreground)]">
                          {t.dueDate && (
                            <span
                              className={cx(
                                'inline-flex items-center gap-1',
                                isOverdue && 'text-rose-400 font-semibold',
                              )}
                            >
                              {isOverdue ? <AlertCircle size={10} /> : <Calendar size={10} />}
                              {isOverdue ? `Overdue (${t.dueDate})` : t.dueDate}
                            </span>
                          )}
                          {subtasksTotal > 0 && (
                            <span>
                              {subtasksDone}/{subtasksTotal} subtasks
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge
                    tone={
                      priority === 'high' ? 'rose' : priority === 'low' ? 'neutral' : 'amber'
                    }
                  >
                    {priority}
                  </Badge>

                  {editingId !== t.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(t.id);
                        setEditTitle(t.title);
                        setEditPriority(priority);
                      }}
                      aria-label={`Edit "${t.title}"`}
                      title="Edit task"
                      className="rounded-lg p-1.5 text-[var(--muted)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-all"
                    >
                      <Pencil size={12} />
                    </button>
                  )}

                  {!t.completed && (
                    <button
                      type="button"
                      onClick={() => onStartTaskFocus(t)}
                      title={`Start focus session for "${t.title}"`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--sage-border)] bg-[var(--sage-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sage)] opacity-85 group-hover:opacity-100 hover:bg-[var(--sage)] hover:text-[var(--sage-foreground)] transition-all"
                    >
                      <Play size={11} fill="currentColor" /> Focus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>
    </Card>
  );
}
