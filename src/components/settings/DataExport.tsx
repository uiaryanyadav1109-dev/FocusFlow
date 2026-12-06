import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { repo } from '../../services/repository';
import { persistenceManager, type SaveStatusSnapshot } from '../../services/persistenceManager';
import {
  loadLocalAutoSnapshot,
  restoreFromAutoSnapshot,
  saveLocalAutoSnapshot,
} from '../../services/cloudSync';
import { applyLayoutPreset, saveDashboardLayout } from '../../shared/dashboardLayout';
import type { SessionRecord, Settings, TrashedTaskItem } from '../../types';
import {
  exportHabitsCSV,
  exportJournalCSV,
  exportTasksCSV,
  inspectBackupPayload,
  mergeById,
  type BackupCategoryKey,
  type BackupPreview,
  type FullBackupPayload,
} from '../../shared/portability';
import { Button, Card, Label } from '../ui/primitives';
import { TaskImportWizard } from '../tasks/TaskImportWizard';

const LAST_BACKUP_KEY = 'focusflow_last_backup_at';

const SELECTABLE_CATEGORIES: { key: BackupCategoryKey; label: string }[] = [
  { key: 'history', label: 'Focus Sessions' },
  { key: 'tasks', label: 'Tasks & Subtasks' },
  { key: 'habits', label: 'Habits & Check-ins' },
  { key: 'journal', label: 'Focus Journal' },
  { key: 'schedules', label: 'Recurring Schedules' },
  { key: 'timeBlocks', label: 'Time Blocks' },
  { key: 'settings', label: 'Preferences & Theme' },
];

export function DataExport({ history, settings }: { history: SessionRecord[]; settings: Settings }) {
  const [msg, setMsg] = useState('');
  const [selectedCats, setSelectedCats] = useState<BackupCategoryKey[]>(
    SELECTABLE_CATEGORIES.map((c) => c.key),
  );
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_BACKUP_KEY);
    } catch {
      return null;
    }
  });
  const [saveSnap, setSaveSnap] = useState<SaveStatusSnapshot>(() => persistenceManager.getSnapshot());
  const [autoSnapAt, setAutoSnapAt] = useState<number | null>(() => loadLocalAutoSnapshot()?.savedAt ?? null);
  const [confirmAction, setConfirmAction] = useState<'restore-auto' | 'reset-prefs' | null>(null);
  const [trashedTasks, setTrashedTasks] = useState<TrashedTaskItem[]>([]);

  useEffect(() => {
    void repo.getTrashedTasks().then(setTrashedTasks);
    return repo.subscribe(() => {
      void repo.getTrashedTasks().then(setTrashedTasks);
    });
  }, []);

  useEffect(() => {
    return persistenceManager.subscribe(setSaveSnap);
  }, []);

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  async function exportJsonBackup() {
    const [
      tasks,
      habits,
      habitCheckIns,
      journalEntries,
      recurringSchedules,
      customTemplates,
      timeBlocks,
      weeklyReviews,
      customRituals,
      inboxItems,
      recoveryEvents,
    ] = await Promise.all([
      repo.getTasks(),
      repo.getHabits(),
      repo.getHabitCheckIns(),
      repo.getJournalEntries(),
      repo.getRecurringSchedules(),
      repo.getTaskTemplates(),
      repo.getTimeBlocks(),
      repo.getWeeklyReviews(),
      repo.getFocusRituals(),
      repo.getInboxItems(),
      repo.getRecoveryEvents(),
    ]);

    const has = (k: BackupCategoryKey) => selectedCats.includes(k);
    const payload: FullBackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      app: 'FocusFlow',
      categories: selectedCats,
      settings: has('settings') ? settings : undefined,
      history: has('history') ? history : undefined,
      tasks: has('tasks') ? tasks : undefined,
      habits: has('habits') ? habits : undefined,
      habitCheckIns: has('habits') ? habitCheckIns : undefined,
      journalEntries: has('journal') ? journalEntries : undefined,
      recurringSchedules: has('schedules') ? recurringSchedules : undefined,
      customTemplates: has('tasks') ? customTemplates : undefined,
      timeBlocks: has('timeBlocks') ? timeBlocks : undefined,
      weeklyReviews: has('history') ? weeklyReviews : undefined,
      customRituals: has('settings') ? customRituals : undefined,
      inboxItems: has('tasks') ? inboxItems : undefined,
      recoveryEvents: has('history') ? recoveryEvents : undefined,
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    downloadBlob(JSON.stringify(payload, null, 2), `focusflow-backup-${dateTag}.json`, 'application/json');

    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(LAST_BACKUP_KEY, nowIso);
    } catch {
      /* noop */
    }
    setLastBackupAt(nowIso);
    setMsg('Full JSON backup exported cleanly (no credentials or tokens included).');
  }

  function exportSessionsCsv() {
    const headers = [
      'ID',
      'Goal',
      'Tag',
      'Sensitivity',
      'Date',
      'Planned (min)',
      'Focused (min)',
      'Completed',
    ];
    const rows = history.map((r) => [
      r.id,
      `"${r.goal.replace(/"/g, '""')}"`,
      r.tag,
      r.sensitivity,
      new Date(r.startedAt).toISOString(),
      Math.round(r.plannedMs / 60_000),
      Math.round(r.focusedMs / 60_000),
      r.completed ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadBlob(csv, `focusflow-sessions-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    setMsg('Sessions CSV exported.');
  }

  async function exportOtherCsv(kind: 'tasks' | 'habits' | 'journal') {
    const dateTag = new Date().toISOString().slice(0, 10);
    if (kind === 'tasks') {
      const tasks = await repo.getTasks();
      downloadBlob(exportTasksCSV(tasks), `focusflow-tasks-${dateTag}.csv`, 'text/csv;charset=utf-8;');
      setMsg('Tasks CSV exported.');
    } else if (kind === 'habits') {
      const [habits, checkIns] = await Promise.all([repo.getHabits(), repo.getHabitCheckIns()]);
      downloadBlob(exportHabitsCSV(habits, checkIns), `focusflow-habits-${dateTag}.csv`, 'text/csv;charset=utf-8;');
      setMsg('Habits CSV exported.');
    } else {
      const entries = await repo.getJournalEntries();
      downloadBlob(exportJournalCSV(entries), `focusflow-journal-${dateTag}.csv`, 'text/csv;charset=utf-8;');
      setMsg('Journal CSV exported.');
    }
  }

  function handleSelectImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const existingTasks = await repo.getTasks();
        const result = inspectBackupPayload(parsed, history, existingTasks);
        setPreview(result);
        if (!result.valid) {
          setMsg(result.error || 'Invalid backup file.');
        }
      } catch {
        setMsg('Failed to parse backup file. Ensure it is valid JSON.');
        setPreview(null);
      }
    };
    reader.readAsText(file);
  }

  async function handleConfirmRestore() {
    if (!preview?.valid || !preview.payload) return;
    if (
      importMode === 'replace' &&
      !window.confirm('Replace mode will overwrite existing local records with this backup. Continue?')
    ) {
      return;
    }

    const p = preview.payload;
    if (importMode === 'replace') {
      if (p.history) {
        await repo.clearHistory();
        await repo.importHistory(p.history);
      }
      if (p.tasks) await repo.saveTasks(p.tasks);
      if (p.habits) await repo.saveHabits(p.habits);
      if (p.habitCheckIns) await repo.saveHabitCheckIns(p.habitCheckIns);
      if (p.journalEntries) await repo.saveJournalEntries(p.journalEntries);
      if (p.timeBlocks) await repo.saveTimeBlocks(p.timeBlocks);
      if (p.recurringSchedules) await repo.saveRecurringSchedules(p.recurringSchedules);
      if (p.settings) await repo.saveSettings({ ...settings, ...p.settings });
    } else {
      if (p.history) await repo.importHistory(p.history);
      if (p.tasks) await repo.saveTasks(mergeById(await repo.getTasks(), p.tasks));
      if (p.habits) await repo.saveHabits(mergeById(await repo.getHabits(), p.habits));
      if (p.habitCheckIns) {
        await repo.saveHabitCheckIns(mergeById(await repo.getHabitCheckIns(), p.habitCheckIns));
      }
      if (p.journalEntries) {
        await repo.saveJournalEntries(mergeById(await repo.getJournalEntries(), p.journalEntries));
      }
      if (p.timeBlocks) {
        await repo.saveTimeBlocks(mergeById(await repo.getTimeBlocks(), p.timeBlocks));
      }
      if (p.recurringSchedules) {
        await repo.saveRecurringSchedules(
          mergeById(await repo.getRecurringSchedules(), p.recurringSchedules),
        );
      }
      if (p.settings) await repo.saveSettings({ ...settings, ...p.settings });
    }

    setPreview(null);
    setMsg(`Backup restored (${importMode} mode).`);
  }

  const daysSinceBackup = lastBackupAt
    ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86_400_000)
    : null;

  return (
    <div className="space-y-6">
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <Label>Data Portability, Backup &amp; Restore</Label>
          <p className="text-xs text-[var(--foreground-secondary)]">
            Export full or selective JSON backups, download CSV spreadsheets, or restore across devices.
          </p>
        </div>
        <div className="text-[11px] font-mono text-[var(--muted)]">
          {lastBackupAt
            ? `Last backup: ${daysSinceBackup === 0 ? 'Today' : `${daysSinceBackup}d ago`}`
            : 'Backup reminder: No backup exported yet'}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs text-[var(--foreground-secondary)]">
        <Lock size={14} className="shrink-0 text-[var(--primary)] mt-0.5" />
        <span>
          Backups never contain API keys, passwords, or authentication tokens—only your local productivity records.
        </span>
      </div>

      {/* Category Selection for JSON Backup */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
          Include in JSON Backup
        </div>
        <div className="flex flex-wrap gap-2">
          {SELECTABLE_CATEGORIES.map((c) => {
            const active = selectedCats.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() =>
                  setSelectedCats((prev) =>
                    prev.includes(c.key) ? prev.filter((k) => k !== c.key) : [...prev, c.key],
                  )
                }
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
                  active
                    ? 'border-[var(--page-accent-border)] bg-[var(--page-accent-soft)] text-[var(--page-accent)]'
                    : 'border-[var(--border)] text-[var(--muted)]'
                }`}
              >
                {active && <Check size={12} />}
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Export & Import Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => void exportJsonBackup()} className="text-xs">
          <Download size={14} /> Export Backup (JSON)
        </Button>
        <Button variant="subtle" onClick={exportSessionsCsv} className="text-xs">
          <FileSpreadsheet size={14} /> Sessions CSV
        </Button>
        <Button variant="subtle" onClick={() => void exportOtherCsv('tasks')} className="text-xs">
          <FileSpreadsheet size={14} /> Tasks CSV
        </Button>
        <Button variant="subtle" onClick={() => void exportOtherCsv('habits')} className="text-xs">
          <FileSpreadsheet size={14} /> Habits CSV
        </Button>
        <Button variant="subtle" onClick={() => void exportOtherCsv('journal')} className="text-xs">
          <FileSpreadsheet size={14} /> Journal CSV
        </Button>

        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-hover)]">
          <Upload size={14} /> Import Backup
          <input type="file" accept=".json" onChange={handleSelectImportFile} className="hidden" />
        </label>

        <Button
          variant="ghost"
          onClick={() => void repo.clearSampleData()}
          className="text-xs text-[var(--muted)] hover:text-amber-400"
        >
          <RotateCcw size={14} /> Clear Sample Data
        </Button>
      </div>

      {/* Import Preview & Merge/Replace Confirmation */}
      {preview?.valid && (
        <div className="rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] p-4 space-y-3 text-xs">
          <div className="font-semibold text-[var(--foreground)]">
            Backup Preview (Schema v{preview.version})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div>Sessions: <strong>{preview.counts.sessions}</strong> ({preview.duplicateSessions} duplicates)</div>
            <div>Tasks: <strong>{preview.counts.tasks}</strong> ({preview.duplicateTasks} duplicates)</div>
            <div>Habits: <strong>{preview.counts.habits}</strong></div>
            <div>Journal: <strong>{preview.counts.journalEntries}</strong></div>
            <div>Time Blocks: <strong>{preview.counts.timeBlocks}</strong></div>
            <div>Schedules: <strong>{preview.counts.schedules}</strong></div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                />
                <span>Merge (skip duplicates)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-300">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                <AlertTriangle size={12} /> <span>Replace existing</span>
              </label>
            </div>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setPreview(null)} className="text-xs">
                Cancel
              </Button>
              <Button variant="primary" onClick={() => void handleConfirmRestore()} className="text-xs px-4">
                Confirm Restore
              </Button>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <div className="rounded-xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--primary)]">
          {msg}
        </div>
      )}

      {/* Sync Status, Auto-Snapshot Recovery & Safe Preference Reset */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
            <ShieldCheck size={15} className="text-[var(--primary)]" />
            <span>Automatic Sync &amp; Recovery</span>
          </div>
          <div className="text-[11px] text-[var(--foreground-secondary)]">
            {saveSnap.lastSyncedAt
              ? `Last synced: ${new Date(saveSnap.lastSyncedAt).toLocaleString()}`
              : saveSnap.lastSavedAt
                ? `Saved locally: ${new Date(saveSnap.lastSavedAt).toLocaleTimeString()}`
                : 'Local auto-save active'}
            {saveSnap.pendingSync && ' · Pending sync'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="subtle"
            onClick={() => void persistenceManager.triggerSyncNow()}
            className="text-xs px-3 py-1.5"
          >
            <RefreshCw size={13} className={saveSnap.state === 'syncing' ? 'animate-spin' : ''} />
            {saveSnap.state === 'error' ? 'Retry Sync Now' : 'Sync Now'}
          </Button>
          <Button
            variant="subtle"
            onClick={async () => {
              const ok = await saveLocalAutoSnapshot();
              if (ok) {
                setAutoSnapAt(Date.now());
                setMsg('Local recovery snapshot saved.');
              }
            }}
            className="text-xs px-3 py-1.5"
          >
            <History size={13} /> Save Snapshot Now
          </Button>
          {autoSnapAt && (
            <Button
              variant="subtle"
              onClick={() => setConfirmAction('restore-auto')}
              className="text-xs px-3 py-1.5"
            >
              Restore Auto-Backup ({new Date(autoSnapAt).toLocaleTimeString()})
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => setConfirmAction('reset-prefs')}
            className="text-xs px-3 py-1.5 text-amber-400 hover:bg-amber-500/10"
          >
            <RotateCcw size={13} /> Reset Preferences Only
          </Button>
        </div>

        {confirmAction === 'restore-auto' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2">
            <span>
              Restore from the auto-snapshot saved at{' '}
              <strong>{autoSnapAt ? new Date(autoSnapAt).toLocaleString() : 'earlier'}</strong>?
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmAction(null)} className="text-xs py-1 px-2.5">
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const res = await restoreFromAutoSnapshot();
                  setConfirmAction(null);
                  setMsg(res.ok ? 'Auto-backup restored cleanly.' : res.error || 'Failed to restore.');
                }}
                className="text-xs py-1 px-3"
              >
                Confirm Restore
              </Button>
            </div>
          </div>
        )}

        {confirmAction === 'reset-prefs' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2">
            <span>
              Reset theme, timer defaults, and dashboard layout without deleting focus history or tasks?
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmAction(null)} className="text-xs py-1 px-2.5">
                Cancel
              </Button>
              <Button
                variant="amber"
                onClick={async () => {
                  await repo.resetSettings();
                  saveDashboardLayout(applyLayoutPreset('default'));
                  setConfirmAction(null);
                  setMsg('Preferences and dashboard layout reset to defaults. History and tasks preserved.');
                }}
                className="text-xs py-1 px-3"
              >
                Confirm Reset
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>

    <TaskImportWizard />

    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trash2 size={15} className="text-[var(--gold)]" />
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            Recently Deleted Tasks ({trashedTasks.length})
          </h3>
        </div>
        <span className="text-[11px] text-[var(--muted)]">
          Deleted tasks stay recoverable here until permanently removed.
        </span>
      </div>

      {trashedTasks.length === 0 ? (
        <p className="text-xs text-[var(--muted)]">
          No deleted tasks in Trash. Any task you delete can be restored here.
        </p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {trashedTasks.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="font-medium text-[var(--foreground)] truncate">{t.title}</div>
                <div className="text-[11px] text-[var(--muted)]">
                  Deleted {new Date(t.deletedAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="subtle"
                  onClick={async () => {
                    await repo.restoreTrashedTask(t.id);
                    setMsg(`Restored task "${t.title}".`);
                  }}
                  className="text-xs py-1 px-2.5"
                >
                  <RotateCcw size={12} /> Restore
                </Button>
                <Button
                  variant="ghost"
                  onClick={async () => {
                    await repo.permanentlyDeleteTrashedTask(t.id);
                    setMsg(`Permanently deleted "${t.title}".`);
                  }}
                  className="text-xs py-1 px-2.5 text-rose-400 hover:text-rose-300"
                >
                  Delete Permanently
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
    </div>
  );
}
