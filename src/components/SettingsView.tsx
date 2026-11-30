import { useState, useRef } from 'react';
import {
  Sliders,
  Bell,
  Volume2,
  ShieldAlert,
  Eye,
  Database,
  Timer,
  Check,
  AlertTriangle,
  RotateCcw,
  Trash2,
  Download,
  Upload,
} from 'lucide-react';
import type { Settings } from '../types';
import { repo } from '../services/repository';
import { CloudSyncManager } from './CloudSyncManager';
import { Button, Card, Toggle, cx } from './ui';

export function SettingsView({ settings }: { settings: Settings }) {
  const [activeTab, setActiveTab] = useState<'general' | 'focus' | 'distractions' | 'audio' | 'notifications' | 'accessibility' | 'data'>('general');
  const [saveMsg, setSaveMsg] = useState('');
  const [importStatus, setImportStatus] = useState<{ msg: string; isError?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const save = (updated: Partial<Settings>) => {
    const next = { ...settings, ...updated };
    void repo.saveSettings(next);
    setSaveMsg('Settings saved');
    setTimeout(() => setSaveMsg(''), 1500);
  };

  const updateNotifications = (key: keyof Settings['notificationPreferences'], val: any) => {
    save({
      notificationPreferences: {
        ...settings.notificationPreferences,
        [key]: val,
      },
    });
  };

  const updateAccessibility = (key: keyof Settings['accessibility'], val: any) => {
    save({
      accessibility: {
        ...settings.accessibility,
        [key]: val,
      },
    });
  };

  const handleExportBackup = async () => {
    const backup = await repo.createBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-v${backup.version}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaveMsg('Backup file exported');
    setTimeout(() => setSaveMsg(''), 2000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImportStatus({ msg: 'File exceeds 5MB limit.', isError: true });
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await repo.restoreBackup(json);
      if (res.success) {
        setImportStatus({ msg: `Successfully restored backup with ${res.restoredCount ?? 0} session records!` });
      } else {
        setImportStatus({ msg: res.error || 'Failed to restore.', isError: true });
      }
    } catch {
      setImportStatus({ msg: 'Invalid JSON file.', isError: true });
    }
  };

  const TABS = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'focus', label: 'Focus & Timer', icon: Timer },
    { id: 'distractions', label: 'Distractions', icon: ShieldAlert },
    { id: 'audio', label: 'Audio', icon: Volume2 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'accessibility', label: 'Accessibility', icon: Eye },
    { id: 'data', label: 'Data & Privacy', icon: Database },
  ] as const;

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl text-ink-100">Settings & Preferences</h2>
          <p className="text-xs text-ink-400">
            Tailor FocusFlow to your personal work rhythms. All preferences persist locally on this device.
          </p>
        </div>
        {saveMsg && (
          <div className="flex items-center gap-1.5 text-xs text-focus font-medium animate-fade-in">
            <Check size={14} /> {saveMsg}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-ink-800">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap',
              activeTab === id
                ? 'bg-ink-800 text-ink-100 font-semibold border border-ink-700'
                : 'text-ink-400 hover:text-ink-200 hover:bg-ink-900',
            )}
          >
            <Icon size={14} className={activeTab === id ? 'text-focus' : 'text-ink-400'} />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {activeTab === 'general' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">General Workspace Preferences</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Interface Theme</div>
                <div className="text-[11px] text-ink-400">Select your preferred color scheme.</div>
              </div>
              <select
                value={settings.theme}
                onChange={(e) => save({ theme: e.target.value as any })}
                className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="dark">Professional Dark (Default)</option>
                <option value="light">Crisp Light</option>
                <option value="system">Follow System</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Focus Duration</div>
                <div className="text-[11px] text-ink-400">Duration pre-selected on session setup.</div>
              </div>
              <select
                value={settings.defaultFocusDuration || 25}
                onChange={(e) => save({ defaultFocusDuration: Number(e.target.value) })}
                className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={15}>15 Minutes (Sprint)</option>
                <option value={25}>25 Minutes (Pomodoro)</option>
                <option value={50}>50 Minutes (Deep Work)</option>
                <option value={90}>90 Minutes (Ultradian Flow)</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Break Duration</div>
                <div className="text-[11px] text-ink-400">Intermission break length.</div>
              </div>
              <select
                value={settings.defaultBreakDuration || 5}
                onChange={(e) => save({ defaultBreakDuration: Number(e.target.value) })}
                className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
                <option value={15}>15 Minutes</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* TAB 2: FOCUS */}
      {activeTab === 'focus' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Focus Session Lifecycle</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Daily Focus Goal Target</div>
                <div className="text-[11px] text-ink-400">Track progress against your daily target in minutes.</div>
              </div>
              <input
                type="number"
                min="15"
                max="600"
                step="15"
                value={settings.dailyGoalMinutes}
                onChange={(e) => save({ dailyGoalMinutes: Math.max(15, Math.min(600, Number(e.target.value))) })}
                className="w-24 rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-100 focus:outline-none text-right"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Auto-Start Break on Completion</div>
                <div className="text-[11px] text-ink-400">Automatically start intermission timer when focus ends.</div>
              </div>
              <Toggle
                checked={!!settings.autoStartBreak}
                onChange={(v) => save({ autoStartBreak: v })}
                label="Auto start break"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Auto-Start Next Session on Break End</div>
                <div className="text-[11px] text-ink-400">Resume focus immediately when 5-min break concludes.</div>
              </div>
              <Toggle
                checked={!!settings.autoStartNextSession}
                onChange={(v) => save({ autoStartNextSession: v })}
                label="Auto start next session"
              />
            </div>
          </div>
        </Card>
      )}

      {/* TAB 3: DISTRACTIONS */}
      {activeTab === 'distractions' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Distraction Intervention Shielding</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Default Intervention Sensitivity</div>
                <div className="text-[11px] text-ink-400">Controls how firmly distraction check-ins prompt you.</div>
              </div>
              <select
                value={settings.defaultSensitivity}
                onChange={(e) => save({ defaultSensitivity: e.target.value as any })}
                className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value="gentle">Gentle Nudge (Corner notification)</option>
                <option value="moderate">Moderate (Centered intervention)</option>
                <option value="strict">Strict (Lockout breath timer)</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Temporary Whitelist Exception Window</div>
                <div className="text-[11px] text-ink-400">How long &ldquo;Yes, this is relevant&rdquo; unblocks a domain.</div>
              </div>
              <select
                value={settings.whitelistMinutes}
                onChange={(e) => save({ whitelistMinutes: Number(e.target.value) as any })}
                className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-200 focus:outline-none"
              >
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Strict Lockout Breath Cooldown</div>
                <div className="text-[11px] text-ink-400">Seconds before unlock options enable in strict mode.</div>
              </div>
              <input
                type="number"
                min="5"
                max="60"
                step="5"
                value={settings.strictCooldownSec}
                onChange={(e) => save({ strictCooldownSec: Math.max(5, Math.min(60, Number(e.target.value))) })}
                className="w-20 rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-ink-100 focus:outline-none text-right"
              />
            </div>
          </div>
        </Card>
      )}

      {/* TAB 4: AUDIO */}
      {activeTab === 'audio' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Audio Synthesis Preferences</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Completion Chimes</div>
                <div className="text-[11px] text-ink-400">Play pleasant audio chime when timers conclude.</div>
              </div>
              <Toggle
                checked={settings.soundEnabled !== false}
                onChange={(v) => save({ soundEnabled: v })}
                label="Toggle sound"
              />
            </div>
          </div>
        </Card>
      )}

      {/* TAB 5: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-ink-100">Notifications & Quiet Hours</h3>
              <p className="text-xs text-ink-400">Configure which events generate desktop notifications.</p>
            </div>
            <Toggle
              checked={settings.notifications}
              onChange={(v) => save({ notifications: v })}
              label="Master notifications toggle"
            />
          </div>

          <div className="divide-y divide-ink-800 space-y-3 pt-2">
            {[
              ['sessionStart', 'Focus session started'],
              ['sessionComplete', 'Focus session completed'],
              ['breakStart', 'Intermission break started'],
              ['breakComplete', 'Intermission break completed'],
              ['dailyGoalReached', 'Daily focus target reached'],
              ['streakMilestone', 'Streak milestone reached'],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between pt-3">
                <span className="text-xs text-ink-200">{label}</span>
                <input
                  type="checkbox"
                  disabled={!settings.notifications}
                  checked={settings.notificationPreferences[key as keyof Settings['notificationPreferences']] !== false}
                  onChange={(e) => updateNotifications(key as any, e.target.checked)}
                  className="rounded border-ink-700 text-focus focus:ring-0 disabled:opacity-40"
                />
              </div>
            ))}

            {/* Quiet Hours */}
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-ink-100">Quiet Hours</div>
                  <div className="text-[11px] text-ink-400">Mute all notifications during nighttime hours.</div>
                </div>
                <Toggle
                  checked={!!settings.notificationPreferences.quietHoursEnabled}
                  onChange={(v) => updateNotifications('quietHoursEnabled', v)}
                  label="Quiet hours toggle"
                />
              </div>

              {settings.notificationPreferences.quietHoursEnabled && (
                <div className="flex items-center gap-3 pt-2 text-xs">
                  <span>From</span>
                  <select
                    value={settings.notificationPreferences.quietHoursStart}
                    onChange={(e) => updateNotifications('quietHoursStart', Number(e.target.value))}
                    className="rounded border border-ink-700 bg-ink-800 px-2 py-1 text-xs"
                  >
                    {[20, 21, 22, 23, 0].map((h) => (
                      <option key={h} value={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                  <span>to</span>
                  <select
                    value={settings.notificationPreferences.quietHoursEnd}
                    onChange={(e) => updateNotifications('quietHoursEnd', Number(e.target.value))}
                    className="rounded border border-ink-700 bg-ink-800 px-2 py-1 text-xs"
                  >
                    {[5, 6, 7, 8, 9].map((h) => (
                      <option key={h} value={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* TAB 6: ACCESSIBILITY */}
      {activeTab === 'accessibility' && (
        <Card className="p-6 space-y-5">
          <h3 className="text-sm font-semibold text-ink-100">Accessibility & Motion</h3>
          <div className="divide-y divide-ink-800 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-xs font-medium text-ink-100">Reduced Motion</div>
                <div className="text-[11px] text-ink-400">Disable subtle transitions and pulse animations.</div>
              </div>
              <Toggle
                checked={!!settings.accessibility.reducedMotion}
                onChange={(v) => updateAccessibility('reducedMotion', v)}
                label="Reduced motion"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-xs font-medium text-ink-100">High Contrast Mode</div>
                <div className="text-[11px] text-ink-400">Enhance borders and text clarity.</div>
              </div>
              <Toggle
                checked={!!settings.accessibility.highContrast}
                onChange={(v) => updateAccessibility('highContrast', v)}
                label="High contrast"
              />
            </div>
          </div>
        </Card>
      )}

      {/* TAB 7: DATA & PRIVACY */}
      {activeTab === 'data' && (
        <Card className="p-6 space-y-6">
          <CloudSyncManager />

          <div>
            <h3 className="text-sm font-semibold text-ink-100">Data Management & Privacy</h3>
            <p className="text-xs text-ink-400">
              FocusFlow operates strictly locally on your machine. Your data is never transmitted to any third-party server.
            </p>
          </div>

          {/* Backup & Restore */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-3">
              <div className="font-semibold text-xs text-ink-100">Export Backup</div>
              <p className="text-[11px] text-ink-400">
                Download a complete versioned JSON snapshot of your rules, history, and settings.
              </p>
              <Button variant="subtle" className="w-full text-xs" onClick={handleExportBackup}>
                <Download size={13} /> Export JSON Backup
              </Button>
            </div>

            <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 space-y-3">
              <div className="font-semibold text-xs text-ink-100">Restore Backup</div>
              <p className="text-[11px] text-ink-400">
                Restore settings and merge verified historical sessions from a JSON backup.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />
              <Button
                variant="subtle"
                className="w-full text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} /> Select Backup File
              </Button>
            </div>
          </div>

          {importStatus && (
            <div
              className={cx(
                'rounded-lg p-3 text-xs',
                importStatus.isError ? 'bg-rose-500/15 text-rose-300' : 'bg-focus/15 text-focus',
              )}
            >
              {importStatus.msg}
            </div>
          )}

          {/* Destructive Danger Zone */}
          <div className="pt-4 border-t border-ink-800 space-y-4">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider">
              <AlertTriangle size={14} /> Danger Zone
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-950 bg-rose-950/20 p-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Reset Settings to Defaults</div>
                <div className="text-[11px] text-ink-400">Restores default timers, rules, and sensitivity without erasing history.</div>
              </div>
              <Button
                variant="ghost"
                className="text-xs text-rose-400 hover:text-rose-300 border border-rose-900/50"
                onClick={() => {
                  if (confirm('Reset all settings to default values? Your session history will be preserved.')) {
                    void repo.resetSettings();
                    setSaveMsg('Settings reset to defaults');
                  }
                }}
              >
                <RotateCcw size={13} /> Reset Settings
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-950 bg-rose-950/20 p-4">
              <div>
                <div className="text-xs font-medium text-ink-100">Clear Session History</div>
                <div className="text-[11px] text-ink-400">Permanently delete all logged focus records and analytics data.</div>
              </div>
              <Button
                variant="ghost"
                className="text-xs text-rose-400 hover:text-rose-300 border border-rose-900/50"
                onClick={() => {
                  if (confirm('Permanently delete all session history? This action cannot be undone.')) {
                    void repo.clearHistory();
                    setSaveMsg('Session history cleared');
                  }
                }}
              >
                <Trash2 size={13} /> Clear History
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
