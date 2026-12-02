import { useState } from 'react';
import { Play, Plus, Trash2, CheckSquare } from 'lucide-react';
import { send } from '../shared/client';
import { TAGS, type FocusMode, type Sensitivity, type Settings, type Tag, type TaskItem } from '../shared/types';
import { Button, Chip, Label } from './ui';

interface ModeOption {
  id: FocusMode;
  label: string;
  minutes: number;
  tagline: string;
}

const MODES: ModeOption[] = [
  { id: 'sprint', label: '15m Sprint', minutes: 15, tagline: 'Quick burst to break procrastination' },
  { id: 'pomodoro', label: '25m Pomodoro', minutes: 25, tagline: 'Classic interval with 5m rest' },
  { id: 'flow', label: '50m Deep Flow', minutes: 50, tagline: 'Immersive focus block for hard problems' },
  { id: 'ultradian', label: '90m Ultradian', minutes: 90, tagline: 'Max cognitive endurance session' },
];

export function SessionSetup({ settings, compact }: { settings: Settings; compact?: boolean }) {
  const [goal, setGoal] = useState('');
  const [selectedMode, setSelectedMode] = useState<FocusMode>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(35);
  const [tag, setTag] = useState<Tag>('Study');
  const [sens, setSens] = useState<Sensitivity>(settings.defaultSensitivity);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [showTaskPlanner, setShowTaskPlanner] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const activeMinutes =
    selectedMode === 'custom'
      ? customMinutes
      : MODES.find((m) => m.id === selectedMode)?.minutes ?? 25;

  const sensOptions: { id: Sensitivity; title: string; desc: string }[] = [
    { id: 'gentle', title: 'Gentle nudge', desc: 'A small toast you can easily wave off.' },
    { id: 'moderate', title: 'Moderate', desc: 'A check-in overlay you answer.' },
    { id: 'strict', title: 'Strict pause', desc: `Overlay with a ${settings.strictCooldownSec}s pause before options unlock.` },
  ];

  function addTask() {
    const t = taskInput.trim();
    if (!t) return;
    setTasks([...tasks, { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title: t, completed: false }]);
    setTaskInput('');
  }

  function removeTask(id: string) {
    setTasks(tasks.filter((t) => t.id !== id));
  }

  async function start() {
    if (!goal.trim()) {
      setError('Name one concrete objective you want to finish.');
      return;
    }
    setError('');
    setBusy(true);
    const r = await send({
      type: 'START',
      goal,
      tag,
      minutes: activeMinutes,
      sensitivity: sens,
      mode: selectedMode,
      tasks,
    });
    setBusy(false);
    if (!r.ok) setError(r.error);
  }

  return (
    <div className="space-y-6">
      {/* Objective Input */}
      <div>
        <Label>What is your primary objective?</Label>
        <div className="relative">
          <input
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void start()}
            placeholder="e.g. Build authentication flow & write tests"
            maxLength={140}
            className="w-full rounded-xl border border-ink-600 bg-ink-800/90 px-4 py-3.5 text-[15px] text-ink-100 placeholder:text-ink-500 shadow-inner focus:border-focus focus:outline-none"
          />
        </div>
        {error && <p className="mt-2 text-sm text-nudge">{error}</p>}
      </div>

      {/* Focus Mode Selection */}
      <div>
        <Label>Focus Interval</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMode(m.id)}
              className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                selectedMode === m.id
                  ? 'border-focus/70 bg-focus/15 text-focus shadow-md shadow-focus/10'
                  : 'border-[var(--border)] bg-[var(--background-secondary)]/80 text-ink-300 hover:border-ink-600 hover:text-ink-100'
              }`}
            >
              <div className="text-sm font-semibold">{m.label}</div>
              <div className="mt-0.5 text-[10px] leading-tight text-ink-400 line-clamp-1">{m.tagline}</div>
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <Chip active={selectedMode === 'custom'} onClick={() => setSelectedMode('custom')}>
            Custom Duration
          </Chip>
          {selectedMode === 'custom' && (
            <div className="flex flex-1 items-center gap-3 pl-2">
              <input
                type="range"
                min={5}
                max={180}
                step={5}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="flex-1 accent-focus cursor-pointer"
                aria-label="Custom duration in minutes"
              />
              <span className="w-12 text-right text-sm font-medium tabular-nums text-focus">{customMinutes}m</span>
            </div>
          )}
        </div>
      </div>

      {/* Micro-Tasks Breakdown */}
      <div className="rounded-xl border border-ink-700/80 bg-ink-800/40 p-3.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowTaskPlanner(!showTaskPlanner)}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-200 hover:text-focus"
          >
            <CheckSquare size={14} className="text-focus" />
            <span>Plan Micro-Milestones ({tasks.length})</span>
          </button>
          <span className="text-[11px] text-ink-400">Optional sub-steps</span>
        </div>

        {showTaskPlanner && (
          <div className="mt-3 space-y-2 pt-2 border-t border-ink-700/60">
            {tasks.length > 0 && (
              <ul className="space-y-1.5 mb-2">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg bg-ink-800 px-3 py-1.5 text-xs text-ink-100">
                    <span className="truncate">{t.title}</span>
                    <button
                      type="button"
                      onClick={() => removeTask(t.id)}
                      className="text-ink-400 hover:text-rose-400 p-0.5"
                    >
                      <Trash2 size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <input
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTask())}
                placeholder="e.g. 1. Read documentation"
                className="flex-1 rounded-lg border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-focus"
              />
              <button
                type="button"
                onClick={addTask}
                disabled={!taskInput.trim()}
                className="rounded-lg bg-ink-700 px-3 py-1.5 text-xs font-semibold text-ink-100 hover:bg-ink-600 disabled:opacity-40"
              >
                <Plus size={13} className="inline mr-1" /> Add
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Type of Work */}
      <div>
        <Label>Category</Label>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((t) => (
            <Chip key={t} active={tag === t} onClick={() => setTag(t)}>
              {t}
            </Chip>
          ))}
        </div>
      </div>

      {/* Sensitivity */}
      <div>
        <Label>Distraction Check-in Sensitivity</Label>
        <div className={compact ? 'grid gap-2' : 'grid gap-2 sm:grid-cols-3'}>
          {sensOptions.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={sens === o.id}
              onClick={() => setSens(o.id)}
              className={`rounded-xl border p-3 text-left transition-all ${
                sens === o.id ? 'border-nudge/60 bg-nudge/15 shadow-sm' : 'border-[var(--border)] bg-[var(--background-secondary)]/80 hover:border-ink-600'
              }`}
            >
              <div className={`text-sm font-medium ${sens === o.id ? 'text-nudge' : 'text-ink-100'}`}>{o.title}</div>
              <div className="mt-0.5 text-xs leading-snug text-ink-400">{o.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Start Button */}
      <Button
        variant="primary"
        className="w-full py-3.5 text-[15px] shadow-lg shadow-focus/25 hover:shadow-focus/40"
        disabled={busy}
        onClick={() => void start()}
      >
        <Play size={17} /> Start {activeMinutes}-Minute Focus Session
      </Button>
    </div>
  );
}
