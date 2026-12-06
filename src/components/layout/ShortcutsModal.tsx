import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Keyboard, RotateCcw, Search, X } from 'lucide-react';
import {
  detectShortcutConflicts,
  formatComboForPlatform,
  getEffectiveShortcuts,
  normalizeKeyboardEvent,
} from '../../shared/shortcuts';
import { Button, Card, cx } from '../ui/primitives';

interface ShortcutsModalProps {
  open: boolean;
  overrides: Record<string, string>;
  onClose: () => void;
  onSaveOverrides: (overrides: Record<string, string>) => void;
}

export function ShortcutsModal({
  open,
  overrides,
  onClose,
  onSaveOverrides,
}: ShortcutsModalProps) {
  const [search, setSearch] = useState('');
  const [recordingId, setRecordingId] = useState<string | null>(null);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/i.test(navigator.platform);

  const shortcuts = useMemo(() => getEffectiveShortcuts(overrides), [overrides]);
  const conflicts = useMemo(() => detectShortcutConflicts(shortcuts), [shortcuts]);

  useEffect(() => {
    if (!open || !recordingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingId(null);
        return;
      }
      const combo = normalizeKeyboardEvent(e);
      if (!combo || ['ctrl', 'alt', 'shift'].includes(combo)) return;
      onSaveOverrides({ ...overrides, [recordingId]: combo });
      setRecordingId(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, recordingId, overrides, onSaveOverrides]);

  useEffect(() => {
    if (!open || recordingId) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, recordingId, onClose]);

  if (!open) return null;

  const filtered = shortcuts.filter(
    (s) =>
      s.label.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase()) ||
      s.combo.toLowerCase().includes(search.toLowerCase()),
  );

  const categories = ['Focus', 'Capture & Tasks', 'Navigation', 'System'] as const;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-backdrop-enter motion-reduce:animate-none"
      onClick={onClose}
    >
      <Card className="w-full max-w-2xl p-6 space-y-5 my-auto animate-modal-enter motion-reduce:animate-none">
        <div onClick={(e) => e.stopPropagation()} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Keyboard size={18} className="text-[var(--primary)]" />
              <h2 className="font-serif text-xl text-[var(--foreground)]">
                Keyboard Shortcuts
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => onSaveOverrides({})}
                className="text-xs px-3 py-1.5"
              >
                <RotateCcw size={12} /> Reset Defaults
              </Button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shortcuts modal"
                className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {conflicts.size > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Shortcut conflict detected ({conflicts.size} duplicate key binding
                {conflicts.size === 1 ? '' : 's'}). Click any badge to rebind.
              </span>
            </div>
          )}

          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shortcuts..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-2 text-xs text-[var(--foreground)]"
            />
          </div>

          <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
            {categories.map((cat) => {
              const items = filtered.filter((s) => s.category === cat);
              if (items.length === 0) return null;
              return (
                <div key={cat} className="space-y-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {cat}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((s) => {
                      const hasConflict = conflicts.has(s.combo);
                      const isRec = recordingId === s.id;
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2.5 text-xs"
                        >
                          <span className="text-[var(--foreground)]">{s.label}</span>
                          <button
                            type="button"
                            onClick={() => setRecordingId(isRec ? null : s.id)}
                            className={cx(
                              'rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors',
                              isRec
                                ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                                : hasConflict
                                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)]',
                            )}
                            title="Click to customize shortcut"
                          >
                            {isRec ? 'Press keys...' : formatComboForPlatform(s.combo, isMac)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-[var(--muted)]">
            Shortcuts automatically pause while typing in text fields or modals. Click any key badge to customize it.
          </p>
        </div>
      </Card>
    </div>
  );
}
