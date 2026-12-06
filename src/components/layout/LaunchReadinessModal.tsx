import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { Button, Card } from '../ui/primitives';
import { getStorageHealth, safeJsonParse, safeStorageSetItem } from '../../services/storage';

export type ReadinessStatus = 'pending' | 'passed' | 'blocked';

export type ReadinessCategory =
  | 'Functionality'
  | 'Authentication'
  | 'Data'
  | 'Security'
  | 'Design'
  | 'Accessibility'
  | 'Performance'
  | 'Reliability'
  | 'Deployment'
  | 'Extension';

export interface ReadinessItem {
  id: string;
  category: ReadinessCategory;
  title: string;
  description: string;
  status: ReadinessStatus;
  notes: string;
}

export const READINESS_STORAGE_KEY = 'focusflow_launch_readiness';

export const DEFAULT_READINESS_ITEMS: ReadinessItem[] = [
  {
    id: 'func-timer',
    category: 'Functionality',
    title: 'Focus & Break Timer Lifecycle',
    description: 'Start, pause, resume, skip break, and session completion record accurately.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'func-planner',
    category: 'Functionality',
    title: 'Tasks, Planner & Habits CRUD',
    description: 'Create, edit, prioritize, reschedule, and complete tasks and habits cleanly.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'auth-session',
    category: 'Authentication',
    title: 'Sign-In, Sign-Out & Session Recovery',
    description: 'Expired tokens and guest-to-cloud transitions preserve local unsaved work.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'data-sync',
    category: 'Data',
    title: 'Export, Import & Cloud Sync Integrity',
    description: 'JSON export/import and cloud sync handle conflicts without duplicating records.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'sec-privacy',
    category: 'Security',
    title: 'No Secret Leakage & Safe Storage',
    description: 'No credentials in client bundles; distraction logs and notes stay private by default.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'design-themes',
    category: 'Design',
    title: 'Light/Dark Themes & Responsive Layout',
    description: 'Consistent contrast, spacing, and zero horizontal overflow on mobile and desktop.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'a11y-keyboard',
    category: 'Accessibility',
    title: 'Keyboard Navigation & Reduced Motion',
    description: 'All modals trap/restore focus, buttons have labels, and reduced-motion is honored.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'perf-bundle',
    category: 'Performance',
    title: 'Lazy Route Loading & Smooth Interactions',
    description: 'Secondary views code-split cleanly and pointer/timer updates avoid jank.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'rel-recovery',
    category: 'Reliability',
    title: 'Error Boundaries, Offline & Storage Recovery',
    description: 'Component crashes, offline transitions, and quota errors degrade gracefully.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'dep-pwa',
    category: 'Deployment',
    title: 'Production Build, Manifest & Service Worker',
    description: 'Production TypeScript + Vite builds pass cleanly and PWA assets resolve.',
    status: 'pending',
    notes: '',
  },
  {
    id: 'ext-sync',
    category: 'Extension',
    title: 'Chrome Extension Blocker & Timer Sync',
    description: 'Extension rules, active session state, and multi-tab BroadcastChannel stay aligned.',
    status: 'pending',
    notes: '',
  },
];

export function loadReadinessItems(): ReadinessItem[] {
  if (typeof localStorage === 'undefined') return DEFAULT_READINESS_ITEMS.map((i) => ({ ...i }));
  const raw = localStorage.getItem(READINESS_STORAGE_KEY);
  const parsed = safeJsonParse<Partial<ReadinessItem>[] | null>(raw, null, READINESS_STORAGE_KEY);
  if (!Array.isArray(parsed)) return DEFAULT_READINESS_ITEMS.map((i) => ({ ...i }));

  const byId = new Map(parsed.filter((p) => p && typeof p.id === 'string').map((p) => [p.id!, p]));
  return DEFAULT_READINESS_ITEMS.map((def) => {
    const saved = byId.get(def.id);
    if (!saved) return { ...def };
    const status: ReadinessStatus =
      saved.status === 'passed' || saved.status === 'blocked' ? saved.status : 'pending';
    return {
      ...def,
      status,
      notes: typeof saved.notes === 'string' ? saved.notes : '',
    };
  });
}

export function saveReadinessItems(items: ReadinessItem[]): boolean {
  return safeStorageSetItem(READINESS_STORAGE_KEY, JSON.stringify(items));
}

export function computeReadinessProgress(items: ReadinessItem[]) {
  const total = items.length;
  const passed = items.filter((i) => i.status === 'passed').length;
  const blocked = items.filter((i) => i.status === 'blocked').length;
  const pending = total - passed - blocked;
  const percent = total > 0 ? Math.round((passed / total) * 100) : 0;
  return { total, passed, blocked, pending, percent };
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function LaunchReadinessModal({ open, onClose }: Props) {
  const [items, setItems] = useState<ReadinessItem[]>(() => loadReadinessItems());
  const [confirmReset, setConfirmReset] = useState(false);
  const [filterCategory, setFilterCategory] = useState<'ALL' | ReadinessCategory>('ALL');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const progress = useMemo(() => computeReadinessProgress(items), [items]);
  const storageHealth = getStorageHealth();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const hasServiceWorker = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  if (!open) return null;

  const updateItem = (id: string, patch: Partial<ReadinessItem>) => {
    const next = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setItems(next);
    saveReadinessItems(next);
  };

  const handleReset = () => {
    const fresh = DEFAULT_READINESS_ITEMS.map((i) => ({ ...i }));
    setItems(fresh);
    saveReadinessItems(fresh);
    setConfirmReset(false);
  };

  const categories = Array.from(new Set(DEFAULT_READINESS_ITEMS.map((i) => i.category)));
  const visibleItems =
    filterCategory === 'ALL' ? items : items.filter((i) => i.category === filterCategory);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-readiness-title"
      onClick={onClose}
    >
      <div className="w-full max-w-3xl animate-modal-enter" onClick={(e) => e.stopPropagation()}>
      <Card
        className="w-full max-h-[88vh] flex flex-col overflow-hidden bg-[var(--surface)] border-[var(--border)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck size={20} className="text-[var(--primary)]" />
            <div>
              <h2 id="launch-readiness-title" className="text-base font-semibold text-[var(--foreground)]">
                Production Launch Readiness Checklist
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {progress.passed}/{progress.total} passed ({progress.percent}%) · {progress.blocked} blocked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close launch readiness checklist"
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-elevated)] hover:text-[var(--foreground)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-4 space-y-4 overflow-y-auto flex-1">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
            <p>
              <strong>Important:</strong> Manual checklist items track your team&apos;s verification
              status and do <strong>not</strong> automatically verify behavior technically. Always
              run automated build/test checks and manual QA before shipping.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
              <div className="text-[var(--muted-foreground)]">Runtime Storage Health</div>
              <div className="mt-1 font-medium text-[var(--foreground)]">
                {storageHealth.quotaExceeded || storageHealth.corruptedKeys.length > 0
                  ? 'Attention Needed'
                  : 'Healthy (No Quota/Parse Errors)'}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
              <div className="text-[var(--muted-foreground)]">Network State</div>
              <div className="mt-1 font-medium text-[var(--foreground)]">
                {isOnline ? 'Online' : 'Offline Mode Active'}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
              <div className="text-[var(--muted-foreground)]">PWA Service Worker API</div>
              <div className="mt-1 font-medium text-[var(--foreground)]">
                {hasServiceWorker ? 'Supported in Browser' : 'Unavailable'}
              </div>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
            <div
              className="h-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCategory('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                filterCategory === 'ALL'
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                  : 'bg-[var(--surface-elevated)] text-[var(--muted-foreground)] border-[var(--border)]'
              }`}
            >
              All ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                  filterCategory === cat
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                    : 'bg-[var(--surface-elevated)] text-[var(--muted-foreground)] border-[var(--border)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--primary)]">
                      {item.category}
                    </span>
                    <h3 className="text-sm font-medium text-[var(--foreground)]">{item.title}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { status: 'passed' })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border ${
                        item.status === 'passed'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'border-[var(--border)] text-[var(--muted-foreground)]'
                      }`}
                    >
                      <CheckCircle2 size={12} /> Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { status: 'blocked' })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border ${
                        item.status === 'blocked'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'border-[var(--border)] text-[var(--muted-foreground)]'
                      }`}
                    >
                      <XCircle size={12} /> Blocked
                    </button>
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { status: 'pending' })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border ${
                        item.status === 'pending'
                          ? 'bg-[var(--surface)] text-[var(--foreground)] border-[var(--primary)]'
                          : 'border-[var(--border)] text-[var(--muted-foreground)]'
                      }`}
                    >
                      <ShieldAlert size={12} /> Pending
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={item.notes}
                  onChange={(e) => updateItem(item.id, { notes: e.target.value })}
                  placeholder="Verification notes, blocker details, or PR/test reference..."
                  aria-label={`Notes for ${item.title}`}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-t border-[var(--border)] bg-[var(--surface-elevated)]">
          {confirmReset ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-rose-400">Reset all checklist statuses and notes?</span>
              <Button variant="danger" className="text-xs py-1 px-2.5" onClick={handleReset}>
                Confirm Reset
              </Button>
              <Button
                variant="ghost"
                className="text-xs py-1 px-2.5"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              className="text-xs py-1.5 px-3"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={14} /> Reset Checklist
            </Button>
          )}
          <Button variant="primary" className="text-xs py-1.5 px-4" onClick={onClose}>
            Done
          </Button>
        </div>
      </Card>
      </div>
    </div>
  );
}
