import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { repo } from '../../services/repository';
import {
  SAMPLE_TASKS_CSV,
  inferColumnMapping,
  isContentSafe,
  parseCSVRows,
  validateAndMapRows,
  type TaskFieldKey,
} from '../../shared/taskImport';
import type { TaskItem } from '../../types';
import { Button, Card } from '../ui/primitives';

const FIELD_OPTIONS: { key: TaskFieldKey; label: string }[] = [
  { key: 'title', label: 'Title *' },
  { key: 'description', label: 'Description' },
  { key: 'priority', label: 'Priority' },
  { key: 'dueDate', label: 'Due Date' },
  { key: 'status', label: 'Status' },
  { key: 'category', label: 'Category' },
  { key: 'estimatedMinutes', label: 'Duration (min)' },
  { key: 'project', label: 'Project' },
  { key: 'ignore', label: 'Ignore Column' },
];

export function TaskImportWizard() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [dataRows, setDataRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<TaskFieldKey[]>([]);
  const [existingTasks, setExistingTasks] = useState<TaskItem[]>([]);
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'merge' | 'import'>('skip');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);
  const [lastImportedIds, setLastImportedIds] = useState<string[]>([]);

  const parsedRows = useMemo(
    () => (dataRows.length > 0 ? validateAndMapRows(dataRows, mapping, existingTasks) : []),
    [dataRows, mapping, existingTasks],
  );

  const validCount = parsedRows.filter((r) => r.valid).length;
  const invalidCount = parsedRows.filter((r) => !r.valid).length;
  const dupCount = parsedRows.filter((r) => r.valid && r.isDuplicate).length;

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_TASKS_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'focusflow-sample-tasks.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSummaryMsg(null);

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File exceeds 5MB safety limit.');
      return;
    }

    const text = await file.text();
    if (!isContentSafe(text)) {
      setErrorMsg('Rejected: file contains potentially unsafe script content.');
      return;
    }

    const currentTasks = await repo.getTasks();
    setExistingTasks(currentTasks);

    if (file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
      try {
        const json = JSON.parse(text) as unknown;
        const arr = Array.isArray(json)
          ? json
          : (json as { tasks?: unknown[] })?.tasks;
        if (!Array.isArray(arr)) {
          setErrorMsg('JSON file must be an array of tasks or contain a "tasks" array.');
          return;
        }
        const cols = ['Title', 'Description', 'Priority', 'Due Date', 'Status', 'Category', 'Estimated Minutes', 'Project'];
        const rows = arr.map((item) => {
          const t = item as Partial<TaskItem>;
          return [
            String(t.title || ''),
            String(t.description || ''),
            String(t.priority || 'medium'),
            String(t.dueDate || ''),
            t.completed ? 'completed' : 'todo',
            String(t.tag || 'Deep Work'),
            String(t.estimatedMinutes || 25),
            String(t.project || ''),
          ];
        });
        setHeaders(cols);
        setDataRows(rows);
        setMapping(inferColumnMapping(cols));
      } catch {
        setErrorMsg('Malformed JSON file.');
      }
      return;
    }

    const rows = parseCSVRows(text);
    if (rows.length < 2) {
      setErrorMsg('CSV must include a header row and at least one task row.');
      return;
    }
    setHeaders(rows[0]);
    setDataRows(rows.slice(1));
    setMapping(inferColumnMapping(rows[0]));
  };

  const handleConfirmImport = async () => {
    const current = await repo.getTasks();
    const toAdd: TaskItem[] = [];
    let updatedList = [...current];
    let skipped = 0;

    for (const row of parsedRows) {
      if (!row.valid || !row.task) continue;
      if (row.isDuplicate) {
        if (duplicatePolicy === 'skip') {
          skipped += 1;
          continue;
        }
        if (duplicatePolicy === 'merge') {
          updatedList = updatedList.map((t) =>
            t.title.toLowerCase() === row.task!.title.toLowerCase() &&
            (t.dueDate || '') === (row.task!.dueDate || '')
              ? {
                  ...t,
                  description: row.task!.description || t.description,
                  priority: row.task!.priority,
                  estimatedMinutes: row.task!.estimatedMinutes,
                }
              : t,
          );
          continue;
        }
      }
      toAdd.push(row.task);
    }

    const finalTasks = [...toAdd, ...updatedList];
    await repo.saveTasks(finalTasks);
    setLastImportedIds(toAdd.map((t) => t.id));
    setDataRows([]);
    setHeaders([]);
    setSummaryMsg(
      `Import complete: ${toAdd.length} added, ${skipped} duplicates skipped, ${invalidCount} invalid rows ignored.`,
    );
  };

  const handleRollback = async () => {
    if (lastImportedIds.length === 0) return;
    const current = await repo.getTasks();
    const idSet = new Set(lastImportedIds);
    await repo.saveTasks(current.filter((t) => !idSet.has(t.id)));
    setLastImportedIds([]);
    setSummaryMsg('Last import rolled back cleanly.');
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            Task &amp; CSV/JSON Import Wizard
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Import tasks from CSV or JSON with column mapping, validation, duplicate handling, and rollback.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={handleDownloadSample} className="text-xs px-3 py-1.5">
            <Download size={13} /> Sample CSV
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--primary-foreground)]">
            <Upload size={13} /> Choose CSV / JSON
            <input type="file" accept=".csv,.json" onChange={(e) => void handleFileChange(e)} className="hidden" />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          <AlertTriangle size={14} /> {errorMsg}
        </div>
      )}

      {summaryMsg && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--primary)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={14} /> {summaryMsg}
          </span>
          {lastImportedIds.length > 0 && (
            <button
              type="button"
              onClick={() => void handleRollback()}
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <RotateCcw size={12} /> Undo Import
            </button>
          )}
        </div>
      )}

      {headers.length > 0 && (
        <div className="space-y-4 border-t border-[var(--border)] pt-4">
          {/* Column Mapping */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Column Mapping ({validCount} valid &middot; {invalidCount} invalid &middot; {dupCount} duplicates)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {headers.map((h, i) => (
                <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-2 space-y-1">
                  <div className="truncate font-medium text-[var(--foreground)]">{h}</div>
                  <select
                    aria-label={`Map column ${h}`}
                    value={mapping[i] || 'ignore'}
                    onChange={(e) =>
                      setMapping((prev) => prev.map((m, idx) => (idx === i ? (e.target.value as TaskFieldKey) : m)))
                    }
                    className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
                  >
                    {FIELD_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Preview Table */}
          <div className="max-h-52 overflow-auto rounded-xl border border-[var(--border)] text-xs">
            <table className="w-full text-left">
              <thead className="bg-[var(--background-secondary)] text-[10px] uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Title</th>
                  <th className="px-3 py-2">Due Date</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {parsedRows.slice(0, 20).map((r) => (
                  <tr key={r.rowIndex}>
                    <td className="px-3 py-1.5 font-mono">{r.rowIndex}</td>
                    <td className="px-3 py-1.5">{r.task?.title || r.raw[0] || '—'}</td>
                    <td className="px-3 py-1.5 font-mono">{r.task?.dueDate || '—'}</td>
                    <td className="px-3 py-1.5">
                      {!r.valid ? (
                        <span className="text-rose-400">{r.errors.join('; ')}</span>
                      ) : r.isDuplicate ? (
                        <span className="text-amber-400">Duplicate</span>
                      ) : (
                        <span className="text-[var(--primary)]">Valid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              aria-label="Duplicate handling"
              value={duplicatePolicy}
              onChange={(e) => setDuplicatePolicy(e.target.value as 'skip' | 'merge' | 'import')}
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs"
            >
              <option value="skip">Skip duplicates</option>
              <option value="merge">Merge duplicate fields</option>
              <option value="import">Import all anyway</option>
            </select>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => { setHeaders([]); setDataRows([]); }} className="text-xs">
                Cancel
              </Button>
              <Button variant="primary" disabled={validCount === 0} onClick={() => void handleConfirmImport()} className="text-xs px-4">
                Import {validCount} Valid Tasks
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
