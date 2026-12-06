import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Command, Search, Trash2, X } from 'lucide-react';
import {
  runGlobalSearch,
  type SearchResultCategory,
} from '../../shared/search';
import { COMMAND_REGISTRY, searchCommands, type PaletteCommand } from '../../shared/commandRegistry';
import type {
  HabitItem,
  InboxItem,
  JournalEntry,
  ProjectItem,
  SessionRecord,
  Settings,
  TaskItem,
  TaskTemplate,
} from '../../types';
import { cx } from '../ui/primitives';

const RECENT_SEARCHES_KEY = 'focusflow_recent_searches';
const RECENT_ACTIONS_KEY = 'focusflow_recent_actions';

const CATEGORIES: ('All' | SearchResultCategory)[] = [
  'All',
  'Task',
  'Subtask',
  'Project',
  'Session',
  'Journal',
  'Habit',
  'Note',
  'Template',
  'Quote',
  'Achievement',
  'Setting',
];

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  onExecuteCommand?: (commandId: string) => void;
  tasks: TaskItem[];
  projects: ProjectItem[];
  history: SessionRecord[];
  inboxItems: InboxItem[];
  journalEntries: JournalEntry[];
  habits: HabitItem[];
  customTemplates: TaskTemplate[];
  favoriteQuoteIds: string[];
  settings: Settings;
}

type PaletteEntry =
  | { kind: 'command'; id: string; title: string; subtitle: string; badge: string; hint?: string; command: PaletteCommand }
  | { kind: 'result'; id: string; title: string; subtitle: string; badge: string; route: string };

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[var(--accent-soft)] px-0.5 text-[var(--primary)]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
  onExecuteCommand,
  tasks,
  projects,
  history,
  inboxItems,
  journalEntries,
  habits,
  customTemplates,
  favoriteQuoteIds,
  settings,
}: GlobalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SearchResultCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [recentActionIds, setRecentActionIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_ACTIONS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  const entries: PaletteEntry[] = useMemo(() => {
    const list: PaletteEntry[] = [];

    if (categoryFilter === 'All' && statusFilter === 'all') {
      const cmds = query.trim()
        ? searchCommands(query)
        : [
            ...recentActionIds
              .map((id) => COMMAND_REGISTRY.find((c) => c.id === id))
              .filter((c): c is PaletteCommand => Boolean(c)),
            ...COMMAND_REGISTRY.filter((c) => !recentActionIds.includes(c.id)).slice(0, 6),
          ];

      for (const cmd of cmds.slice(0, 8)) {
        list.push({
          kind: 'command',
          id: `cmd-${cmd.id}`,
          title: cmd.label,
          subtitle: cmd.description,
          badge: cmd.category,
          hint: cmd.shortcutHint,
          command: cmd,
        });
      }
    }

    const searchResults = runGlobalSearch({
      query,
      categoryFilter,
      statusFilter,
      tasks,
      projects,
      history,
      inboxItems,
      journalEntries,
      habits,
      customTemplates,
      favoriteQuoteIds,
      settings,
    });

    for (const sr of searchResults) {
      list.push({
        kind: 'result',
        id: sr.id,
        title: sr.title,
        subtitle: sr.subtitle,
        badge: sr.category,
        route: sr.route,
      });
    }

    return list.slice(0, 40);
  }, [
    query,
    categoryFilter,
    statusFilter,
    recentActionIds,
    tasks,
    projects,
    history,
    inboxItems,
    journalEntries,
    habits,
    customTemplates,
    favoriteQuoteIds,
    settings,
  ]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, categoryFilter, statusFilter]);

  if (!open) return null;

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((r) => r !== clean)].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      /* noop */
    }
  };

  const handleSelectEntry = (entry: PaletteEntry) => {
    if (query.trim()) saveRecentSearch(query);
    if (entry.kind === 'command') {
      const nextIds = [entry.command.id, ...recentActionIds.filter((i) => i !== entry.command.id)].slice(0, 4);
      setRecentActionIds(nextIds);
      try {
        localStorage.setItem(RECENT_ACTIONS_KEY, JSON.stringify(nextIds));
      } catch {
        /* noop */
      }
      onClose();
      onExecuteCommand?.(entry.command.id);
    } else {
      onNavigate(entry.route);
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(Math.max(0, entries.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && entries[selectedIdx]) {
      e.preventDefault();
      handleSelectEntry(entries[selectedIdx]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette and Global Search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-12 sm:pt-20 animate-backdrop-enter motion-reduce:animate-none"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl animate-modal-enter motion-reduce:animate-none"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <Command size={18} className="text-[var(--primary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search tasks, projects, habits, sessions..."
            aria-label="Search commands, tasks, projects, habits, and sessions"
            className="flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="rounded-md px-2 py-0.5 text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors duration-150"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Category & Status Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-2.5 text-xs">
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.slice(0, 7).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cx(
                  'rounded-lg px-2 py-1 text-[11px] font-medium transition-colors',
                  categoryFilter === cat
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)]',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'completed')}
            className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-[11px]"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {/* Recent Searches */}
        {!query.trim() && recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <Clock size={12} className="text-[var(--muted)]" />
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-0.5 text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
                >
                  {term}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setRecentSearches([]);
                localStorage.removeItem(RECENT_SEARCHES_KEY);
              }}
              className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-rose-400"
            >
              <Trash2 size={11} /> Clear
            </button>
          </div>
        )}

        {/* Entries */}
        <div className="max-h-[52vh] overflow-y-auto p-3 space-y-1">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--muted)]">
              <Search size={20} className="mx-auto mb-2 opacity-50" />
              No matching commands or records for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            entries.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleSelectEntry(entry)}
                className={cx(
                  'flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs transition-colors',
                  idx === selectedIdx
                    ? 'bg-[var(--accent-soft)] text-[var(--foreground)]'
                    : 'hover:bg-[var(--hover-surface)] text-[var(--foreground-secondary)]',
                )}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-[var(--foreground)]">
                    <HighlightMatch text={entry.title} query={query} />
                  </div>
                  <div className="truncate text-[11px] text-[var(--muted)]">{entry.subtitle}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {entry.kind === 'command' && entry.hint && (
                    <kbd className="hidden sm:inline-block rounded border border-[var(--border)] bg-[var(--background-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                      {entry.hint}
                    </kbd>
                  )}
                  <span className="rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                    {entry.badge}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] px-5 py-2.5 text-[10px] text-[var(--muted)]">
          <span>↑↓ Navigate · Enter Execute · Esc Close</span>
          <span>Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}
