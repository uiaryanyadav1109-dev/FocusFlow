import { useState, useMemo } from 'react';
import {
  CheckSquare,
  Plus,
  Trash2,
  Calendar,
  Clock,
  Search,
  Filter,
  Play,
  CheckCircle2,
  Square,
  ChevronDown,
  ChevronRight,
  ListTodo,
  Repeat,
  Layers,
  Pause,
  Copy,
  Edit3,
  ListTree,
  GripVertical,
  ArrowUp,
  ArrowDown,
  AlertCircle,
} from 'lucide-react';
import type {
  TaskItem,
  TaskPriority,
  TaskStatus,
  Subtask,
  Tag,
  RecurringSchedule,
  RecurrenceFrequency,
  TaskTemplate,
} from '../../types';
import { TAGS } from '../../types';
import { send } from '../../services/client';
import { getLocalDateStr } from '../../shared/planner';
import {
  PREDEFINED_TEMPLATES,
  calculateNextOccurrence,
  createTaskFromTemplate,
  generateDueOccurrences,
} from '../../shared/recurrence';
import { Badge, Card, Button, Chip, ConfirmDialog, cx } from '../ui/primitives';
import { TaskBreakdownModal } from './TaskBreakdownModal';

interface TaskManagerProps {
  tasks: TaskItem[];
  onUpdateTasks: (tasks: TaskItem[]) => void;
  recurringSchedules?: RecurringSchedule[];
  onUpdateSchedules?: (schedules: RecurringSchedule[]) => void;
  customTemplates?: TaskTemplate[];
  onUpdateTemplates?: (templates: TaskTemplate[]) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TaskManager({
  tasks,
  onUpdateTasks,
  recurringSchedules = [],
  onUpdateSchedules,
  customTemplates = [],
  onUpdateTemplates,
}: TaskManagerProps) {
  const todayStr = getLocalDateStr();

  const [viewTab, setViewTab] = useState<
    'inbox' | 'today' | 'upcoming' | 'important' | 'overdue' | 'completed' | 'all' | 'recurring'
  >('today');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Tag>('all');
  const [completionFilter, setCompletionFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [sortBy, setSortBy] = useState<'manual' | 'dueDate' | 'priority' | 'created'>('manual');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<string | null>(null);
  const [titleError, setTitleError] = useState('');

  // Quick task creation form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<string>(todayStr);
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [tag, setTag] = useState<Tag>('Deep Work');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Recurrence form state
  const [isRecurring, setIsRecurring] = useState(false);
  const [recFreq, setRecFreq] = useState<RecurrenceFrequency>('daily');
  const [recInterval, setRecInterval] = useState(1);
  const [recDays, setRecDays] = useState<number[]>([1, 3, 5]);
  const [recEndDate, setRecEndDate] = useState('');

  // Edit recurring occurrence modal state
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editMinutes, setEditMinutes] = useState(25);
  const [editScope, setEditScope] = useState<'one' | 'future'>('one');

  // Templates panel state
  const [showTemplates, setShowTemplates] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplPriority, setTplPriority] = useState<TaskPriority>('medium');
  const [tplEstMin, setTplEstMin] = useState(30);
  const [tplFocusMin, setTplFocusMin] = useState(25);
  const [tplTag, setTplTag] = useState<Tag>('Deep Work');
  const [tplSubtasks, setTplSubtasks] = useState('');
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  // Subtask input state
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [breakdownTask, setBreakdownTask] = useState<TaskItem | null>(null);

  const allTemplates = useMemo(
    () => [...PREDEFINED_TEMPLATES, ...customTemplates],
    [customTemplates],
  );

  const handleCreateTask = () => {
    if (!title.trim()) return;
    const now = Date.now();

    if (isRecurring && onUpdateSchedules) {
      const schedule: RecurringSchedule = {
        id: `rec-${now}`,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        estimatedMinutes,
        tag,
        subtasks: [],
        rule: {
          frequency: recFreq,
          interval: Math.max(1, recInterval),
          daysOfWeek: recFreq === 'weekly' || recFreq === 'custom' ? recDays : undefined,
          startDate: dueDate || todayStr,
          endDate: recEndDate || undefined,
          paused: false,
        },
        createdAt: now,
      };
      const nextSchedules = [schedule, ...recurringSchedules];
      const { newTasks, updatedSchedules } = generateDueOccurrences(nextSchedules, tasks, todayStr);
      onUpdateSchedules(updatedSchedules);
      if (newTasks.length > 0) {
        onUpdateTasks([...newTasks, ...tasks]);
      }
    } else {
      const newTask: TaskItem = {
        id: `task-${now}`,
        title: title.trim(),
        description: description.trim() || undefined,
        completed: false,
        status: 'todo',
        priority,
        dueDate: dueDate || undefined,
        estimatedMinutes,
        actualMinutes: 0,
        subtasks: [],
        tag,
        createdAt: now,
      };
      onUpdateTasks([newTask, ...tasks]);
    }

    setTitle('');
    setDescription('');
    setIsRecurring(false);
    setRecEndDate('');
    setShowAdvanced(false);
  };

  const handleToggleTask = (id: string) => {
    const updated = tasks.map((t) => {
      if (t.id !== id) return t;
      const nextCompleted = !t.completed;
      return {
        ...t,
        completed: nextCompleted,
        status: (nextCompleted ? 'completed' : 'todo') as TaskStatus,
        completedAt: nextCompleted ? Date.now() : undefined,
      };
    });
    onUpdateTasks(updated);
  };

  const handleDeleteTask = (id: string) => {
    onUpdateTasks(tasks.filter((t) => t.id !== id));
  };

  const handleAddSubtask = (taskId: string) => {
    if (!newSubtaskTitle.trim()) return;
    const subtask: Subtask = {
      id: `sub-${Date.now()}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    };
    onUpdateTasks(
      tasks.map((t) => (t.id === taskId ? { ...t, subtasks: [...(t.subtasks || []), subtask] } : t)),
    );
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = (taskId: string, subId: string) => {
    onUpdateTasks(
      tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks || []).map((s) =>
                s.id === subId ? { ...s, completed: !s.completed } : s,
              ),
            }
          : t,
      ),
    );
  };

  const handleDeleteSubtask = (taskId: string, subId: string) => {
    onUpdateTasks(
      tasks.map((t) =>
        t.id === taskId ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subId) } : t,
      ),
    );
  };

  const handleStartSession = (task: TaskItem) => {
    void send({
      type: 'START',
      goal: task.title,
      tag: task.tag || 'Deep Work',
      minutes: task.estimatedMinutes || 25,
      sensitivity: 'moderate',
      tasks: [task],
    });
  };

  const handleUseTemplate = (tpl: TaskTemplate, launchFocus = false) => {
    const created = createTaskFromTemplate(tpl, todayStr);
    onUpdateTasks([created, ...tasks]);
    if (launchFocus) {
      void send({
        type: 'START',
        goal: created.title,
        tag: tpl.tag,
        minutes: tpl.suggestedFocusMinutes || tpl.estimatedMinutes || 25,
        sensitivity: 'moderate',
        tasks: [created],
      });
    }
  };

  const handleSaveCustomTemplate = () => {
    if (!tplName.trim() || !onUpdateTemplates) return;
    const parsedSubtasks = tplSubtasks
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingTemplateId) {
      onUpdateTemplates(
        customTemplates.map((t) =>
          t.id === editingTemplateId
            ? {
                ...t,
                name: tplName.trim(),
                description: tplDesc.trim() || undefined,
                priority: tplPriority,
                estimatedMinutes: tplEstMin,
                suggestedFocusMinutes: tplFocusMin,
                tag: tplTag,
                subtasks: parsedSubtasks,
              }
            : t,
        ),
      );
    } else {
      const next: TaskTemplate = {
        id: `tpl-custom-${Date.now()}`,
        name: tplName.trim(),
        description: tplDesc.trim() || undefined,
        priority: tplPriority,
        estimatedMinutes: tplEstMin,
        suggestedFocusMinutes: tplFocusMin,
        tag: tplTag,
        subtasks: parsedSubtasks,
        isBuiltIn: false,
      };
      onUpdateTemplates([next, ...customTemplates]);
    }

    setTplName('');
    setTplDesc('');
    setTplSubtasks('');
    setEditingTemplateId(null);
  };

  const handleDuplicateTemplate = (tpl: TaskTemplate) => {
    if (!onUpdateTemplates) return;
    const copy: TaskTemplate = {
      ...tpl,
      id: `tpl-custom-${Date.now()}`,
      name: `${tpl.name} (Copy)`,
      isBuiltIn: false,
    };
    onUpdateTemplates([copy, ...customTemplates]);
  };

  const handleDeleteTemplate = (id: string) => {
    if (!onUpdateTemplates) return;
    onUpdateTemplates(customTemplates.filter((t) => t.id !== id));
  };

  const handleOpenEditTask = (task: TaskItem) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditPriority(task.priority || 'medium');
    setEditMinutes(task.estimatedMinutes || 25);
    setEditScope('one');
  };

  const handleSaveTaskEdit = () => {
    if (!editingTask || !editTitle.trim()) return;
    onUpdateTasks(
      tasks.map((t) =>
        t.id === editingTask.id
          ? { ...t, title: editTitle.trim(), priority: editPriority, estimatedMinutes: editMinutes }
          : t,
      ),
    );

    if (editScope === 'future' && editingTask.recurrenceSeriesId && onUpdateSchedules) {
      onUpdateSchedules(
        recurringSchedules.map((s) =>
          s.id === editingTask.recurrenceSeriesId
            ? { ...s, title: editTitle.trim(), priority: editPriority, estimatedMinutes: editMinutes }
            : s,
        ),
      );
    }
    setEditingTask(null);
  };

  const handleToggleSchedulePaused = (id: string) => {
    if (!onUpdateSchedules) return;
    onUpdateSchedules(
      recurringSchedules.map((s) =>
        s.id === id ? { ...s, rule: { ...s.rule, paused: !s.rule.paused } } : s,
      ),
    );
  };

  const handleDeleteSchedule = (id: string) => {
    if (!onUpdateSchedules) return;
    onUpdateSchedules(recurringSchedules.filter((s) => s.id !== id));
  };

  const handleMoveTask = (id: string, direction: -1 | 1) => {
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= tasks.length) return;
    const next = [...tasks];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onUpdateTasks(next);
  };

  const handleDropTask = (targetId: string) => {
    if (!draggedTaskId || draggedTaskId === targetId) return;
    const fromIdx = tasks.findIndex((t) => t.id === draggedTaskId);
    const toIdx = tasks.findIndex((t) => t.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...tasks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateTasks(next);
    setDraggedTaskId(null);
  };

  const handleMoveSubtask = (taskId: string, subId: string, direction: -1 | 1) => {
    onUpdateTasks(
      tasks.map((t) => {
        if (t.id !== taskId || !t.subtasks) return t;
        const idx = t.subtasks.findIndex((s) => s.id === subId);
        const targetIdx = idx + direction;
        if (idx < 0 || targetIdx < 0 || targetIdx >= t.subtasks.length) return t;
        const nextSubs = [...t.subtasks];
        const [moved] = nextSubs.splice(idx, 1);
        nextSubs.splice(targetIdx, 0, moved);
        return { ...t, subtasks: nextSubs };
      }),
    );
  };

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter((t) => !t.completed && Boolean(t.dueDate && t.dueDate < todayStr)).length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, overdue, completionPct };
  }, [tasks, todayStr]);

  const filteredTasks = useMemo(() => {
    const prioWeight: Record<TaskPriority, number> = { high: 3, medium: 2, low: 1 };
    const filtered = tasks.filter((t) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q));
      if (!matchSearch) return false;

      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && (t.tag || 'Deep Work') !== categoryFilter) return false;
      if (completionFilter === 'active' && t.completed) return false;
      if (completionFilter === 'completed' && !t.completed) return false;

      if (viewTab === 'completed') return t.completed;
      if (viewTab === 'important') return !t.completed && t.priority === 'high';
      if (viewTab === 'overdue') return !t.completed && Boolean(t.dueDate && t.dueDate < todayStr);
      if (viewTab === 'inbox') return !t.completed && !t.dueDate;
      if (viewTab === 'today') {
        return !t.completed && (t.dueDate === todayStr || !t.dueDate);
      }
      if (viewTab === 'upcoming') {
        return !t.completed && Boolean(t.dueDate && t.dueDate > todayStr);
      }
      return true;
    });

    if (sortBy === 'manual') return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        return prioWeight[b.priority ?? 'medium'] - prioWeight[a.priority ?? 'medium'];
      }
      if (sortBy === 'dueDate') {
        const da = a.dueDate || '9999-12-31';
        const db = b.dueDate || '9999-12-31';
        return da.localeCompare(db);
      }
      return (b.createdAt ?? 0) - (a.createdAt ?? 0);
    });
  }, [tasks, search, priorityFilter, categoryFilter, completionFilter, sortBy, viewTab, todayStr]);

  return (
    <div className="space-y-6">
      {/* Header and Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-ink-100 flex items-center gap-2">
            <CheckSquare className="text-[var(--sage)]" size={24} /> Tasks &amp; Micro-Objectives
          </h2>
          <p className="text-xs text-ink-400 mt-1">
            Manage one-off tasks, recurring habits, and reusable templates with direct Focus launch.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip active={viewTab === 'inbox'} onClick={() => setViewTab('inbox')}>
            Inbox ({tasks.filter((t) => !t.completed && !t.dueDate).length})
          </Chip>
          <Chip active={viewTab === 'today'} onClick={() => setViewTab('today')}>
            Today ({tasks.filter((t) => !t.completed && (t.dueDate === todayStr || !t.dueDate)).length})
          </Chip>
          <Chip active={viewTab === 'upcoming'} onClick={() => setViewTab('upcoming')}>
            Upcoming ({tasks.filter((t) => !t.completed && Boolean(t.dueDate && t.dueDate > todayStr)).length})
          </Chip>
          <Chip active={viewTab === 'important'} onClick={() => setViewTab('important')}>
            Important ({tasks.filter((t) => !t.completed && t.priority === 'high').length})
          </Chip>
          <Chip active={viewTab === 'overdue'} onClick={() => setViewTab('overdue')}>
            Overdue ({taskStats.overdue})
          </Chip>
          <Chip active={viewTab === 'recurring'} onClick={() => setViewTab('recurring')}>
            Recurring ({recurringSchedules.length})
          </Chip>
          <Chip active={viewTab === 'completed'} onClick={() => setViewTab('completed')}>
            Done ({taskStats.completed})
          </Chip>
          <Chip active={viewTab === 'all'} onClick={() => setViewTab('all')}>
            All ({taskStats.total})
          </Chip>
        </div>
      </div>

      {/* Task Overview Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Tasks', value: String(taskStats.total), tone: 'text-[var(--foreground)]' },
          { label: 'Completed', value: String(taskStats.completed), tone: 'text-[var(--sage)]' },
          { label: 'Pending', value: String(taskStats.pending), tone: 'text-[var(--platinum)]' },
          {
            label: 'Overdue',
            value: String(taskStats.overdue),
            tone: taskStats.overdue > 0 ? 'text-[var(--terracotta)]' : 'text-[var(--muted)]',
          },
          { label: 'Completion', value: `${taskStats.completionPct}%`, tone: 'text-[var(--sage)]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {stat.label}
            </div>
            <div className={cx('font-mono text-xl font-semibold tabular-nums', stat.tone)}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Templates Quick Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--sage)]">
            <Layers size={14} /> Task Templates
          </div>
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="text-xs font-medium text-[var(--sage)] hover:underline"
          >
            {showTemplates ? 'Hide Manager' : 'Manage Templates'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {allTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleUseTemplate(tpl, false)}
                title={`Create "${tpl.name}" task (${tpl.estimatedMinutes}m)`}
                className="font-medium text-[var(--foreground)] hover:text-[var(--primary)]"
              >
                + {tpl.name}
              </button>
              <button
                type="button"
                onClick={() => handleUseTemplate(tpl, true)}
                title={`Start ${tpl.suggestedFocusMinutes}m focus session from "${tpl.name}"`}
                className="rounded-md bg-[var(--accent-soft)] p-1 text-[var(--primary)] hover:opacity-80"
                aria-label={`Start focus from ${tpl.name} template`}
              >
                <Play size={10} fill="currentColor" />
              </button>
            </div>
          ))}
        </div>

        {showTemplates && (
          <div className="border-t border-[var(--border)] pt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Template name..."
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
              />
              <input
                type="text"
                value={tplDesc}
                onChange={(e) => setTplDesc(e.target.value)}
                placeholder="Short description..."
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
              />
              <div className="flex gap-2">
                <select
                  value={tplTag}
                  onChange={(e) => setTplTag(e.target.value as Tag)}
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-2 text-[var(--foreground)]"
                >
                  {TAGS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select
                  value={tplPriority}
                  onChange={(e) => setTplPriority(e.target.value as TaskPriority)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-2 text-[var(--foreground)]"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[var(--muted)]">Est(m):</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={tplEstMin}
                  onChange={(e) => setTplEstMin(Number(e.target.value))}
                  className="w-20 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1.5 text-[var(--foreground)]"
                />
                <label className="text-[var(--muted)]">Focus(m):</label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={tplFocusMin}
                  onChange={(e) => setTplFocusMin(Number(e.target.value))}
                  className="w-20 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1.5 text-[var(--foreground)]"
                />
              </div>
              <textarea
                rows={2}
                value={tplSubtasks}
                onChange={(e) => setTplSubtasks(e.target.value)}
                placeholder="Subtasks (one per line)..."
                className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-[var(--foreground)]"
              />
            </div>

            <div className="flex justify-end gap-2">
              {editingTemplateId && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingTemplateId(null);
                    setTplName('');
                    setTplDesc('');
                    setTplSubtasks('');
                  }}
                  className="text-xs"
                >
                  Cancel Edit
                </Button>
              )}
              <Button variant="primary" onClick={handleSaveCustomTemplate} className="text-xs px-4">
                {editingTemplateId ? 'Update Template' : 'Save Custom Template'}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--foreground)] truncate">{tpl.name}</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {tpl.tag} &middot; {tpl.estimatedMinutes}m &middot; {tpl.subtasks.length} steps
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDuplicateTemplate(tpl)}
                      title="Duplicate template"
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      <Copy size={13} />
                    </button>
                    {!tpl.isBuiltIn && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplateId(tpl.id);
                            setTplName(tpl.name);
                            setTplDesc(tpl.description || '');
                            setTplPriority(tpl.priority);
                            setTplEstMin(tpl.estimatedMinutes);
                            setTplFocusMin(tpl.suggestedFocusMinutes);
                            setTplTag(tpl.tag);
                            setTplSubtasks(tpl.subtasks.join('\n'));
                          }}
                          title="Edit template"
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          title="Delete template"
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Task Creation Box */}
      <Card className="p-5 space-y-4 border-ink-700 bg-ink-900/90 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !showAdvanced) {
                if (!title.trim()) {
                  setTitleError('Please enter a task title.');
                } else {
                  handleCreateTask();
                }
              }
            }}
            placeholder="Add a new task or recurring habit..."
            aria-label="New task title"
            aria-invalid={Boolean(titleError) || undefined}
            className="flex-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-sm text-ink-100 placeholder-ink-400 focus:border-[var(--sage)] focus:outline-none"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            aria-label="New task priority"
            className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <Button
            variant="gold"
            onClick={() => {
              if (!title.trim()) {
                setTitleError('Please enter a task title.');
                return;
              }
              handleCreateTask();
            }}
            className="text-xs"
          >
            <Plus size={15} /> {isRecurring ? 'Add Recurring' : 'Add Task'}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-xs text-ink-400"
          >
            {showAdvanced ? 'Simple' : 'Details & Repeat'}
          </Button>
        </div>
        {titleError && (
          <p role="alert" className="text-xs text-[var(--terracotta)] flex items-center gap-1.5">
            <AlertCircle size={13} /> {titleError}
          </p>
        )}

        {showAdvanced && (
          <div className="space-y-4 pt-2 border-t border-ink-800 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-ink-400">Description / Context</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional notes..."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ink-400">Category</label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value as Tag)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
                >
                  {TAGS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ink-400">Estimated Duration</label>
                <select
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
                >
                  <option value={15}>15m Sprint</option>
                  <option value={25}>25m Pomodoro</option>
                  <option value={50}>50m Deep Flow</option>
                  <option value={90}>90m Ultradian</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ink-400">{isRecurring ? 'Start Date' : 'Due Date'}</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 flex items-end">
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-200">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="rounded border-ink-600"
                  />
                  <Repeat size={13} className="text-focus" />
                  <span>Repeat as Recurring Schedule</span>
                </label>
              </div>
            </div>

            {isRecurring && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)]/50 p-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-ink-400">Frequency</label>
                    <select
                      value={recFreq}
                      onChange={(e) => setRecFreq(e.target.value as RecurrenceFrequency)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekdays">Weekdays (Mon–Fri)</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="custom">Custom Interval</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-ink-400">Every N ({recFreq === 'monthly' ? 'months' : recFreq === 'weekly' ? 'weeks' : 'days'})</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={recInterval}
                      onChange={(e) => setRecInterval(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-ink-400">Optional End Date</label>
                    <input
                      type="date"
                      value={recEndDate}
                      onChange={(e) => setRecEndDate(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100"
                    />
                  </div>
                </div>

                {(recFreq === 'weekly' || recFreq === 'custom') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-ink-400 mr-1">Days:</span>
                    {WEEKDAY_LABELS.map((label, dayIdx) => {
                      const active = recDays.includes(dayIdx);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() =>
                            setRecDays((prev) =>
                              prev.includes(dayIdx)
                                ? prev.filter((d) => d !== dayIdx)
                                : [...prev, dayIdx].sort(),
                            )
                          }
                          className={cx(
                            'rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                            active
                              ? 'bg-focus text-ink-950'
                              : 'border border-[var(--border)] bg-[var(--background-secondary)] text-ink-300',
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Recurring Schedules Tab */}
      {viewTab === 'recurring' ? (
        <div className="space-y-3">
          {recurringSchedules.length === 0 ? (
            <Card className="p-10 text-center space-y-2 border-dashed">
              <Repeat size={28} className="mx-auto text-ink-500 opacity-60" />
              <div className="text-sm font-semibold text-ink-200">No recurring schedules yet</div>
              <p className="text-xs text-ink-400">
                Open &ldquo;Details &amp; Repeat&rdquo; above to create daily, weekday, weekly, or custom recurring tasks.
              </p>
            </Card>
          ) : (
            recurringSchedules.map((sch) => {
              const nextDate = calculateNextOccurrence(sch.rule, todayStr);
              return (
                <Card key={sch.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Repeat size={14} className={sch.rule.paused ? 'text-ink-500' : 'text-focus'} />
                      <span className="text-sm font-medium text-ink-100">{sch.title}</span>
                      {sch.rule.paused && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                          Paused
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-ink-400">
                      {sch.rule.frequency} (every {sch.rule.interval}) &middot; {sch.estimatedMinutes}m &middot;{' '}
                      {nextDate ? `Next: ${nextDate}` : sch.rule.paused ? 'Paused' : 'Ended'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleSchedulePaused(sch.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-ink-700 px-3 py-1.5 text-xs text-ink-200 hover:border-focus"
                    >
                      {sch.rule.paused ? <Play size={12} /> : <Pause size={12} />}
                      <span>{sch.rule.paused ? 'Resume' : 'Pause'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSchedule(sch.id)}
                      className="rounded-lg border border-ink-700 p-1.5 text-ink-400 hover:text-rose-400"
                      title="Delete recurring schedule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        <>
          {/* Search, Filters and Sorting Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="relative w-full lg:w-72">
              <Search size={14} className="absolute left-3 top-2.5 text-ink-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or description..."
                aria-label="Search tasks"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)]/80 pl-9 pr-3 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-[var(--sage)] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Filter size={14} className="text-ink-400" />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
                aria-label="Filter by priority"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | Tag)}
                aria-label="Filter by category"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="all">All Categories</option>
                {TAGS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <select
                value={completionFilter}
                onChange={(e) => setCompletionFilter(e.target.value as 'all' | 'active' | 'completed')}
                aria-label="Filter by completion"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="completed">Completed Only</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'manual' | 'dueDate' | 'priority' | 'created')}
                aria-label="Sort tasks"
                className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="manual">Sort: Manual Order</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
                <option value="created">Sort: Newest</option>
              </select>
              {(search || priorityFilter !== 'all' || categoryFilter !== 'all' || completionFilter !== 'all' || sortBy !== 'manual') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setPriorityFilter('all');
                    setCategoryFilter('all');
                    setCompletionFilter('all');
                    setSortBy('manual');
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Task List */}
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <Card className="p-10 text-center space-y-2">
                <ListTodo size={32} className="mx-auto text-ink-500 opacity-60" />
                <div className="text-sm font-semibold text-ink-200">No tasks found</div>
                <p className="text-xs text-ink-400 max-w-sm mx-auto">
                  {viewTab === 'completed'
                    ? 'No completed tasks yet. Finish a task during a focus session to see it here.'
                    : 'Your task list for this view is clean. Create a task or use a template above.'}
                </p>
              </Card>
            ) : (
              filteredTasks.map((t) => {
                const isExpanded = expandedTaskId === t.id;
                const subtaskCount = t.subtasks?.length || 0;
                const subtaskDone = t.subtasks?.filter((s) => s.completed).length || 0;
                const isOverdue = Boolean(!t.completed && t.dueDate && t.dueDate < todayStr);
                const canReorder = sortBy === 'manual';

                return (
                  <Card
                    key={t.id}
                    className={cx(
                      'p-4 transition-all hover:border-ink-600 space-y-3',
                      t.completed ? 'opacity-65 bg-ink-900/40' : 'bg-ink-900',
                      draggedTaskId === t.id && 'opacity-50 ring-1 ring-[var(--sage)]',
                    )}
                  >
                    <div
                      draggable={canReorder}
                      onDragStart={() => canReorder && setDraggedTaskId(t.id)}
                      onDragOver={(e) => {
                        if (canReorder && draggedTaskId) e.preventDefault();
                      }}
                      onDrop={() => canReorder && handleDropTask(t.id)}
                      onDragEnd={() => setDraggedTaskId(null)}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {canReorder && (
                          <span
                            title="Drag to reorder"
                            className="hidden sm:inline-flex cursor-grab text-[var(--muted)] hover:text-[var(--foreground)] active:cursor-grabbing shrink-0"
                          >
                            <GripVertical size={15} />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleTask(t.id)}
                          aria-label={t.completed ? `Mark "${t.title}" incomplete` : `Complete "${t.title}"`}
                          className="text-ink-400 hover:text-[var(--sage)] transition-all duration-200 active:scale-90 shrink-0"
                        >
                          {t.completed ? (
                            <CheckCircle2 size={18} className="text-[var(--sage)] animate-scale-in" />
                          ) : (
                            <Square size={18} className="hover:text-[var(--sage)]" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cx(
                                'text-sm font-medium text-ink-100 truncate',
                                t.completed && 'line-through text-ink-400',
                              )}
                            >
                              {t.title}
                            </span>
                            {t.tag && (
                              <Badge tone="lavender">{t.tag}</Badge>
                            )}
                            {subtaskCount > 0 && (
                              <span className="text-[10px] font-mono text-[var(--sage)]">
                                {subtaskDone}/{subtaskCount} steps
                              </span>
                            )}
                            {t.recurrenceSeriesId && (
                              <span
                                title="Recurring task occurrence"
                                className="inline-flex items-center gap-1 rounded bg-[var(--sage-soft)] px-1.5 py-0.5 text-[10px] text-[var(--sage)]"
                              >
                                <Repeat size={10} />
                              </span>
                            )}
                          </div>
                          {t.description && (
                            <div className="text-xs text-ink-400 truncate mt-0.5">{t.description}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          tone={
                            t.priority === 'high' ? 'terracotta' : t.priority === 'low' ? 'neutral' : 'gold'
                          }
                        >
                          {t.priority}
                        </Badge>

                        {t.estimatedMinutes && (
                          <span className="hidden sm:flex items-center gap-1 rounded bg-ink-800 px-2 py-0.5 text-[11px] text-ink-300">
                            <Clock size={11} /> {t.estimatedMinutes}m
                          </span>
                        )}

                        {t.dueDate && (
                          <span
                            className={cx(
                              'hidden sm:flex items-center gap-1 rounded px-2 py-0.5 text-[11px]',
                              isOverdue
                                ? 'bg-[var(--terracotta-soft)] text-[var(--terracotta)] font-semibold'
                                : 'bg-ink-800 text-ink-300',
                            )}
                          >
                            <Calendar size={11} /> {isOverdue ? `Overdue · ${t.dueDate}` : t.dueDate}
                          </span>
                        )}

                        {canReorder && (
                          <div className="hidden md:flex items-center">
                            <button
                              type="button"
                              onClick={() => handleMoveTask(t.id, -1)}
                              aria-label={`Move "${t.title}" up`}
                              title="Move up"
                              className="p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTask(t.id, 1)}
                              aria-label={`Move "${t.title}" down`}
                              title="Move down"
                              className="p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>
                        )}

                        {!t.completed && (
                          <>
                            <button
                              type="button"
                              onClick={() => setBreakdownTask(t)}
                              className="p-1.5 text-ink-400 hover:text-[var(--sage)] transition-colors"
                              title="Break down task into smaller steps"
                              aria-label={`Break down ${t.title}`}
                            >
                              <ListTree size={14} />
                            </button>
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() => handleStartSession(t)}
                              title="Start focus timer with this task"
                            >
                              <Play size={12} fill="currentColor" /> Focus
                            </Button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenEditTask(t)}
                          className="p-1.5 text-ink-400 hover:text-ink-200 transition-colors"
                          title="Edit task"
                          aria-label={`Edit ${t.title}`}
                        >
                          <Edit3 size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setExpandedTaskId(isExpanded ? null : t.id)}
                          className="p-1.5 text-ink-400 hover:text-ink-200 transition-colors"
                          title="Subtasks"
                          aria-label={`Toggle subtasks for ${t.title}`}
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTaskId(t.id)}
                          className="p-1.5 text-ink-400 hover:text-rose-400 transition-colors"
                          title="Delete task"
                          aria-label={`Delete ${t.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-ink-800 space-y-2.5 pl-7">
                        <div className="flex items-center justify-between text-xs text-ink-400">
                          <span className="font-semibold uppercase tracking-wider text-[10px]">
                            Subtasks &amp; Checklist ({subtaskDone}/{subtaskCount})
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {t.subtasks && t.subtasks.length > 0 ? (
                            t.subtasks.map((s) => (
                              <div
                                key={s.id}
                                className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded hover:bg-ink-800/50"
                              >
                                <label className="flex items-center gap-2 cursor-pointer flex-1">
                                  <input
                                    type="checkbox"
                                    checked={s.completed}
                                    onChange={() => handleToggleSubtask(t.id, s.id)}
                                    className="rounded border-ink-700 accent-[var(--sage)] focus:ring-0"
                                  />
                                  <span className={cx(s.completed ? 'line-through text-ink-400' : 'text-ink-200')}>
                                    {s.title}
                                  </span>
                                </label>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleMoveSubtask(t.id, s.id, -1)}
                                    aria-label={`Move subtask "${s.title}" up`}
                                    className="p-0.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                                  >
                                    <ArrowUp size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveSubtask(t.id, s.id, 1)}
                                    aria-label={`Move subtask "${s.title}" down`}
                                    className="p-0.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                                  >
                                    <ArrowDown size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSubtask(t.id, s.id)}
                                    className="text-ink-500 hover:text-rose-400 p-0.5"
                                    aria-label={`Delete subtask "${s.title}"`}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-xs text-ink-400 italic">No micro-subtasks added.</div>
                          )}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={newSubtaskTitle}
                            onChange={(e) => setNewSubtaskTitle(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask(t.id)}
                            placeholder="Add a subtask step..."
                            className="flex-1 rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-xs text-ink-100 placeholder-ink-400 focus:outline-none"
                          />
                          <Button variant="subtle" onClick={() => handleAddSubtask(t.id)} className="py-1 px-2.5 text-xs">
                            Add
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Edit Task Modal (with One vs Future Occurrences clarity) */}
      {editingTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Task"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setEditingTask(null)}
        >
          <Card className="w-full max-w-md p-5 space-y-4" onClick={() => undefined}>
            <div onClick={(e) => e.stopPropagation()} className="space-y-4">
              <h3 className="font-serif text-lg text-[var(--foreground)]">Edit Task</h3>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(Number(e.target.value))}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
              </div>

              {editingTask.recurrenceSeriesId && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 space-y-2 text-xs">
                  <div className="font-semibold text-[var(--foreground)]">
                    This is a recurring task occurrence:
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="editScope"
                      checked={editScope === 'one'}
                      onChange={() => setEditScope('one')}
                    />
                    <span>Edit this occurrence only</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="editScope"
                      checked={editScope === 'future'}
                      onChange={() => setEditScope('future')}
                    />
                    <span>Edit this and all future occurrences</span>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setEditingTask(null)} className="text-xs">
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveTaskEdit} className="text-xs px-4">
                  Save Changes
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* AI / Rule-Based Task Breakdown Modal */}
      <TaskBreakdownModal
        task={breakdownTask}
        onClose={() => setBreakdownTask(null)}
        onCreateTasks={(newTasks) => onUpdateTasks([...newTasks, ...tasks])}
        onAddAsSubtasks={(parentId, steps) => {
          onUpdateTasks(
            tasks.map((t) =>
              t.id === parentId
                ? {
                    ...t,
                    subtasks: [
                      ...(t.subtasks || []),
                      ...steps.map((s, idx) => ({
                        id: `sub-bd-${Date.now()}-${idx}`,
                        title: s.title,
                        completed: false,
                      })),
                    ],
                  }
                : t,
            ),
          );
          setExpandedTaskId(parentId);
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteTaskId)}
        onClose={() => setConfirmDeleteTaskId(null)}
        onConfirm={() => {
          if (confirmDeleteTaskId) handleDeleteTask(confirmDeleteTaskId);
          setConfirmDeleteTaskId(null);
        }}
        title="Delete Task?"
        description="This will permanently remove the task and its subtasks from your workspace."
        confirmLabel="Delete Task"
        cancelLabel="Cancel"
        tone="danger"
      />
    </div>
  );
}
