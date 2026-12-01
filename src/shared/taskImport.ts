import type { TaskItem, TaskPriority } from '../types';
import { TAGS } from '../types';

export const SAMPLE_TASKS_CSV = [
  'Title,Description,Priority,Due Date,Status,Category,Estimated Minutes,Project',
  '"Review Data Structures notes","Focus on trees and graphs",high,2026-12-02,todo,Study,45,"CS Exam"',
  '"Implement unit tests","Cover edge cases",medium,2026-12-03,todo,"Deep Work",30,"FocusFlow"',
].join('\n');

export type TaskFieldKey =
  | 'title'
  | 'description'
  | 'priority'
  | 'dueDate'
  | 'status'
  | 'category'
  | 'estimatedMinutes'
  | 'project'
  | 'ignore';

export interface ParsedImportRow {
  rowIndex: number;
  raw: string[];
  valid: boolean;
  errors: string[];
  isDuplicate: boolean;
  task?: TaskItem;
}

const UNSAFE_CONTENT_RE = /<\s*script|javascript:|onerror\s*=|onload\s*=/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isContentSafe(text: string): boolean {
  return !UNSAFE_CONTENT_RE.test(text);
}

export function parseCSVRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

export function inferColumnMapping(headers: string[]): TaskFieldKey[] {
  return headers.map((h) => {
    const k = h.toLowerCase().trim();
    if (k.includes('title') || k === 'task' || k === 'name') return 'title';
    if (k.includes('desc') || k.includes('note')) return 'description';
    if (k.includes('prio')) return 'priority';
    if (k.includes('due') || k.includes('date')) return 'dueDate';
    if (k.includes('status') || k.includes('complete')) return 'status';
    if (k.includes('cat') || k.includes('tag')) return 'category';
    if (k.includes('est') || k.includes('min') || k.includes('dur')) return 'estimatedMinutes';
    if (k.includes('proj')) return 'project';
    return 'ignore';
  });
}

export function validateAndMapRows(
  dataRows: string[][],
  mapping: TaskFieldKey[],
  existingTasks: TaskItem[],
): ParsedImportRow[] {
  const existingKeys = new Set(
    existingTasks.map((t) => `${t.title.toLowerCase()}::${t.dueDate || ''}`),
  );

  return dataRows.map((raw, idx) => {
    const errors: string[] = [];
    const fields: Record<string, string> = {};
    mapping.forEach((field, colIdx) => {
      if (field !== 'ignore' && raw[colIdx] !== undefined) {
        fields[field] = raw[colIdx].trim();
      }
    });

    const title = fields.title || '';
    if (!title) errors.push('Missing required title');
    if (fields.dueDate && !DATE_RE.test(fields.dueDate)) {
      errors.push(`Invalid date "${fields.dueDate}" (expected YYYY-MM-DD)`);
    }

    const rawPrio = (fields.priority || 'medium').toLowerCase();
    const priority: TaskPriority =
      rawPrio === 'high' || rawPrio === 'medium' || rawPrio === 'low' ? rawPrio : 'medium';

    const rawStatus = (fields.status || '').toLowerCase();
    const completed = rawStatus === 'completed' || rawStatus === 'done' || rawStatus === 'yes' || rawStatus === 'true';

    const estNum = fields.estimatedMinutes ? Number(fields.estimatedMinutes) : 25;
    const estimatedMinutes = Number.isFinite(estNum) && estNum > 0 ? Math.min(480, Math.round(estNum)) : 25;

    const matchedTag = TAGS.find((t) => t.toLowerCase() === (fields.category || '').toLowerCase());

    const isDuplicate = Boolean(
      title && existingKeys.has(`${title.toLowerCase()}::${fields.dueDate || ''}`),
    );

    const valid = errors.length === 0;
    const task: TaskItem | undefined = valid
      ? {
          id: `task-imp-${Date.now()}-${idx}`,
          title,
          description: fields.description || undefined,
          priority,
          dueDate: fields.dueDate || undefined,
          completed,
          status: completed ? 'completed' : 'todo',
          completedAt: completed ? Date.now() : undefined,
          tag: matchedTag || 'Deep Work',
          estimatedMinutes,
          actualMinutes: 0,
          subtasks: [],
          project: fields.project || undefined,
          createdAt: Date.now(),
        }
      : undefined;

    return { rowIndex: idx + 1, raw, valid, errors, isDuplicate, task };
  });
}
