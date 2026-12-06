import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, LayoutGrid, RotateCcw, X } from 'lucide-react';
import {
  applyLayoutPreset,
  LAYOUT_PRESETS,
  reorderWidgets,
  WIDGET_REGISTRY,
  type DashboardLayoutConfig,
  type LayoutPresetId,
  type OverviewWidgetId,
  type WidgetSize,
} from '../../shared/dashboardLayout';
import { Button, Card, Toggle, cx } from '../ui/primitives';

interface DashboardCustomizePanelProps {
  draft: DashboardLayoutConfig;
  onChangeDraft: (next: DashboardLayoutConfig) => void;
  onSave: () => void;
  onCancel: () => void;
  onResetDefault: () => void;
}

export function DashboardCustomizePanel({
  draft,
  onChangeDraft,
  onSave,
  onCancel,
  onResetDefault,
}: DashboardCustomizePanelProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const metaById = new Map(WIDGET_REGISTRY.map((w) => [w.id, w]));
  const visibleCount = draft.order.filter((id) => draft.visible[id]).length;

  const handlePresetClick = (presetId: Exclude<LayoutPresetId, 'custom'>) => {
    setConfirmReset(false);
    onChangeDraft(applyLayoutPreset(presetId));
  };

  const handleToggleVisible = (id: OverviewWidgetId, nextVisible: boolean) => {
    onChangeDraft({
      ...draft,
      preset: 'custom',
      visible: { ...draft.visible, [id]: nextVisible },
    });
  };

  const handleSizeChange = (id: OverviewWidgetId, nextSize: WidgetSize) => {
    onChangeDraft({
      ...draft,
      preset: 'custom',
      sizes: { ...draft.sizes, [id]: nextSize },
    });
  };

  const handleMove = (from: number, to: number) => {
    onChangeDraft({
      ...draft,
      preset: 'custom',
      order: reorderWidgets(draft.order, from, to),
    });
  };

  return (
    <Card
      aria-label="Customize Dashboard Panel"
      className="p-5 sm:p-6 space-y-5 border-[var(--primary)] bg-[var(--surface)] shadow-lg animate-fade-in"
    >
      {/* Top Editing Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--primary)]">
            <LayoutGrid size={18} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Customize Dashboard
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Arrange your workspace around the way you work. Preview changes live before saving.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs">
              <span className="text-rose-300">Reset layout?</span>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmReset(false);
                  onResetDefault();
                }}
                className="text-xs py-1 px-2.5"
              >
                Confirm
              </Button>
              <Button
                variant="ghost"
                onClick={() => setConfirmReset(false)}
                className="text-xs py-1 px-2"
              >
                No
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              onClick={() => setConfirmReset(true)}
              className="text-xs py-1.5 px-3"
            >
              <RotateCcw size={13} /> Restore Default
            </Button>
          )}
          <Button variant="subtle" onClick={onCancel} className="text-xs py-1.5 px-3">
            <X size={13} /> Cancel
          </Button>
          <Button variant="primary" onClick={onSave} className="text-xs py-1.5 px-4">
            <Check size={13} /> Save Layout
          </Button>
        </div>
      </div>

      {/* Presets & Density */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Layout Presets
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Layout presets">
            {(Object.keys(LAYOUT_PRESETS) as Exclude<LayoutPresetId, 'custom'>[]).map((pid) => {
              const p = LAYOUT_PRESETS[pid];
              const active = draft.preset === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  title={p.description}
                  aria-pressed={active}
                  onClick={() => handlePresetClick(pid)}
                  className={cx(
                    'rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors',
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                      : 'bg-[var(--background-secondary)] text-[var(--foreground-secondary)] border-[var(--border)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                  )}
                >
                  {p.label}
                </button>
              );
            })}
            {draft.preset === 'custom' && (
              <span className="inline-flex items-center rounded-xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--primary)]">
                Custom
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--muted-foreground)]">
            {visibleCount}/{draft.order.length} visible
          </span>
          <button
            type="button"
            aria-pressed={draft.compact}
            onClick={() =>
              onChangeDraft({ ...draft, preset: 'custom', compact: !draft.compact })
            }
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors"
          >
            Density: {draft.compact ? 'Compact' : 'Comfortable'}
          </button>
        </div>
      </div>

      {/* Drag-and-Drop + Keyboard Widget List */}
      <div className="space-y-2" role="list" aria-label="Dashboard widgets">
        {draft.order.map((wId, idx) => {
          const meta = metaById.get(wId);
          if (!meta) return null;
          const isVisible = draft.visible[wId];
          const isDropTarget = dropIndex === idx && dragIndex !== null && dragIndex !== idx;

          return (
            <div
              key={wId}
              role="listitem"
              onDragOver={(e) => {
                e.preventDefault();
                if (dropIndex !== idx) setDropIndex(idx);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  handleMove(dragIndex, idx);
                }
                setDragIndex(null);
                setDropIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropIndex(null);
              }}
              className={cx(
                'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-xs transition-all',
                isDropTarget
                  ? 'border-[var(--primary)] bg-[var(--accent-soft)] ring-2 ring-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--background-secondary)]',
                !isVisible && 'opacity-65',
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', wId);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Drag handle for ${meta.label}. Use Move Up or Move Down buttons for keyboard reordering.`}
                  className="cursor-grab active:cursor-grabbing rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] shrink-0"
                >
                  <GripVertical size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--foreground)] truncate">{meta.label}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {meta.description}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <select
                  aria-label={`Size for ${meta.label}`}
                  value={draft.sizes[wId] ?? 'standard'}
                  onChange={(e) => handleSizeChange(wId, e.target.value as WidgetSize)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--foreground)]"
                >
                  <option value="compact">Compact</option>
                  <option value="standard">Standard</option>
                  <option value="expanded">Expanded</option>
                </select>

                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label={`Move ${meta.label} up`}
                  onClick={() => handleMove(idx, idx - 1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] disabled:opacity-35"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  disabled={idx === draft.order.length - 1}
                  aria-label={`Move ${meta.label} down`}
                  onClick={() => handleMove(idx, idx + 1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)] disabled:opacity-35"
                >
                  <ArrowDown size={13} />
                </button>

                <Toggle
                  checked={isVisible}
                  onChange={(v) => handleToggleVisible(wId, v)}
                  label={`Show ${meta.label}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
