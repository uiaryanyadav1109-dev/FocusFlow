import { useState } from 'react';
import { CheckSquare, Square, Plus, Trash2, ListTodo } from 'lucide-react';
import type { TaskItem } from '../../types';
import { send } from '../../services/client';
import { cx } from '../ui/primitives';

interface TaskChecklistProps {
  tasks: TaskItem[];
  onTasksChange?: (tasks: TaskItem[]) => void;
  syncWithEngine?: boolean;
}

export function TaskChecklist({ tasks, onTasksChange, syncWithEngine }: TaskChecklistProps) {
  const [newTitle, setNewTitle] = useState('');

  const completedCount = tasks.filter((t) => t.completed).length;

  async function update(updated: TaskItem[]) {
    if (onTasksChange) onTasksChange(updated);
    if (syncWithEngine) {
      await send({ type: 'UPDATE_TASKS', tasks: updated });
    }
  }

  function toggle(id: string) {
    const next = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    void update(next);
  }

  function add() {
    const title = newTitle.trim();
    if (!title) return;
    const newTask: TaskItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      title,
      completed: false,
    };
    const next = [...tasks, newTask];
    setNewTitle('');
    void update(next);
  }

  function remove(id: string) {
    const next = tasks.filter((t) => t.id !== id);
    void update(next);
  }

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900/90 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-300">
          <ListTodo size={14} className="text-focus" />
          <span>Micro-Tasks & Steps</span>
        </div>
        {tasks.length > 0 && (
          <span className="rounded-full bg-ink-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-focus">
            {completedCount}/{tasks.length} done
          </span>
        )}
      </div>

      {tasks.length === 0 ? (
        <p className="py-2 text-xs text-ink-400">
          Break your goal into small steps (e.g. &ldquo;Read pages 10–25&rdquo;, &ldquo;Draft introduction&rdquo;).
        </p>
      ) : (
        <ul className="mb-3 space-y-1.5">
          {tasks.map((task) => (
            <li
              key={task.id}
              className={cx(
                'group flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-all',
                task.completed
                  ? 'border-emerald-500/20 bg-emerald-950/20 text-ink-400 line-through'
                  : 'border-ink-700/80 bg-ink-800/60 text-ink-100 hover:border-ink-600',
              )}
            >
              <button
                type="button"
                onClick={() => toggle(task.id)}
                className="shrink-0 text-focus transition-transform active:scale-90"
              >
                {task.completed ? <CheckSquare size={16} /> : <Square size={16} className="text-ink-400" />}
              </button>
              <span className="flex-1 truncate">{task.title}</span>
              <button
                type="button"
                onClick={() => remove(task.id)}
                className="opacity-0 group-hover:opacity-100 text-ink-400 hover:text-rose-400 transition-opacity p-0.5"
                title="Remove step"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="flex gap-2"
      >
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add step or milestone..."
          className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-100 placeholder:text-ink-500 focus:border-focus focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="flex items-center gap-1 rounded-lg bg-ink-700 px-3 py-1.5 text-xs font-semibold text-ink-100 hover:bg-ink-600 disabled:opacity-40 transition-colors"
        >
          <Plus size={14} /> Add
        </button>
      </form>
    </div>
  );
}
