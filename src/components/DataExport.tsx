import { useState } from 'react';
import { Download, Upload, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { repo } from '../shared/repository';
import type { SessionRecord, Settings } from '../shared/types';
import { Button, Card, Label } from './ui';

export function DataExport({ history, settings }: { history: SessionRecord[]; settings: Settings }) {
  const [msg, setMsg] = useState('');

  // Export JSON backup
  function exportJson() {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      history,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('JSON backup successfully exported.');
    setTimeout(() => setMsg(''), 4000);
  }

  // Export CSV for Excel/Google Sheets
  function exportCsv() {
    const headers = [
      'ID',
      'Goal',
      'Tag',
      'Sensitivity',
      'Date',
      'Planned (min)',
      'Focused (min)',
      'Completed',
      'Nudges Shown',
      'Nudges Heeded',
      'Time Protected (min)',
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
      r.nudgesShown || 0,
      r.nudgesHeeded || 0,
      Math.round((r.savedMs || 0) / 60_000),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('CSV spreadsheet successfully exported.');
    setTimeout(() => setMsg(''), 4000);
  }

  // Import JSON backup
  function importJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed.history)) {
          for (const rec of parsed.history) {
            await repo.addRecord(rec);
          }
        }
        if (parsed.settings) {
          await repo.saveSettings({ ...settings, ...parsed.settings });
        }
        setMsg('Backup data successfully restored.');
        setTimeout(() => setMsg(''), 4000);
      } catch {
        setMsg('Failed to parse backup file. Please ensure it is valid JSON.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <Card className="space-y-4">
      <div>
        <Label>Data Management & Backups</Label>
        <p className="text-sm text-ink-300">
          Your data belongs to you. Export your focus sessions for analysis in spreadsheets, or create backups to restore anytime.
        </p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button onClick={exportJson} className="text-xs">
          <Download size={14} /> Export Backup (JSON)
        </Button>
        <Button onClick={exportCsv} variant="primary" className="text-xs">
          <FileSpreadsheet size={14} /> Export Spreadsheet (CSV)
        </Button>

        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-ink-600 bg-ink-700 px-3.5 py-2.5 text-xs text-ink-100 hover:bg-ink-600">
          <Upload size={14} /> Import Backup
          <input type="file" accept=".json" onChange={importJson} className="hidden" />
        </label>

        <Button
          variant="ghost"
          onClick={() => void repo.clearSampleData()}
          className="text-xs text-ink-400 hover:text-nudge"
          title="Clears seeded demo data"
        >
          <RotateCcw size={14} /> Reset Sample Data
        </Button>
      </div>

      {msg && (
        <div className="rounded-lg border border-focus/30 bg-focus/10 px-3 py-2 text-xs text-focus">
          {msg}
        </div>
      )}
    </Card>
  );
}
