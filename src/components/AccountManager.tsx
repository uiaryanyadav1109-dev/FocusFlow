import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { authService, isSupabaseConfigured } from '../services/supabase';
import { deleteCloudAccountData } from '../services/cloudSync';
import { CloudSyncManager } from './CloudSyncManager';
import { Button, Card } from './ui';

const LOCAL_PROFILE_KEY = 'focusflow_local_profile';

export function AccountManager() {
  const user = authService.getUser();
  const session = authService.getSession();

  const [localProfile, setLocalProfile] = useState<{
    displayName: string;
    avatarUrl: string;
    timezone: string;
  }>(() => {
    const defaultTz =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : 'UTC';
    try {
      const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      /* noop */
    }
    return {
      displayName: user?.user_metadata?.display_name || user?.user_metadata?.full_name || '',
      avatarUrl: user?.user_metadata?.avatar_url || '',
      timezone: defaultTz,
    };
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const completionFields = [
    Boolean(localProfile.displayName.trim()),
    Boolean(user?.email),
    Boolean(localProfile.timezone),
    Boolean(localProfile.avatarUrl.trim()),
  ];
  const profileCompletionPct = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100,
  );

  const handleSaveProfile = async () => {
    try {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(localProfile));
    } catch {
      /* noop */
    }
    if (user) {
      const res = await authService.updateUserProfile({
        full_name: localProfile.displayName.trim(),
        display_name: localProfile.displayName.trim(),
        avatar_url: localProfile.avatarUrl.trim() || undefined,
        timezone: localProfile.timezone,
      });
      setStatusMsg({
        text: res.ok ? 'Profile updated.' : res.error || 'Failed to update profile.',
        isError: !res.ok,
      });
    } else {
      setStatusMsg({ text: 'Local profile preferences saved.' });
    }
  };

  const handleChangePassword = async () => {
    const res = await authService.updateUserPassword(newPassword);
    if (res.ok) {
      setNewPassword('');
      setStatusMsg({ text: 'Password updated successfully.' });
    } else {
      setStatusMsg({ text: res.error || 'Password update failed.', isError: true });
    }
  };

  const handlePermanentDelete = async () => {
    if (confirmDeleteText !== 'DELETE') return;
    if (user) {
      const res = await deleteCloudAccountData();
      if (!res.ok) {
        setStatusMsg({
          text: res.error || 'Cloud deletion failed. Local data was not wiped.',
          isError: true,
        });
        return;
      }
      await authService.signOut('global');
    }
    localStorage.removeItem(LOCAL_PROFILE_KEY);
    setConfirmDeleteText('');
    setStatusMsg({ text: 'All associated account and workspace data permanently deleted.' });
  };

  return (
    <div className="space-y-6">
      <CloudSyncManager />

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${
            statusMsg.isError
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
          }`}
        >
          {statusMsg.isError ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Profile Management */}
      <div data-page="profile">
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {localProfile.avatarUrl ? (
              <img
                src={localProfile.avatarUrl}
                alt="Profile avatar"
                className="h-11 w-11 rounded-full object-cover border border-[var(--rose-dust-border)]"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--rose-dust-soft)] text-[var(--rose-dust)] border border-[var(--rose-dust-border)]">
                <User size={20} />
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Profile Details</h3>
              <p className="text-xs text-[var(--muted)]">
                {user?.email || 'Guest / Local Workspace'} &middot; Profile {profileCompletionPct}% complete
              </p>
            </div>
          </div>
          {user?.created_at && (
            <span className="text-[11px] font-mono text-[var(--muted)]">
              Joined {new Date(user.created_at).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--muted)]">Display Name</span>
            <input
              type="text"
              value={localProfile.displayName}
              onChange={(e) => setLocalProfile((p) => ({ ...p, displayName: e.target.value }))}
              placeholder="Your name..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--muted)]">Timezone</span>
            <input
              type="text"
              value={localProfile.timezone}
              onChange={(e) => setLocalProfile((p) => ({ ...p, timezone: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--muted)]">Avatar URL (optional)</span>
            <input
              type="url"
              value={localProfile.avatarUrl}
              onChange={(e) => setLocalProfile((p) => ({ ...p, avatarUrl: e.target.value }))}
              placeholder="https://..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <Button variant="accent" onClick={() => void handleSaveProfile()} className="text-xs px-4">
            Save Profile
          </Button>
        </div>
      </Card>
      </div>

      {/* Account Security */}
      {user && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Shield size={14} /> Account Security &amp; Sessions
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <div className="font-medium text-[var(--foreground)]">Change Password</div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
                />
                <Button
                  variant="subtle"
                  disabled={!isSupabaseConfigured || newPassword.length < 6}
                  onClick={() => void handleChangePassword()}
                  className="text-xs px-3"
                >
                  <KeyRound size={12} /> Update
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-medium text-[var(--foreground)]">Active Session Controls</div>
              <div className="text-[11px] text-[var(--muted)]">
                Session token active (expires in {Math.round((session?.expires_in || 3600) / 60)}m).
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="subtle"
                  onClick={() => void authService.signOut('local')}
                  className="text-xs px-3 py-1.5"
                >
                  <LogOut size={12} /> Sign Out
                </Button>
                <Button
                  variant="subtle"
                  onClick={() => void authService.signOut('global')}
                  className="text-xs px-3 py-1.5"
                >
                  <LogOut size={12} /> Sign Out All Devices
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Permanent Account Deletion */}
      <Card className="p-6 space-y-3 border-rose-500/30">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
          <Trash2 size={14} /> Permanent Account &amp; Data Deletion
        </div>
        <p className="text-xs text-[var(--foreground-secondary)]">
          Permanently deletes your local tasks, sessions, habits, journal entries, settings, and
          synchronized cloud records. Type <strong>DELETE</strong> to confirm.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={confirmDeleteText}
            onChange={(e) => setConfirmDeleteText(e.target.value)}
            placeholder='Type "DELETE" to confirm'
            className="rounded-xl border border-rose-500/30 bg-[var(--background-secondary)] px-3 py-2 text-xs"
          />
          <Button
            variant="danger"
            disabled={confirmDeleteText !== 'DELETE'}
            onClick={() => void handlePermanentDelete()}
            className="text-xs px-4"
          >
            Permanently Delete All Data
          </Button>
        </div>
      </Card>
    </div>
  );
}
