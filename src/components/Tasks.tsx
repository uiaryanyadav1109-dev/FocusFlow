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
} from 'lucide-react';
import type { TaskItem, TaskPriority, TaskStatus, Subtask, Tag } from '../types';
import { send } from '../shared/client';
import { Card, Button, Chip, cx } from './ui';

interface TaskManagerProps {
  tasks: TaskItem[];
  onUpdateTasks: (tasks: TaskItem[]) => void;
}

export function TaskManager({ tasks, onUpdateTasks }: TaskManagerProps) {
  const [viewTab, setViewTab] = useState<'today' | 'upcoming' | 'completed' | 'all'>('today');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Quick task creation form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [tag, setTag] = useState<Tag>('Deep Work');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Subtask input state
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const handleCreateTask = () => {
    if (!title.trim()) return;
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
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
      createdAt: Date.now(),
    };
    onUpdateTasks([newTask, ...tasks]);
    setTitle('');
    setDescription('');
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
    const updated = tasks.map((t) => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subtasks: [...(t.subtasks || []), subtask],
      };
    });
    onUpdateTasks(updated);
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = (taskId: string, subId: string) => {
    const updated = tasks.map((t) => {
      if (t.id !== taskId) return t;
      const nextSubtasks = (t.subtasks || []).map((s) =>
        s.id === subId ? { ...s, completed: !s.completed } : s,
      );
      return { ...t, subtasks: nextSubtasks };
    });
    onUpdateTasks(updated);
  };

  const handleDeleteSubtask = (taskId: string, subId: string) => {
    const updated = tasks.map((t) => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subtasks: (t.subtasks || []).filter((s) => s.id !== subId),
      };
    });
    onUpdateTasks(updated);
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

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Search
      const matchSearch =
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        (t.description && t.description.toLowerCase().includes(search.toLowerCase()));
      if (!matchSearch) return false;

      // Priority filter
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;

      // View tabs
      if (viewTab === 'completed') return t.completed;
      if (viewTab === 'today') {
        return !t.completed && (t.dueDate === todayStr || !t.dueDate);
      }
      if (viewTab === 'upcoming') {
        return !t.completed && t.dueDate && t.dueDate > todayStr;
      }
      return true;
    });
  }, [tasks, search, priorityFilter, viewTab, todayStr]);

  return (
    <div className="space-y-6">
      {/* Header and Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-ink-100 flex items-center gap-2">
            <CheckSquare className="text-focus" size={24} /> Tasks & Micro-Objectives
          </h2>
          <p className="text-xs text-ink-400 mt-1">
            Capture, estimate, and launch focus sessions directly into active distraction shielding.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Chip active={viewTab === 'today'} onClick={() => setViewTab('today')}>
            Today ({tasks.filter((t) => !t.completed && (t.dueDate === todayStr || !t.dueDate)).length})
          </Chip>
          <Chip active={viewTab === 'upcoming'} onClick={() => setViewTab('upcoming')}>
            Upcoming ({tasks.filter((t) => !t.completed && t.dueDate && t.dueDate > todayStr).length})
          </Chip>
          <Chip active={viewTab === 'completed'} onClick={() => setViewTab('completed')}>
            Done ({tasks.filter((t) => t.completed).length})
          </Chip>
          <Chip active={viewTab === 'all'} onClick={() => setViewTab('all')}>
            All ({tasks.length})
          </Chip>
        </div>
      </div>

      {/* Task Creation Box */}
      <Card className="p-5 space-y-4 border-ink-700 bg-ink-900/90 shadow-sm">
        <div className="flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !showAdvanced && handleCreateTask()}
            placeholder="Add a new task or action item..."
            className="flex-1 rounded-lg border border-ink-700 bg-ink-800 px-3.5 py-2 text-sm text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <Button variant="primary" onClick={handleCreateTask} disabled={!title.trim()} className="text-xs">
            <Plus size={15} /> Add Task
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-xs text-ink-400"
            title="Toggle details"
          >
            {showAdvanced ? 'Simple' : 'Details'}
          </Button>
        </div>

        {/* Advanced Task Creation Details */}
        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-ink-800 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-ink-400">Description / Checklist Context</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes or context..."
                className="w-full rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Tag / Category</label>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value as Tag)}
                className="w-full rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-ink-100 focus:outline-none"
              >
                <option value="Deep Work">Deep Work</option>
                <option value="Writing">Writing</option>
                <option value="Study">Study</option>
                <option value="Research">Research</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Estimated Duration</label>
              <select
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-ink-100 focus:outline-none"
              >
                <option value={15}>15m Sprint</option>
                <option value={25}>25m Pomodoro</option>
                <option value={50}>50m Deep Flow</option>
                <option value={90}>90m Ultradian</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
          </div>
        )}
      </Card>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-2.5 text-ink-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-lg border border-ink-700 bg-ink-800/80 pl-9 pr-3 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter size={14} className="text-ink-400" />
          <span className="text-ink-400">Priority:</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-xs text-ink-200 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Only</option>
            <option value="medium">Medium Only</option>
            <option value="low">Low Only</option>
          </select>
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
                : 'Your task list for this view is clean. Create a task above to schedule your next focus block.'}
            </p>
          </Card>
        ) : (
          filteredTasks.map((t) => {
            const isExpanded = expandedTaskId === t.id;
            const subtaskCount = t.subtasks?.length || 0;
            const subtaskDone = t.subtasks?.filter((s) => s.completed).length || 0;

            return (
              <Card
                key={t.id}
                className={cx(
                  'p-4 transition-all hover:border-ink-600 space-y-3',
                  t.completed ? 'opacity-60 bg-ink-900/40' : 'bg-ink-900',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(t.id)}
                      className="text-ink-400 hover:text-focus transition-all duration-200 active:scale-90 shrink-0"
                    >
                      {t.completed ? (
                        <CheckCircle2 size={18} className="text-focus animate-scale-in" />
                      ) : (
                        <Square size={18} className="hover:text-brand-emerald" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={cx(
                          'text-sm font-medium text-ink-100 truncate',
                          t.completed && 'line-through text-ink-400',
                        )}
                      >
                        {t.title}
                      </div>
                      {t.description && (
                        <div className="text-xs text-ink-400 truncate mt-0.5">{t.description}</div>
                      )}
                    </div>
                  </div>

                  {/* Badges and Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cx(
                        'rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                        t.priority === 'high'
                          ? 'bg-rose-500/20 text-rose-300'
                          : t.priority === 'low'
                          ? 'bg-ink-800 text-ink-400'
                          : 'bg-amber-500/20 text-amber-300',
                      )}
                    >
                      {t.priority}
                    </span>

                    {t.estimatedMinutes && (
                      <span className="flex items-center gap-1 rounded bg-ink-800 px-2 py-0.5 text-[11px] text-ink-300">
                        <Clock size={11} /> {t.estimatedMinutes}m
                      </span>
                    )}

                    {t.dueDate && (
                      <span className="flex items-center gap-1 rounded bg-ink-800 px-2 py-0.5 text-[11px] text-ink-300">
                        <Calendar size={11} /> {t.dueDate}
                      </span>
                    )}

                    {!t.completed && (
                      <Button
                        variant="subtle"
                        onClick={() => handleStartSession(t)}
                        className="py-1 px-2.5 text-xs text-focus hover:border-focus/40"
                        title="Start focus timer with this task"
                      >
                        <Play size={12} fill="currentColor" /> Focus
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedTaskId(isExpanded ? null : t.id)}
                      className="p-1.5 text-ink-400 hover:text-ink-200 transition-colors"
                      title="Subtasks"
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(t.id)}
                      className="p-1.5 text-ink-400 hover:text-rose-400 transition-colors"
                      title="Delete task"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Subtask / Checklist Dropdown */}
                {isExpanded && (
                  <div className="pt-3 border-t border-ink-800 space-y-2.5 pl-7">
                    <div className="flex items-center justify-between text-xs text-ink-400">
                      <span className="font-semibold uppercase tracking-wider text-[10px]">
                        Subtasks & Checklist ({subtaskDone}/{subtaskCount})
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
                                className="rounded border-ink-700 text-focus focus:ring-0"
                              />
                              <span
                                className={cx(
                                  s.completed ? 'line-through text-ink-400' : 'text-ink-200',
                                )}
                              >
                                {s.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubtask(t.id, s.id)}
                              className="text-ink-500 hover:text-rose-400 p-0.5"
                            >
                              <Trash2 size={11} />
                            </button>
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
                        className="flex-1 rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-xs text-ink-100 placeholder-ink-400 focus:outline-none"
                      />
                      <Button
                        variant="subtle"
                        onClick={() => handleAddSubtask(t.id)}
                        className="py-1 px-2.5 text-xs"
                      >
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
    </div>
  );
}
