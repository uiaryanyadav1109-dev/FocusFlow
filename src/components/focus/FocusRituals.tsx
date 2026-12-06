import { useMemo, useState } from 'react';
import {
  Bell,
  CheckSquare,
  Clock,
  Copy,
  Edit3,
  Flame,
  Headphones,
  Maximize2,
  Play,
  Plus,
  Shield,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  FocusRitual,
  RitualCompletion,
  Sensitivity,
  Tag,
  TaskItem,
} from '../../types';
import { TAGS } from '../../types';
import { audioEngine, MIX_PRESETS } from '../../services/audio';
import { send } from '../../services/client';
import { PRESET_RITUALS, getRitualTotalMinutes } from '../../shared/rituals';
import { Button, Card, cx } from '../ui/primitives';

interface FocusRitualsProps {
  customRituals: FocusRitual[];
  ritualHistory: RitualCompletion[];
  tasks: TaskItem[];
  defaultRitualId?: string;
  onUpdateRituals: (rituals: FocusRitual[]) => void;
  onSetDefaultRitual: (ritualId: string) => void;
  onRecordCompletion: (entry: RitualCompletion) => void;
  onSessionStarted: () => void;
}

export function FocusRituals({
  customRituals,
  ritualHistory,
  tasks,
  defaultRitualId,
  onUpdateRituals,
  onSetDefaultRitual,
  onRecordCompletion,
  onSessionStarted,
}: FocusRitualsProps) {
  const allRituals = useMemo(() => {
    const merged = [...PRESET_RITUALS, ...customRituals];
    if (!defaultRitualId) return merged;
    return merged.map((r) => ({ ...r, isDefault: r.id === defaultRitualId }));
  }, [customRituals, defaultRitualId]);

  const [launchingRitual, setLaunchingRitual] = useState<FocusRitual | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [intention, setIntention] = useState('');

  // Custom ritual editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [focusMinutes, setFocusMinutes] = useState(45);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(15);
  const [tag, setTag] = useState<Tag>('Deep Work');
  const [sensitivity, setSensitivity] = useState<Sensitivity>('moderate');
  const [zenMode, setZenMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [ambientPresetId, setAmbientPresetId] = useState('none');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [checklistText, setChecklistText] = useState(
    'Choose task\nClose distractions\nSet intention\nBegin',
  );
  const [defaultIntention, setDefaultIntention] = useState('');

  const openEditor = (ritual?: FocusRitual) => {
    if (ritual && !ritual.isBuiltIn) {
      setEditingId(ritual.id);
      setName(ritual.name);
      setDescription(ritual.description);
      setFocusMinutes(ritual.focusMinutes);
      setShortBreakMinutes(ritual.shortBreakMinutes);
      setLongBreakMinutes(ritual.longBreakMinutes);
      setTag(ritual.tag);
      setSensitivity(ritual.sensitivity);
      setZenMode(ritual.zenMode);
      setFullscreen(ritual.fullscreen);
      setAmbientPresetId(ritual.ambientPresetId || 'none');
      setNotificationsEnabled(ritual.notificationsEnabled);
      setChecklistText(ritual.checklist.join('\n'));
      setDefaultIntention(ritual.defaultIntention || '');
    } else {
      setEditingId(null);
      setName('');
      setDescription('');
      setFocusMinutes(45);
      setShortBreakMinutes(5);
      setLongBreakMinutes(15);
      setTag('Deep Work');
      setSensitivity('moderate');
      setZenMode(false);
      setFullscreen(false);
      setAmbientPresetId('none');
      setNotificationsEnabled(true);
      setChecklistText('Choose task\nClose distractions\nSet intention\nBegin');
      setDefaultIntention('');
    }
    setEditorOpen(true);
  };

  const handleSaveRitual = () => {
    if (!name.trim()) return;
    const checklist = checklistText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: FocusRitual = {
      id: editingId || `ritual-custom-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Custom focus routine.',
      focusMinutes,
      shortBreakMinutes,
      longBreakMinutes,
      tag,
      sensitivity,
      zenMode,
      fullscreen,
      ambientPresetId: ambientPresetId === 'none' ? undefined : ambientPresetId,
      notificationsEnabled,
      checklist,
      defaultIntention: defaultIntention.trim() || undefined,
      isBuiltIn: false,
    };

    if (editingId) {
      onUpdateRituals(customRituals.map((r) => (r.id === editingId ? payload : r)));
    } else {
      onUpdateRituals([payload, ...customRituals]);
    }
    setEditorOpen(false);
  };

  const handleDuplicate = (ritual: FocusRitual) => {
    const copy: FocusRitual = {
      ...ritual,
      id: `ritual-custom-${Date.now()}`,
      name: `${ritual.name} (Copy)`,
      isBuiltIn: false,
      isDefault: false,
    };
    onUpdateRituals([copy, ...customRituals]);
  };

  const handleDelete = (id: string) => {
    onUpdateRituals(customRituals.filter((r) => r.id !== id));
  };

  const executeRitualStart = async (
    ritual: FocusRitual,
    chosenIntention?: string,
    taskId?: string,
  ) => {
    if (ritual.ambientPresetId && ritual.ambientPresetId !== 'none') {
      const preset = MIX_PRESETS.find((p) => p.id === ritual.ambientPresetId);
      if (preset) audioEngine.applyPreset(preset);
    }

    if (ritual.fullscreen && typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        /* ignore if blocked by browser */
      }
    }

    const linkedTask = tasks.find((t) => t.id === taskId);
    const goal =
      linkedTask?.title || chosenIntention?.trim() || ritual.defaultIntention || ritual.name;

    onRecordCompletion({
      id: `rc-${Date.now()}`,
      ritualId: ritual.id,
      ritualName: ritual.name,
      completedAt: Date.now(),
      intention: chosenIntention?.trim() || ritual.defaultIntention,
    });

    await send({
      type: 'START',
      goal,
      tag: linkedTask?.tag || ritual.tag,
      minutes: ritual.focusMinutes,
      sensitivity: ritual.sensitivity,
      tasks: linkedTask ? [linkedTask] : undefined,
    });

    setLaunchingRitual(null);
    onSessionStarted();
  };

  const openLaunchChecklist = (ritual: FocusRitual) => {
    setLaunchingRitual(ritual);
    setCheckedSteps({});
    setSelectedTaskId('');
    setIntention(ritual.defaultIntention || '');
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Flame size={15} /> Focus Rituals
          </div>
          <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
            Repeatable Routines for Deep Work
          </h2>
          <p className="text-xs text-[var(--foreground-secondary)] mt-1">
            Launch timer, ambient audio, shielding, and intention in one click—or step through a quick checklist.
          </p>
        </div>

        <Button variant="primary" onClick={() => openEditor()} className="text-xs px-4 py-2 shrink-0">
          <Plus size={14} /> Custom Ritual
        </Button>
      </Card>

      {/* Ritual Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allRituals.map((ritual) => {
          const totalMins = getRitualTotalMinutes(ritual);
          return (
            <Card
              key={ritual.id}
              className={cx(
                'p-5 flex flex-col justify-between space-y-4',
                ritual.isDefault && 'border-[var(--border-hover)]',
              )}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-lg text-[var(--foreground)]">{ritual.name}</h3>
                      {ritual.isDefault && (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--foreground-secondary)] mt-0.5">
                      {ritual.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetDefaultRitual(ritual.id)}
                    aria-label={`Set ${ritual.name} as default ritual`}
                    title="Set as default ritual"
                    className={cx(
                      'rounded-lg p-1.5 transition-colors',
                      ritual.isDefault
                        ? 'text-[var(--primary)]'
                        : 'text-[var(--muted)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <Star size={14} fill={ritual.isDefault ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5">
                    <Clock size={10} /> {ritual.focusMinutes}m + {ritual.shortBreakMinutes}m break ({totalMins}m)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5">
                    <Shield size={10} /> {ritual.sensitivity}
                  </span>
                  {ritual.zenMode && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5">
                      <Maximize2 size={10} /> Zen
                    </span>
                  )}
                  {ritual.ambientPresetId && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5">
                      <Headphones size={10} /> Audio
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(ritual)}
                    title="Duplicate ritual"
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <Copy size={13} />
                  </button>
                  {!ritual.isBuiltIn && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditor(ritual)}
                        title="Edit ritual"
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ritual.id)}
                        title="Delete ritual"
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400"
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="subtle"
                    onClick={() => openLaunchChecklist(ritual)}
                    className="px-2.5 py-1.5 text-[11px]"
                  >
                    Checklist
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => void executeRitualStart(ritual)}
                    className="px-3 py-1.5 text-[11px]"
                  >
                    <Play size={11} fill="currentColor" /> Start
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Completed Ritual History */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          <Sparkles size={14} /> Recent Ritual Runs ({ritualHistory.length})
        </div>
        {ritualHistory.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            Start any ritual above to record your routine history.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ritualHistory.slice(0, 6).map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs"
              >
                <div className="font-medium text-[var(--foreground)]">{h.ritualName}</div>
                <div className="text-[11px] text-[var(--muted)] truncate">
                  {h.intention || 'Standard ritual run'} &middot;{' '}
                  {new Date(h.completedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Preparation Checklist Modal */}
      {launchingRitual && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ritual Preparation Checklist"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setLaunchingRitual(null)}
        >
          <Card className="w-full max-w-md p-6 space-y-4" onClick={() => undefined}>
            <div onClick={(e) => e.stopPropagation()} className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-xl text-[var(--foreground)]">
                    {launchingRitual.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Estimated total: {getRitualTotalMinutes(launchingRitual)}m
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLaunchingRitual(null)}
                  className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <label className="font-medium text-[var(--foreground)]">Target Task (optional)</label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                >
                  <option value="">Use ritual intention / default</option>
                  {tasks
                    .filter((t) => !t.completed)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-2 text-xs">
                <label className="font-medium text-[var(--foreground)]">Session Intention</label>
                <input
                  type="text"
                  value={intention}
                  onChange={(e) => setIntention(e.target.value)}
                  placeholder="What outcome matters in this block?"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
              </div>

              {launchingRitual.checklist.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Optional Preparation Steps
                  </div>
                  {launchingRitual.checklist.map((step, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedSteps[idx])}
                        onChange={() =>
                          setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                      />
                      <span className={cx(checkedSteps[idx] && 'line-through text-[var(--muted)]')}>
                        {step}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="ghost"
                  onClick={() => void executeRitualStart(launchingRitual, intention, selectedTaskId)}
                  className="text-xs"
                >
                  Skip &amp; Begin
                </Button>
                <Button
                  variant="primary"
                  onClick={() => void executeRitualStart(launchingRitual, intention, selectedTaskId)}
                  className="text-xs px-4"
                >
                  <Play size={13} fill="currentColor" /> Begin Ritual
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Custom Ritual Editor Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Custom Ritual Editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setEditorOpen(false)}
        >
          <Card className="w-full max-w-lg p-6 space-y-4 my-auto" onClick={() => undefined}>
            <div onClick={(e) => e.stopPropagation()} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl text-[var(--foreground)]">
                  {editingId ? 'Edit Ritual' : 'Create Custom Ritual'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ritual name..."
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description..."
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
                <label className="space-y-1">
                  <span className="text-[var(--muted)]">Focus (min)</span>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={focusMinutes}
                    onChange={(e) => setFocusMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-[var(--foreground)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--muted)]">Short / Long Break (min)</span>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={shortBreakMinutes}
                      onChange={(e) => setShortBreakMinutes(Number(e.target.value))}
                      className="w-1/2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1.5 text-[var(--foreground)]"
                    />
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={longBreakMinutes}
                      onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
                      className="w-1/2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1.5 text-[var(--foreground)]"
                    />
                  </div>
                </label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value as Tag)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                >
                  {TAGS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select
                  value={sensitivity}
                  onChange={(e) => setSensitivity(e.target.value as Sensitivity)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                >
                  <option value="gentle">Gentle Shielding</option>
                  <option value="moderate">Moderate Shielding</option>
                  <option value="strict">Strict Shielding</option>
                </select>
                <select
                  value={ambientPresetId}
                  onChange={(e) => setAmbientPresetId(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                >
                  <option value="none">No Ambient Audio</option>
                  {MIX_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={zenMode} onChange={(e) => setZenMode(e.target.checked)} />
                  <span>Zen Mode</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={fullscreen} onChange={(e) => setFullscreen(e.target.checked)} />
                  <span>Fullscreen Focus</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  />
                  <Bell size={12} /> <span>Enable session completion alerts</span>
                </label>

                <input
                  type="text"
                  value={defaultIntention}
                  onChange={(e) => setDefaultIntention(e.target.value)}
                  placeholder="Default intention..."
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
                <textarea
                  rows={3}
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  placeholder="Preparation checklist (one step per line)..."
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setEditorOpen(false)} className="text-xs">
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveRitual} disabled={!name.trim()} className="text-xs px-4">
                  <CheckSquare size={13} /> Save Ritual
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
