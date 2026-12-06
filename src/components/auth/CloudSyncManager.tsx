import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Chrome,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { Button, Card, cx } from '../ui/primitives';
import { BrandLogo } from '../ui/BrandLogo';
import { authService, type SupabaseUser } from '../../services/supabase';
import {
  deleteCloudAccountData,
  getLastSyncTimestamp,
  performCloudSync,
} from '../../services/cloudSync';
import type { SyncStatus } from '../../types';

export function CloudSyncManager() {
  const [user, setUser] = useState<SupabaseUser | null>(() => authService.getUser());
  const [mode, setMode] = useState<'status' | 'login' | 'signup' | 'forgot'>('status');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
    return authService.getUser() ? 'synced' : 'offline';
  });
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [lastSyncTs, setLastSyncTs] = useState<number | null>(() => getLastSyncTimestamp());

  useEffect(() => {
    return authService.onAuthStateChange((session) => {
      setUser(session?.user ?? null);
      if (!session?.user) setSyncStatus('offline');
    });
  }, []);

  const handleSyncNow = async () => {
    if (!authService.getUser()) return;
    setSyncStatus('syncing');
    setMessage(null);
    const res = await performCloudSync();
    setSyncStatus(res.status);
    if (res.syncedAt) setLastSyncTs(res.syncedAt);
    setMessage({ text: res.message, isError: res.status === 'error' });
  };

  // Auto-sync on reconnect
  useEffect(() => {
    const onOnline = () => {
      if (authService.getUser()) {
        void handleSyncNow();
      }
    };
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setMessage({ text: 'Please enter both email and password.', isError: true });
      return;
    }
    setMessage(null);
    setSubmitting(true);
    const res = await authService.signInWithPassword(email.trim(), password.trim());
    setSubmitting(false);
    if (res.error) {
      setMessage({ text: res.error, isError: true });
    } else {
      setMode('status');
      setPassword('');
      await handleSyncNow();
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setMessage({ text: 'Please provide an email and password.', isError: true });
      return;
    }
    if (password.trim().length < 6) {
      setMessage({ text: 'Password must be at least 6 characters.', isError: true });
      return;
    }
    setMessage(null);
    setSubmitting(true);
    const res = await authService.signUp(email.trim(), password.trim(), displayName.trim());
    setSubmitting(false);
    if (res.error) {
      setMessage({ text: res.error, isError: true });
    } else if (res.requiresEmailConfirmation) {
      setMode('login');
      setPassword('');
      setMessage({
        text: 'Account created! Please check your email to confirm your address, then sign in.',
      });
    } else {
      setMode('status');
      setPassword('');
      await handleSyncNow();
    }
  };

  const handleGoogleAuth = async () => {
    setMessage(null);
    const res = await authService.signInWithGoogle();
    if (res.error) {
      setMessage({ text: res.error, isError: true });
    } else if (res.session) {
      setMode('status');
      await handleSyncNow();
    }
  };

  const handleLogout = async () => {
    await authService.signOut();
    setMode('status');
    setSyncStatus('offline');
    setMessage({ text: 'Signed out. FocusFlow continues in offline local-first mode.' });
  };

  const handleDeleteCloudData = async () => {
    if (
      !window.confirm(
        'Permanently delete your synchronized cloud and local records? This cannot be undone.',
      )
    ) {
      return;
    }
    const res = await deleteCloudAccountData();
    if (res.ok) {
      setLastSyncTs(null);
      setMessage({ text: 'Cloud and local workspace data deleted.' });
    } else {
      setMessage({ text: res.error || 'Failed to delete cloud data.', isError: true });
    }
  };

  const statusBadge =
    syncStatus === 'syncing'
      ? { label: 'Syncing', cls: 'bg-sky-500/15 text-sky-400' }
      : syncStatus === 'synced'
      ? { label: 'Synced', cls: 'bg-focus/15 text-focus' }
      : syncStatus === 'error'
      ? { label: 'Error', cls: 'bg-rose-500/15 text-rose-400' }
      : { label: 'Offline', cls: 'bg-ink-800 text-ink-400' };

  return (
    <Card className="p-5 space-y-4 border-ink-700 bg-ink-900/95">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" showText={false} interactive={false} />
          <div
            className={cx(
              'hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border',
              user ? 'border-focus/30 bg-focus/10 text-focus' : 'border-[var(--border)] bg-[var(--background-secondary)] text-ink-400',
            )}
          >
            {user ? <Cloud size={15} /> : <CloudOff size={15} />}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink-100 flex items-center gap-2">
              Cloud Sync &amp; Cross-Device Backup
              <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-medium', statusBadge.cls)}>
                {statusBadge.label}
              </span>
            </h3>
            <p className="text-xs text-ink-400">
              {user
                ? `Signed in as ${user.email}. Last sync: ${lastSyncTs ? new Date(lastSyncTs).toLocaleTimeString() : 'Never'}`
                : 'Offline-first by default. Sign in optionally to synchronize across devices.'}
            </p>
          </div>
        </div>

        {user ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="subtle"
              onClick={() => void handleSyncNow()}
              disabled={syncStatus === 'syncing'}
              className="text-xs px-3 py-1.5"
            >
              <RefreshCw size={13} className={cx(syncStatus === 'syncing' && 'animate-spin')} />
              {syncStatus === 'syncing' ? 'Syncing...' : 'Sync Now'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => void handleLogout()}
              className="text-xs text-ink-400 hover:text-rose-400 px-2.5 py-1.5"
              title="Sign Out"
            >
              <LogOut size={14} />
            </Button>
          </div>
        ) : (
          mode === 'status' && (
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  setMessage(null);
                  setMode('login');
                }}
                className="text-xs px-3.5 py-1.5"
              >
                <User size={13} /> Sign In
              </Button>
              <Button
                variant="subtle"
                onClick={() => {
                  setMessage(null);
                  setMode('signup');
                }}
                className="text-xs px-3.5 py-1.5"
              >
                Create Account
              </Button>
            </div>
          )
        )}
      </div>

      {user && (
        <div className="flex justify-end border-t border-ink-800 pt-2">
          <button
            type="button"
            onClick={() => void handleDeleteCloudData()}
            className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline"
          >
            <Trash2 size={11} /> Delete Cloud &amp; Local Account Data
          </button>
        </div>
      )}

      {message && (
        <div
          className={cx(
            'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs',
            message.isError
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-focus/40 bg-focus/10 text-focus',
          )}
        >
          {message.isError ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
          <span>{message.text}</span>
        </div>
      )}

      {!user && mode !== 'status' && (
        <div className="pt-2 border-t border-ink-800 space-y-4">
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100"
                />
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    aria-label="Password"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100 pr-8"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-ink-400 hover:text-ink-200"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMessage(null);
                    setMode('forgot');
                  }}
                  className="text-[11px] text-ink-400 hover:text-focus"
                >
                  Forgot password?
                </button>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setMessage(null);
                      setMode('status');
                    }}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    loadingText="Authenticating..."
                    className="text-xs px-4"
                  >
                    Sign In
                  </Button>
                </div>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display Name (optional)"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  aria-label="Password"
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setMessage(null);
                    setMode('status');
                  }}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  loadingText="Creating Account..."
                  className="text-xs px-4"
                >
                  Create Account
                </Button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-3">
              <div className="text-xs text-ink-300 flex items-center gap-1.5">
                <KeyRound size={13} className="text-focus" /> Enter your email to receive a password reset link.
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-100"
                />
                <Button
                  type="button"
                  variant="primary"
                  onClick={async () => {
                    const r = await authService.resetPasswordForEmail(email);
                    setMessage({
                      text: r.success ? 'Reset link sent.' : r.error || 'Failed to send reset.',
                      isError: !r.success,
                    });
                    if (r.success) setMode('login');
                  }}
                  className="text-xs px-4"
                >
                  Send Link
                </Button>
                <Button type="button" variant="ghost" onClick={() => setMode('login')} className="text-xs">
                  Back
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-ink-800">
            <button
              type="button"
              onClick={handleGoogleAuth}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs text-ink-200 hover:bg-ink-700 transition-colors"
            >
              <Chrome size={14} className="text-focus" /> Continue with Google
            </button>
            <div className="flex items-center gap-1 text-[10px] text-ink-500">
              <Shield size={11} className="text-focus" /> Row-Level Security protected
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
