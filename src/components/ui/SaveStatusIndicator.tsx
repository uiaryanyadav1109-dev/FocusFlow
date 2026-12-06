import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, CloudOff, Loader2, RefreshCw } from 'lucide-react';
import { persistenceManager, type SaveStatusSnapshot } from '../../services/persistenceManager';
import { cx } from './primitives';

export function SaveStatusIndicator({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<SaveStatusSnapshot>(() => persistenceManager.getSnapshot());

  useEffect(() => {
    return persistenceManager.subscribe(setStatus);
  }, []);

  const formatTitle = () => {
    if (status.errorMessage) return status.errorMessage;
    if (status.lastSyncedAt) {
      return `Last synced: ${new Date(status.lastSyncedAt).toLocaleTimeString()}`;
    }
    if (status.lastSavedAt) {
      return `Last saved locally: ${new Date(status.lastSavedAt).toLocaleTimeString()}`;
    }
    return 'Changes are saved automatically';
  };

  if (status.state === 'error') {
    const isRetrying = status.retryCount > 0 && status.retryCount <= 3;
    return (
      <button
        type="button"
        onClick={() => void persistenceManager.triggerSyncNow()}
        title={formatTitle()}
        aria-live="polite"
        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 text-[11px] font-medium text-rose-400 hover:bg-rose-500/20 transition-colors"
      >
        <AlertCircle size={12} className="shrink-0" />
        <span>
          {compact
            ? 'Retry'
            : isRetrying
              ? 'Saved locally · Sync retrying'
              : 'Saved locally · Sync failed (Retry)'}
        </span>
      </button>
    );
  }

  if (status.state === 'saving') {
    return (
      <span
        title={formatTitle()}
        aria-live="polite"
        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--foreground-secondary)]"
      >
        <Loader2 size={12} className="animate-spin text-[var(--primary)] shrink-0" />
        <span>Saving...</span>
      </span>
    );
  }

  if (status.state === 'syncing') {
    return (
      <span
        title={formatTitle()}
        aria-live="polite"
        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--primary)]"
      >
        <RefreshCw size={12} className="animate-spin shrink-0" />
        <span>Syncing...</span>
      </span>
    );
  }

  if (status.state === 'offline-saved') {
    return (
      <span
        title={formatTitle()}
        aria-live="polite"
        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 text-[11px] font-medium text-amber-500 dark:text-amber-400"
      >
        <CloudOff size={12} className="shrink-0" />
        <span>{compact ? 'Offline' : 'Offline — changes saved locally'}</span>
      </span>
    );
  }

  return (
    <span
      title={formatTitle()}
      aria-live="polite"
      className={cx(
        'inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--foreground-secondary)] transition-colors',
      )}
    >
      <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
      <span>{compact ? 'Saved' : 'All changes saved'}</span>
    </span>
  );
}
