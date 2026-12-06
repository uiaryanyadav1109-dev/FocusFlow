import { useState } from 'react';
import { Layers, Play, Plus, Trash2, Copy } from 'lucide-react';
import type { FocusProfile, Settings, Tag, Sensitivity } from '../../types';
import { send } from '../../services/client';
import { repo } from '../../services/repository';
import { Button, Card } from '../ui/primitives';

export const DEFAULT_PROFILES: FocusProfile[] = [
  {
    id: 'prof-deep-work',
    name: 'Deep Cognitive Work',
    description: 'Long immersion block with strict distraction shielding and 40Hz audio.',
    duration: 50,
    breakDuration: 10,
    sensitivity: 'strict',
    tag: 'Deep Work',
    soundPreset: 'binaural',
  },
  {
    id: 'prof-writing',
    name: 'Writing & Reflection',
    description: '45m calm block with gentle reminders and rainfall ambience.',
    duration: 45,
    breakDuration: 5,
    sensitivity: 'gentle',
    tag: 'Writing',
    soundPreset: 'rain',
  },
  {
    id: 'prof-sprint',
    name: 'Admin & Email Sprint',
    description: '15m high-energy burst to clear pending communications.',
    duration: 15,
    breakDuration: 5,
    sensitivity: 'moderate',
    tag: 'Admin',
    soundPreset: 'pink',
  },
  {
    id: 'prof-ultradian',
    name: '90m Ultradian Flow',
    description: 'Maximum biological focus block with deep brown noise masking.',
    duration: 90,
    breakDuration: 15,
    sensitivity: 'moderate',
    tag: 'Research',
    soundPreset: 'brown',
  },
];

export function FocusProfiles({ settings }: { settings: Settings }) {
  const [profiles, setProfiles] = useState<FocusProfile[]>(() => settings.profiles || DEFAULT_PROFILES);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [duration, setDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  const [sensitivity, setSensitivity] = useState<Sensitivity>('moderate');
  const [tag, setTag] = useState<Tag>('Deep Work');

  const saveProfiles = (updated: FocusProfile[]) => {
    setProfiles(updated);
    void repo.saveSettings({ ...settings, profiles: updated });
  };

  const handleCreate = () => {
    if (!name.trim()) return;
    const newProfile: FocusProfile = {
      id: `custom-prof-${Date.now()}`,
      name: name.trim(),
      description: desc.trim() || 'Custom focus profile',
      duration,
      breakDuration,
      sensitivity,
      tag,
    };
    saveProfiles([...profiles, newProfile]);
    setName('');
    setDesc('');
    setEditingId(null);
  };

  const handleDuplicate = (p: FocusProfile) => {
    const copy: FocusProfile = {
      ...p,
      id: `copy-${Date.now()}`,
      name: `${p.name} (Copy)`,
    };
    saveProfiles([...profiles, copy]);
  };

  const handleDelete = (id: string) => {
    saveProfiles(profiles.filter((p) => p.id !== id));
  };

  const handleStartProfile = (p: FocusProfile) => {
    void send({
      type: 'START',
      goal: `${p.name} Session`,
      tag: p.tag,
      minutes: p.duration,
      sensitivity: p.sensitivity,
      profileId: p.id,
    });
  };

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={20} className="text-focus" />
              <h2 className="font-serif text-2xl text-ink-100">Focus Profiles</h2>
            </div>
            <p className="text-xs text-ink-400 mt-1">
              Save and launch reusable session configurations tailored to specific work modes.
            </p>
          </div>
          <Button variant="primary" onClick={() => setEditingId('new')} className="text-xs">
            <Plus size={14} /> New Profile
          </Button>
        </div>
      </Card>

      {/* Editor Modal / Drawer */}
      {editingId && (
        <Card className="p-5 space-y-4 border-focus/40 bg-focus/5">
          <h3 className="text-sm font-semibold text-ink-100">Create Custom Focus Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-ink-400">Profile Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Thesis Writing Mode"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Description</label>
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="e.g. 50m writing with gentle shielding"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Duration (Minutes)</label>
              <input
                type="number"
                min="5"
                max="180"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Break (Minutes)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={breakDuration}
                onChange={(e) => setBreakDuration(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Intervention Sensitivity</label>
              <select
                value={sensitivity}
                onChange={(e) => setSensitivity(e.target.value as Sensitivity)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              >
                <option value="gentle">Gentle</option>
                <option value="moderate">Moderate</option>
                <option value="strict">Strict</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-ink-400">Tag / Category</label>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value as Tag)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-ink-100 focus:outline-none"
              >
                <option value="Deep Work">Deep Work</option>
                <option value="Writing">Writing</option>
                <option value="Coding">Coding</option>
                <option value="Research">Research</option>
                <option value="Study">Study</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditingId(null)} className="text-xs">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreate} disabled={!name.trim()} className="text-xs">
              Save Profile
            </Button>
          </div>
        </Card>
      )}

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {profiles.map((p) => (
          <Card key={p.id} className="p-5 space-y-4 hover:border-ink-700 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-ink-100 text-sm">{p.name}</h3>
                <p className="text-xs text-ink-400 mt-0.5 leading-relaxed">{p.description}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDuplicate(p)}
                  className="p-1 text-ink-400 hover:text-ink-200 transition-colors"
                  title="Duplicate profile"
                >
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="p-1 text-ink-400 hover:text-rose-400 transition-colors"
                  title="Delete profile"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-ink-800 px-2.5 py-0.5 font-medium tabular-nums text-focus">
                {p.duration}m Focus
              </span>
              <span className="rounded-full bg-ink-800 px-2.5 py-0.5 font-medium tabular-nums text-amber-400">
                {p.breakDuration}m Break
              </span>
              <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-ink-300">
                {p.tag}
              </span>
              <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-ink-300 capitalize">
                {p.sensitivity} Shield
              </span>
            </div>

            <Button variant="primary" className="w-full text-xs" onClick={() => handleStartProfile(p)}>
              <Play size={13} /> Launch {p.duration}m Session
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
