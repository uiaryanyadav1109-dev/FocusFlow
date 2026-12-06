import { useEffect, useState } from 'react';
import {
  CheckSquare,
  ListTree,
  Plus,
  RefreshCw,
  Shrink,
  Trash2,
  X,
} from 'lucide-react';
import type { TaskItem, TaskPriority } from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import {
  generateTaskBreakdown,
  type BreakdownStep,
} from '../../shared/taskBreakdown';
import { Button, Card, cx } from '../ui/primitives';

interface TaskBreakdownModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onCreateTasks: (newTasks: TaskItem[]) => void;
  onAddAsSubtasks: (parentTaskId: string, steps: BreakdownStep[]) => void;
}

export function TaskBreakdownModal({
  task,
  onClose,
  onCreateTasks,
  onAddAsSubtasks,
}: TaskBreakdownModalProps) {
  const [steps, setSteps] = useState<BreakdownStep[]>([]);
  const [scheduleSuggestion, setScheduleSuggestion] = useState('');
  const [source, setSource] = useState<'server-ai' | 'rule-based'>('rule-based');
  const [loading, setLoading] = useState(false);
  const [smallerMode, setSmallerMode] = useState(false);
  const [manualTitle, setManualTitle] = useState('');

  const loadBreakdown = async (title: string, smaller: boolean) => {
    setLoading(true);
    const res = await generateTaskBreakdown(title, smaller);
    setSteps(res.steps);
    setScheduleSuggestion(res.scheduleSuggestion);
    setSource(res.source);
    setLoading(false);
  };

  useEffect(() => {
    if (!task) return;
    setSmallerMode(false);
    void loadBreakdown(task.title, false);
  }, [task]);

  if (!task) return null;

  const acceptedSteps = steps.filter((s) => s.accepted && s.title.trim());

  const handleUpdateStep = (id: string, patch: Partial<BreakdownStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAddManualStep = () => {
    if (!manualTitle.trim()) return;
    setSteps((prev) => [
      ...prev,
      {
        id: `step-manual-${Date.now()}`,
        title: manualTitle.trim(),
        estimatedMinutes: 20,
        priority: 'medium',
        accepted: true,
      },
    ]);
    setManualTitle('');
  };

  const handleConfirmCreateTasks = () => {
    if (acceptedSteps.length === 0) return;
    const now = Date.now();
    const todayStr = getLocalDateStr();
    const created: TaskItem[] = acceptedSteps.map((s, idx) => ({
      id: `task-bd-${now}-${idx}`,
      title: s.title.trim(),
      description: `Step ${idx + 1} from: ${task.title}`,
      completed: false,
      status: 'todo',
      priority: s.priority,
      dueDate: task.dueDate || todayStr,
      estimatedMinutes: s.estimatedMinutes,
      actualMinutes: 0,
      subtasks: [],
      tag: task.tag || 'Deep Work',
      createdAt: now,
    }));
    onCreateTasks(created);
    onClose();
  };

  const handleConfirmAddSubtasks = () => {
    if (acceptedSteps.length === 0) return;
    onAddAsSubtasks(task.id, acceptedSteps);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Task Breakdown"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in motion-reduce:animate-none"
      onClick={onClose}
    >
      <Card className="w-full max-w-2xl p-6 space-y-5 my-auto" onClick={() => undefined}>
        <div onClick={(e) => e.stopPropagation()} className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                <ListTree size={14} /> Task Breakdown
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-normal text-[var(--muted)] normal-case">
                  {source === 'server-ai' ? 'Server AI' : 'Rule-based'}
                </span>
              </div>
              <h3 className="font-serif text-xl text-[var(--foreground)]">{task.title}</h3>
              <p className="text-xs text-[var(--muted)]">{scheduleSuggestion}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Task Breakdown"
              className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              <X size={18} />
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="subtle"
              disabled={loading}
              onClick={() => void loadBreakdown(task.title, smallerMode)}
              className="text-xs px-3 py-1.5"
            >
              <RefreshCw size={12} className={cx(loading && 'animate-spin')} /> Regenerate
            </Button>
            <Button
              variant="subtle"
              disabled={loading}
              onClick={() => {
                const nextSmaller = !smallerMode;
                setSmallerMode(nextSmaller);
                void loadBreakdown(task.title, nextSmaller);
              }}
              className="text-xs px-3 py-1.5"
            >
              <Shrink size={12} /> {smallerMode ? 'Standard Steps' : 'Make Steps Smaller'}
            </Button>
          </div>

          {/* Editable Steps List */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {steps.map((step) => (
              <div
                key={step.id}
                className={cx(
                  'flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border p-2.5 text-xs',
                  step.accepted
                    ? 'border-[var(--border)] bg-[var(--background-secondary)]'
                    : 'border-[var(--border)] bg-transparent opacity-50',
                )}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={step.accepted}
                    onChange={(e) => handleUpdateStep(step.id, { accepted: e.target.checked })}
                    aria-label="Accept step"
                  />
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => handleUpdateStep(step.id, { title: e.target.value })}
                    className="flex-1 bg-transparent text-[var(--foreground)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={step.estimatedMinutes}
                    onChange={(e) =>
                      handleUpdateStep(step.id, {
                        estimatedMinutes: Math.max(5, Number(e.target.value)),
                      })
                    }
                    className="w-14 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[11px]"
                  />
                  <span className="text-[11px] text-[var(--muted)]">m</span>
                  <select
                    value={step.priority}
                    onChange={(e) =>
                      handleUpdateStep(step.id, { priority: e.target.value as TaskPriority })
                    }
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px]"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))}
                    aria-label="Remove step"
                    className="rounded p-1 text-[var(--muted)] hover:text-rose-400"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add manual step */}
          <div className="flex gap-2">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddManualStep()}
              placeholder="Add another step manually..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-[var(--foreground)]"
            />
            <Button variant="subtle" onClick={handleAddManualStep} className="text-xs px-3">
              <Plus size={12} /> Add Step
            </Button>
          </div>

          {/* Confirm Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
            <span className="text-[11px] text-[var(--muted)]">
              {acceptedSteps.length} step{acceptedSteps.length === 1 ? '' : 's'} selected &middot; Parent task preserved
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" onClick={onClose} className="text-xs">
                Cancel
              </Button>
              <Button
                variant="subtle"
                disabled={acceptedSteps.length === 0}
                onClick={handleConfirmAddSubtasks}
                className="text-xs px-3.5"
              >
                Add as Subtasks
              </Button>
              <Button
                variant="primary"
                disabled={acceptedSteps.length === 0}
                onClick={handleConfirmCreateTasks}
                className="text-xs px-4"
              >
                <CheckSquare size={13} /> Create Tasks
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
