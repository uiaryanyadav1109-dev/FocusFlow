import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckSquare,
  ChevronDown,
  FileText,
  Lightbulb,
  Plus,
  ShieldAlert,
  X,
  Zap,
} from 'lucide-react';
import type { CaptureType, InboxItem, Tag, TaskPriority } from '../../types';
import { TAGS } from '../../types';
import { cx } from '../ui/primitives';

const DRAFT_STORAGE_KEY = 'focusflow_quick_capture_draft';

const CAPTURE_TYPES: { id: CaptureType; label: string; icon: typeof CheckSquare }[] = [
  { id: 'task', label: 'Task', icon: CheckSquare },
  { id: 'idea', label: 'Idea', icon: Lightbulb },
  { id: 'note', label: 'Note', icon: FileText },
  { id: 'reminder', label: 'Reminder', icon: Bell },
  { id: 'distraction', label: 'Distraction', icon: ShieldAlert },
];

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (item: InboxItem) => void;
}

export function QuickCaptureModal({ open, onClose, onCapture }: QuickCaptureModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState<string>(() => {
    try {
      return localStorage.getItem(DRAFT_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [type, setType] = useState<CaptureType>('task');
  const [showOptions, setShowOptions] = useState(false);
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [category, setCategory] = useState<Tag | ''>('');
  const [dueDate, setDueDate] = useState('');
  const [project, setProject] = useState('');

  // Auto-save draft
  useEffect(() => {
    try {
      if (text) localStorage.setItem(DRAFT_STORAGE_KEY, text);
      else localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      /* noop */
    }
  }, [text]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const item: InboxItem = {
      id: `inbox-${Date.now()}`,
      text: trimmed,
      type,
      priority: priority || undefined,
      category: category || undefined,
      dueDate: dueDate || undefined,
      project: project.trim() || undefined,
      createdAt: Date.now(),
      archived: false,
    };

    onCapture(item);
    setText('');
    setPriority('');
    setCategory('');
    setDueDate('');
    setProject('');
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      /* noop */
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Capture Inbox"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-sm p-4 pt-16 sm:pt-24 animate-backdrop-enter motion-reduce:animate-none"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl space-y-4 animate-modal-enter motion-reduce:animate-none"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Zap size={14} /> Quick Capture
            <span className="rounded-md border border-[var(--border)] bg-[var(--background-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] normal-case">
              Ctrl+Shift+Space
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Capture"
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Single-input fast capture */}
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Capture a task, idea, reminder, or distraction..."
          aria-label="Capture text"
          className="w-full rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
        />

        {/* Capture Type Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CAPTURE_TYPES.map((ct) => {
            const Icon = ct.icon;
            const active = type === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                onClick={() => setType(ct.id)}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                    : 'border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
              >
                <Icon size={12} />
                <span>{ct.label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional Details Toggle */}
        <div>
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ChevronDown
              size={13}
              className={cx('transition-transform', showOptions && 'rotate-180')}
            />
            Optional details (priority, category, date, project)
          </button>

          {showOptions && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                aria-label="Optional priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority | '')}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)]"
              >
                <option value="">Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                aria-label="Optional category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Tag | '')}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)]"
              >
                <option value="">Category</option>
                {TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Optional due date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)]"
              />

              <input
                type="text"
                aria-label="Optional project"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder="Project..."
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder-[var(--muted)]"
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
          <span className="text-[11px] text-[var(--muted)]">
            Draft auto-saved &middot; Timer stays uninterrupted
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!text.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-1.5 text-xs font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-40"
            >
              <Plus size={14} /> Capture
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
