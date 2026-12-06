import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  Edit3,
  Lock,
  Plus,
  Search,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  HabitItem,
  JournalEntry,
  JournalEntryType,
  SessionRecord,
  TaskItem,
} from '../../types';
import { getLocalDateStr } from '../../shared/planner';
import { exportJournalMarkdown, filterJournalEntries } from '../../shared/journal';
import { Button, Card, cx } from '../ui/primitives';

const JOURNAL_DRAFT_KEY = 'focusflow_journal_draft';
const JOURNAL_PIN_KEY = 'focusflow_journal_pin';

async function hashJournalPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`focusflow-journal-pin-v1:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${hex}`;
  }
  return `legacy:${pin}`;
}

interface FocusJournalProps {
  entries: JournalEntry[];
  history: SessionRecord[];
  tasks: TaskItem[];
  habits: HabitItem[];
  onSaveEntries: (entries: JournalEntry[]) => void;
}

export function FocusJournal({
  entries,
  history,
  tasks,
  habits,
  onSaveEntries,
}: FocusJournalProps) {
  const todayKey = getLocalDateStr();
  const [storedPin, setStoredPin] = useState<string | null>(() => {
    try {
      return localStorage.getItem(JOURNAL_PIN_KEY);
    } catch {
      return null;
    }
  });
  const [unlocked, setUnlocked] = useState(!storedPin);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSetupMode, setPinSetupMode] = useState(false);

  const handleUnlock = async () => {
    if (!storedPin) return;
    const candidate = pinInput.trim();
    const hashed = await hashJournalPin(candidate);
    const matchesHash = storedPin.startsWith('sha256:') && hashed === storedPin;
    const matchesLegacy = !storedPin.startsWith('sha256:') && candidate === storedPin;
    if (matchesHash || matchesLegacy) {
      if (matchesLegacy && hashed.startsWith('sha256:')) {
        try {
          localStorage.setItem(JOURNAL_PIN_KEY, hashed);
          setStoredPin(hashed);
        } catch {
          /* ignore storage write error */
        }
      }
      setUnlocked(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleSavePin = async () => {
    const trimmed = pinInput.trim();
    if (trimmed.length < 4) {
      setPinError('PIN must be at least 4 characters.');
      return;
    }
    const hashed = await hashJournalPin(trimmed);
    localStorage.setItem(JOURNAL_PIN_KEY, hashed);
    setStoredPin(hashed);
    setPinInput('');
    setPinError('');
    setPinSetupMode(false);
  };

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Editor state with autosave draft recovery
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<JournalEntryType>('daily');
  const [dateKey, setDateKey] = useState(todayKey);
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5 | undefined>(undefined);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5 | undefined>(undefined);
  const [tagsText, setTagsText] = useState('');
  const [linkedSessionId, setLinkedSessionId] = useState('');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [linkedHabitId, setLinkedHabitId] = useState('');

  // Prompts
  const [workedOn, setWorkedOn] = useState('');
  const [wentWell, setWentWell] = useState('');
  const [distracted, setDistracted] = useState('');
  const [learned, setLearned] = useState('');
  const [nextStep, setNextStep] = useState('');

  // Recover draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(JOURNAL_DRAFT_KEY);
      if (raw && !editingId) {
        const d = JSON.parse(raw) as { title?: string; content?: string };
        if (d.title) setTitle(d.title);
        if (d.content) setContent(d.content);
      }
    } catch {
      /* noop */
    }
  }, []);

  // Autosave draft while typing new entry
  useEffect(() => {
    if (editingId) return;
    try {
      if (title.trim() || content.trim()) {
        localStorage.setItem(JOURNAL_DRAFT_KEY, JSON.stringify({ title, content }));
      } else {
        localStorage.removeItem(JOURNAL_DRAFT_KEY);
      }
    } catch {
      /* noop */
    }
  }, [title, content, editingId]);

  const filteredEntries = useMemo(
    () =>
      filterJournalEntries(entries, {
        query: searchQuery,
        dateKey: filterDate || undefined,
        favoritesOnly,
      }).sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.updatedAt - a.updatedAt),
    [entries, searchQuery, filterDate, favoritesOnly],
  );

  if (!unlocked && storedPin) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center space-y-4">
        <Lock size={28} className="mx-auto text-[var(--primary)]" />
        <h2 className="font-serif text-2xl text-[var(--foreground)]">Private Focus Journal</h2>
        <p className="text-xs text-[var(--muted)]">
          Enter your local journal PIN to view and write entries.
        </p>
        <input
          type="password"
          value={pinInput}
          onChange={(e) => {
            setPinInput(e.target.value);
            if (pinError) setPinError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleUnlock();
          }}
          placeholder="Enter PIN..."
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-2 text-center text-sm"
        />
        {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
        <Button
          variant="primary"
          onClick={() => void handleUnlock()}
          className="w-full py-2 text-xs"
        >
          <Unlock size={13} /> Unlock Journal
        </Button>
      </Card>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setType('daily');
    setDateKey(todayKey);
    setMood(undefined);
    setEnergy(undefined);
    setTagsText('');
    setLinkedSessionId('');
    setLinkedTaskId('');
    setLinkedHabitId('');
    setWorkedOn('');
    setWentWell('');
    setDistracted('');
    setLearned('');
    setNextStep('');
    try {
      localStorage.removeItem(JOURNAL_DRAFT_KEY);
    } catch {
      /* noop */
    }
  };

  const handleSaveEntry = () => {
    if (!title.trim() && !content.trim() && !workedOn.trim()) return;
    const now = Date.now();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const hasPrompts = workedOn || wentWell || distracted || learned || nextStep;
    const payload: JournalEntry = {
      id: editingId || `j-${now}`,
      dateKey,
      title: title.trim() || `${type.charAt(0).toUpperCase() + type.slice(1)} Reflection`,
      content: content.trim(),
      type,
      mood,
      energy,
      tags,
      favorite: editingId ? entries.find((e) => e.id === editingId)?.favorite : false,
      linkedSessionId: linkedSessionId || undefined,
      linkedTaskId: linkedTaskId || undefined,
      linkedHabitId: linkedHabitId || undefined,
      prompts: hasPrompts
        ? {
            workedOn: workedOn.trim() || undefined,
            wentWell: wentWell.trim() || undefined,
            distracted: distracted.trim() || undefined,
            learned: learned.trim() || undefined,
            nextStep: nextStep.trim() || undefined,
          }
        : undefined,
      createdAt: editingId ? entries.find((e) => e.id === editingId)?.createdAt || now : now,
      updatedAt: now,
    };

    if (editingId) {
      onSaveEntries(entries.map((e) => (e.id === editingId ? payload : e)));
    } else {
      onSaveEntries([payload, ...entries]);
    }
    resetForm();
  };

  const handleExportMarkdown = () => {
    const md = exportJournalMarkdown(entries);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-journal-${todayKey}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <BookOpen size={15} /> Focus Journal
          </div>
          <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
            Private Reflections &amp; Session Notes
          </h2>
          <p className="text-xs text-[var(--foreground-secondary)] mt-1">
            Stored strictly on your device. Never logged or sent to AI services.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="subtle"
            onClick={() => setPinSetupMode((v) => !v)}
            className="text-xs px-3 py-2"
          >
            <Lock size={13} /> {storedPin ? 'Manage PIN' : 'Set Privacy Lock'}
          </Button>
          <Button variant="subtle" onClick={handleExportMarkdown} className="text-xs px-3 py-2">
            <Download size={13} /> Export Markdown
          </Button>
        </div>
      </Card>

      {pinSetupMode && (
        <Card className="p-4 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="New 4+ char PIN..."
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          />
          <Button
            variant="primary"
            onClick={() => void handleSavePin()}
            className="text-xs px-3"
          >
            Save PIN
          </Button>
          {pinError && <span className="text-xs text-rose-400">{pinError}</span>}
          {storedPin && (
            <>
              <Button
                variant="subtle"
                onClick={() => {
                  setUnlocked(false);
                  setPinSetupMode(false);
                }}
                className="text-xs px-3"
              >
                Lock Now
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  localStorage.removeItem(JOURNAL_PIN_KEY);
                  setStoredPin(null);
                  setPinSetupMode(false);
                }}
                className="text-xs text-rose-400"
              >
                Remove PIN
              </Button>
            </>
          )}
        </Card>
      )}

      {/* Distraction-Free Editor */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['daily', 'session', 'weekly', 'freeform'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cx(
                  'rounded-xl px-3 py-1 text-xs font-medium capitalize',
                  type === t
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                    : 'border border-[var(--border)] text-[var(--foreground-secondary)]',
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 text-xs"
          />
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Entry title..."
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-2.5 font-serif text-lg text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
        />

        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write freely about your focus, insights, or thoughts... (draft autosaved)"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 text-sm leading-relaxed text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
        />

        {/* Reflection Prompts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <input
            type="text"
            value={workedOn}
            onChange={(e) => setWorkedOn(e.target.value)}
            placeholder="What did I work on?"
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
          <input
            type="text"
            value={wentWell}
            onChange={(e) => setWentWell(e.target.value)}
            placeholder="What went well?"
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
          <input
            type="text"
            value={distracted}
            onChange={(e) => setDistracted(e.target.value)}
            placeholder="What distracted me?"
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
          <input
            type="text"
            value={learned}
            onChange={(e) => setLearned(e.target.value)}
            placeholder="What did I learn?"
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
          <input
            type="text"
            value={nextStep}
            onChange={(e) => setNextStep(e.target.value)}
            placeholder="What should I do next?"
            className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
        </div>

        {/* Optional Links, Mood/Energy & Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <select
            value={linkedSessionId}
            onChange={(e) => setLinkedSessionId(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            <option value="">Link Session (optional)</option>
            {history.slice(0, 15).map((s) => (
              <option key={s.id} value={s.id}>{s.goal}</option>
            ))}
          </select>
          <select
            value={linkedTaskId}
            onChange={(e) => setLinkedTaskId(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            <option value="">Link Task (optional)</option>
            {tasks.slice(0, 20).map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <select
            value={linkedHabitId}
            onChange={(e) => setLinkedHabitId(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            <option value="">Link Habit (optional)</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>{h.title}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={mood ?? ''}
              onChange={(e) =>
                setMood(e.target.value ? (Number(e.target.value) as 1 | 2 | 3 | 4 | 5) : undefined)
              }
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5"
            >
              <option value="">Mood (optional)</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>Mood {n}/5</option>
              ))}
            </select>
            <select
              value={energy ?? ''}
              onChange={(e) =>
                setEnergy(e.target.value ? (Number(e.target.value) as 1 | 2 | 3 | 4 | 5) : undefined)
              }
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5"
            >
              <option value="">Energy (optional)</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>Energy {n}/5</option>
              ))}
            </select>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Tags (comma-separated)..."
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
            />
          </div>

          <div className="flex items-center gap-2">
            {editingId && (
              <Button variant="ghost" onClick={resetForm} className="text-xs">
                Cancel Edit
              </Button>
            )}
            <Button variant="primary" onClick={handleSaveEntry} className="text-xs px-4">
              <Plus size={14} /> {editingId ? 'Update Entry' : 'Save Entry'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Search, Calendar Nav & Entries List */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search journal entries..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 py-2"
          />
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-[var(--muted)]" />
          <input
            type="date"
            aria-label="Filter by date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5"
          />
          {filterDate && (
            <button
              type="button"
              onClick={() => setFilterDate('')}
              className="text-[var(--primary)] hover:underline"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={cx(
              'inline-flex items-center gap-1 rounded-xl border px-3 py-1.5',
              favoritesOnly
                ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
            )}
          >
            <Star size={12} fill={favoritesOnly ? 'currentColor' : 'none'} /> Favorites
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <Card className="p-8 text-center text-xs text-[var(--muted)] border-dashed">
          No journal entries match your current filter.
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => (
            <Card key={entry.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">
                      {entry.type}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)]">{entry.dateKey}</span>
                    {entry.mood && (
                      <span className="text-[11px] text-[var(--muted)]">Mood {entry.mood}/5</span>
                    )}
                    {entry.energy && (
                      <span className="text-[11px] text-[var(--muted)]">Energy {entry.energy}/5</span>
                    )}
                  </div>
                  <h3 className="font-serif text-lg text-[var(--foreground)] mt-1">{entry.title}</h3>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveEntries(
                        entries.map((e) =>
                          e.id === entry.id ? { ...e, favorite: !e.favorite } : e,
                        ),
                      )
                    }
                    aria-label="Toggle favorite"
                    className={cx(
                      'rounded-lg p-1.5',
                      entry.favorite ? 'text-amber-400' : 'text-[var(--muted)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <Star size={14} fill={entry.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setTitle(entry.title);
                      setContent(entry.content);
                      setType(entry.type);
                      setDateKey(entry.dateKey);
                      setMood(entry.mood);
                      setEnergy(entry.energy);
                      setTagsText(entry.tags.join(', '));
                      setWorkedOn(entry.prompts?.workedOn || '');
                      setWentWell(entry.prompts?.wentWell || '');
                      setDistracted(entry.prompts?.distracted || '');
                      setLearned(entry.prompts?.learned || '');
                      setNextStep(entry.prompts?.nextStep || '');
                    }}
                    aria-label="Edit entry"
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveEntries(entries.filter((e) => e.id !== entry.id))}
                    aria-label="Delete entry"
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {entry.content && (
                <p className="text-xs leading-relaxed text-[var(--foreground-secondary)] whitespace-pre-wrap">
                  {entry.content}
                </p>
              )}

              {entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--muted)]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
