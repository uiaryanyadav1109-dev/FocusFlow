import type {
  HabitItem,
  InboxItem,
  JournalEntry,
  ProjectItem,
  SessionRecord,
  Settings,
  TaskItem,
  TaskTemplate,
} from '../types';
import { MOTIVATIONAL_QUOTES } from './quotes';
import { PREDEFINED_TEMPLATES } from './recurrence';
import { checkAchievements } from '../utils/gamification';

export type SearchResultCategory =
  | 'Task'
  | 'Subtask'
  | 'Project'
  | 'Session'
  | 'Note'
  | 'Journal'
  | 'Habit'
  | 'Template'
  | 'Quote'
  | 'Achievement'
  | 'Setting';

export interface SearchResultItem {
  id: string;
  category: SearchResultCategory;
  title: string;
  subtitle: string;
  route: string;
  dateKey?: string;
  status?: string;
  tags?: string[];
}

export interface SearchIndexInput {
  query: string;
  categoryFilter?: 'All' | SearchResultCategory;
  statusFilter?: 'all' | 'active' | 'completed';
  dateFilter?: string;
  tagFilter?: string;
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

const SETTING_ITEMS = [
  { id: 'set-goal', title: 'Daily Focus Goal', subtitle: 'Adjust daily target minutes', route: 'settings' },
  { id: 'set-theme', title: 'Theme & Appearance', subtitle: 'Light / Dark mode & reduced motion', route: 'settings' },
  { id: 'set-backup', title: 'Backup, Restore & CSV Export', subtitle: 'Data portability and JSON/CSV backups', route: 'settings' },
  { id: 'set-sync', title: 'Cloud Sync & Account', subtitle: 'Supabase cross-device synchronization', route: 'settings' },
];

export function runGlobalSearch(input: SearchIndexInput): SearchResultItem[] {
  const q = input.query.trim().toLowerCase();
  const results: SearchResultItem[] = [];
  const limitPerCategory = 12;

  const matches = (text: string, tags?: string[], dateKey?: string, status?: string) => {
    if (input.dateFilter && dateKey !== input.dateFilter) return false;
    if (input.statusFilter === 'active' && status === 'completed') return false;
    if (input.statusFilter === 'completed' && status !== 'completed') return false;
    if (input.tagFilter) {
      const tf = input.tagFilter.toLowerCase();
      if (!(tags || []).some((t) => t.toLowerCase().includes(tf))) return false;
    }
    if (!q) return true;
    const hay = `${text} ${(tags || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  };

  const allow = (cat: SearchResultCategory) =>
    !input.categoryFilter || input.categoryFilter === 'All' || input.categoryFilter === cat;

  if (allow('Task')) {
    let count = 0;
    for (const t of input.tasks) {
      const status = t.completed ? 'completed' : 'active';
      const tags = [t.tag || '', t.project || ''].filter(Boolean);
      if (matches(`${t.title} ${t.description || ''}`, tags, t.dueDate, status)) {
        results.push({
          id: `sr-task-${t.id}`,
          category: 'Task',
          title: t.title,
          subtitle: `${t.priority || 'medium'} · ${t.dueDate || 'Unscheduled'}`,
          route: 'tasks',
          dateKey: t.dueDate,
          status,
          tags,
        });
        if (++count >= limitPerCategory) break;
      }
    }
  }

  if (allow('Subtask')) {
    let count = 0;
    for (const t of input.tasks) {
      for (const s of t.subtasks || []) {
        const status = s.completed ? 'completed' : 'active';
        if (matches(`${s.title} ${t.title}`, undefined, t.dueDate, status)) {
          results.push({
            id: `sr-sub-${s.id}`,
            category: 'Subtask',
            title: s.title,
            subtitle: `Subtask of "${t.title}"`,
            route: 'tasks',
            status,
          });
          if (++count >= limitPerCategory) break;
        }
      }
      if (count >= limitPerCategory) break;
    }
  }

  if (allow('Project')) {
    for (const p of input.projects) {
      const status = p.status === 'completed' ? 'completed' : 'active';
      if (matches(`${p.name} ${p.description || ''} ${p.workspace}`, [p.workspace], p.deadline, status)) {
        results.push({
          id: `sr-proj-${p.id}`,
          category: 'Project',
          title: p.name,
          subtitle: `${p.workspace} · ${p.status}`,
          route: 'projects',
          dateKey: p.deadline,
          status,
        });
      }
    }
  }

  if (allow('Session')) {
    let count = 0;
    for (const s of input.history) {
      const dKey = new Date(s.startedAt).toISOString().slice(0, 10);
      const status = s.completed ? 'completed' : 'active';
      if (matches(`${s.goal} ${s.tag}`, [s.tag], dKey, status)) {
        results.push({
          id: `sr-ses-${s.id}`,
          category: 'Session',
          title: s.goal,
          subtitle: `${s.tag} · ${Math.round(s.focusedMs / 60_000)}m`,
          route: 'history',
          dateKey: dKey,
          status,
          tags: [s.tag],
        });
        if (++count >= limitPerCategory) break;
      }
    }
  }

  if (allow('Note')) {
    for (const n of input.inboxItems) {
      if (matches(`${n.text} ${n.type}`, n.category ? [n.category] : undefined, n.dueDate)) {
        results.push({
          id: `sr-inb-${n.id}`,
          category: 'Note',
          title: n.text,
          subtitle: `Inbox (${n.type})`,
          route: 'inbox',
        });
      }
    }
  }

  if (allow('Journal')) {
    for (const j of input.journalEntries) {
      if (matches(`${j.title} ${j.content}`, j.tags, j.dateKey)) {
        results.push({
          id: `sr-j-${j.id}`,
          category: 'Journal',
          title: j.title,
          subtitle: `${j.dateKey} · ${j.type}`,
          route: 'journal',
          dateKey: j.dateKey,
          tags: j.tags,
        });
      }
    }
  }

  if (allow('Habit')) {
    for (const h of input.habits) {
      if (matches(`${h.title} ${h.category}`, [h.category])) {
        results.push({
          id: `sr-hab-${h.id}`,
          category: 'Habit',
          title: h.title,
          subtitle: `${h.category} · ${h.targetCount}/${h.targetPeriod}`,
          route: 'habits',
          tags: [h.category],
        });
      }
    }
  }

  if (allow('Template')) {
    for (const tpl of [...PREDEFINED_TEMPLATES, ...input.customTemplates]) {
      if (matches(`${tpl.name} ${tpl.description || ''}`, [tpl.tag])) {
        results.push({
          id: `sr-tpl-${tpl.id}`,
          category: 'Template',
          title: tpl.name,
          subtitle: `${tpl.tag} · ${tpl.estimatedMinutes}m`,
          route: 'tasks',
        });
      }
    }
  }

  if (allow('Quote')) {
    for (const quote of MOTIVATIONAL_QUOTES.filter((qt) => input.favoriteQuoteIds.includes(qt.id))) {
      if (matches(`${quote.text} ${quote.author}`, [quote.category])) {
        results.push({
          id: `sr-qt-${quote.id}`,
          category: 'Quote',
          title: quote.text,
          subtitle: `${quote.author} · Saved Quote`,
          route: 'overview',
        });
      }
    }
  }

  if (allow('Achievement')) {
    for (const b of checkAchievements(input.history)) {
      const status = b.unlocked ? 'completed' : 'active';
      if (matches(`${b.title} ${b.description}`, undefined, undefined, status)) {
        results.push({
          id: `sr-ach-${b.id}`,
          category: 'Achievement',
          title: b.title,
          subtitle: b.unlocked ? 'Unlocked' : b.progressText,
          route: 'achievements',
          status,
        });
      }
    }
  }

  if (allow('Setting')) {
    for (const s of SETTING_ITEMS) {
      if (matches(`${s.title} ${s.subtitle}`)) {
        results.push({
          id: s.id,
          category: 'Setting',
          title: s.title,
          subtitle: s.subtitle,
          route: s.route,
        });
      }
    }
  }

  return results.slice(0, 40);
}
