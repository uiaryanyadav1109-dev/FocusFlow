import { useState, useEffect, useRef } from 'react';
import { Brain, Check, Plus, Trash2, ArrowRightCircle, CheckCircle2, Circle } from 'lucide-react';
import { send } from '../../services/client';
import { repo } from '../../services/repository';
import type { ScratchpadItem, TaskItem } from '../../types';
import { cx } from '../ui/primitives';

interface ScratchpadProps {
  initialText?: string;
  initialItems?: ScratchpadItem[];
  compact?: boolean;
}

export function Scratchpad({ initialText = '', initialItems, compact = false }: ScratchpadProps) {
  const [items, setItems] = useState<ScratchpadItem[]>(() => {
    if (initialItems && initialItems.length > 0) return initialItems;
    // Migrate legacy plain text into items if available
    if (initialText.trim()) {
      return initialText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text, idx) => ({
          id: `legacy-${idx}-${Date.now()}`,
          text,
          handled: false,
          createdAt: Date.now(),
        }));
    }
    return [];
  });

  const [inputVal, setInputVal] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const debounceTimer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync when session props reload from storage
  useEffect(() => {
    if (initialItems && initialItems.length > 0) {
      setItems(initialItems);
    }
  }, [initialItems]);

  // Persist items with debounce to session repository
  const persist = (nextItems: ScratchpadItem[]) => {
    setItems(nextItems);
    setSaveStatus('saving');

    if (debounceTimer.current) {
      window.clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = window.setTimeout(async () => {
      await send({ type: 'UPDATE_SCRATCHPAD_ITEMS', items: nextItems });
      // Keep legacy plain text updated for backwards compatibility
      const plain = nextItems.map((i) => (i.handled ? `[x] ${i.text}` : `[ ] ${i.text}`)).join('\n');
      await send({ type: 'UPDATE_SCRATCHPAD', text: plain });

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 1800);
    }, 400);
  };

  // Add thought
  const handleAdd = () => {
    const trimmed = inputVal.trim();
    if (!trimmed) return;
    const newItem: ScratchpadItem = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      text: trimmed,
      handled: false,
      createdAt: Date.now(),
    };
    persist([...items, newItem]);
    setInputVal('');
    inputRef.current?.focus();
  };

  // Toggle handled status
  const handleToggleHandled = (id: string) => {
    const updated = items.map((i) => (i.id === id ? { ...i, handled: !i.handled } : i));
    persist(updated);
  };

  // Delete item
  const handleDelete = (id: string) => {
    const updated = items.filter((i) => i.id !== id);
    persist(updated);
  };

  // Move item into session task list
  const handleMoveToTask = async (item: ScratchpadItem) => {
    const s = await repo.getSession();
    if (!s) return;

    const newTask: TaskItem = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: item.text,
      completed: false,
      priority: 'medium',
    };

    const existingTasks = s.tasks ?? [];
    const updatedTasks = [...existingTasks, newTask];

    // Remove from scratchpad and add to tasks
    const updatedItems = items.filter((i) => i.id !== item.id);
    persist(updatedItems);
    await send({ type: 'UPDATE_TASKS', tasks: updatedTasks });
  };

  return (
    <div
      className={cx(
        'rounded-2xl border transition-all',
        compact
          ? 'border-ink-800 bg-ink-950/80 p-3 max-w-sm w-full'
          : 'border-ink-700 bg-ink-900/90 p-4 backdrop-blur-sm',
      )}
    >
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-300">
          <Brain size={14} className="text-nudge" />
          <span>{compact ? 'Thought Parking Lot' : 'Distraction Parking Lot'}</span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          {saveStatus === 'saving' && <span className="text-ink-400">Saving...</span>}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-focus">
              <Check size={12} /> Saved
            </span>
          )}
          {items.length > 0 && (
            <span className="text-ink-400 font-mono">
              {items.filter((i) => i.handled).length}/{items.length}
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <p className="mb-2.5 text-xs text-ink-400">
          Capture distracting thoughts here without losing focus. Process them or turn them into tasks.
        </p>
      )}

      {/* Input Field */}
      <div className="flex gap-1.5 mb-2.5">
        <input
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          placeholder="Capture a thought (press Enter)..."
          className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)]/80 px-3 py-1.5 text-xs text-ink-100 placeholder:text-ink-500 focus:border-nudge/50 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!inputVal.trim()}
          className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-ink-300 hover:text-focus disabled:opacity-40 transition-colors"
          title="Add thought"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Captured Thoughts List */}
      <div className={cx('space-y-1.5 overflow-y-auto', compact ? 'max-h-36' : 'max-h-48')}>
        {items.length === 0 ? (
          <div className="py-2 text-center text-[11px] text-ink-400">
            No parked distractions. Your mind is clear.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={cx(
                'group flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                item.handled
                  ? 'border-ink-800/80 bg-ink-950/40 text-ink-400'
                  : 'border-ink-800 bg-ink-900 text-ink-100 hover:border-ink-700',
              )}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => handleToggleHandled(item.id)}
                  className="shrink-0 text-ink-400 hover:text-focus transition-colors"
                  title={item.handled ? 'Mark as pending' : 'Mark as handled'}
                >
                  {item.handled ? (
                    <CheckCircle2 size={13} className="text-focus" />
                  ) : (
                    <Circle size={13} />
                  )}
                </button>
                <span className={cx('truncate', item.handled && 'line-through text-ink-400')}>
                  {item.text}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                {!item.handled && (
                  <button
                    type="button"
                    onClick={() => handleMoveToTask(item)}
                    className="p-1 text-ink-400 hover:text-focus transition-colors"
                    title="Convert to action task"
                  >
                    <ArrowRightCircle size={13} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1 text-ink-400 hover:text-rose-400 transition-colors"
                  title="Delete thought"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
