import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Check, Loader2, X } from 'lucide-react';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

type Variant = 'primary' | 'subtle' | 'ghost' | 'amber' | 'gradient' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  loadingText?: string;
  success?: boolean;
}

export function Button({
  variant = 'subtle',
  loading = false,
  loadingText,
  success = false,
  disabled,
  children,
  className,
  ...p
}: ButtonProps) {
  const styles: Record<Variant, string> = {
    primary:
      'bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold hover:brightness-110 shadow-[0_6px_20px_-6px_rgba(99,102,241,0.55)] active:scale-[0.98]',
    gradient:
      'bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 text-white font-semibold hover:brightness-110 shadow-[0_8px_24px_-6px_rgba(99,102,241,0.55)] active:scale-[0.98]',
    subtle:
      'bg-[var(--surface)]/80 backdrop-blur-md text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-[var(--border)] hover:border-[var(--border-hover)] shadow-sm active:scale-[0.98]',
    ghost:
      'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] active:scale-[0.98]',
    amber:
      'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 active:scale-[0.98]',
    danger:
      'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 active:scale-[0.98]',
  };

  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      {...p}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/60 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
        styles[variant],
        className,
      )}
    >
      {loading && <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />}
      {!loading && success && <Check size={14} className="shrink-0" aria-hidden="true" />}
      <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
        {loading && loadingText ? loadingText : children}
      </span>
    </button>
  );
}

export function Chip({
  active,
  onClick,
  children,
  title,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/60',
        active
          ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)] shadow-sm'
          : 'bg-[var(--surface)]/70 text-[var(--foreground-secondary)] hover:text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--border-hover)]',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400', className)}>
      {children}
    </div>
  );
}

export function Card({
  children,
  className,
  onClick,
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}) {
  const isInteractive = Boolean(interactive || onClick);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={cx(
        'rounded-2xl glass-card p-5 text-ink-200',
        isInteractive &&
          'glass-card-interactive cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/60',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'cyan' | 'neutral';
  className?: string;
}) {
  const tones = {
    emerald: 'bg-brand-emerald/15 text-brand-emerald border-brand-emerald/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    indigo: 'bg-brand-indigo/15 text-brand-indigo border-brand-indigo/25',
    cyan: 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/25',
    neutral: 'bg-elevated text-ink-400 border-[var(--ff-border)]',
  };

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 border border-[var(--ff-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/60 disabled:opacity-45 disabled:cursor-not-allowed',
        checked ? 'bg-[var(--primary)]' : 'bg-[var(--background-secondary)]',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-md transition-all duration-200 ease-out',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  onClear?: () => void;
}

export function Input({ error, onClear, value, className, ...props }: InputProps) {
  const showClear = Boolean(onClear && typeof value === 'string' && value.length > 0);
  return (
    <div className="relative w-full">
      <input
        {...props}
        value={value}
        aria-invalid={Boolean(error) || undefined}
        className={cx(
          'w-full rounded-xl border bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]',
          error
            ? 'border-rose-500/60 focus-visible:ring-rose-500/40'
            : 'border-[var(--border)] hover:border-[var(--border-hover)]',
          showClear && 'pr-8',
          className,
        )}
      />
      {showClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear input"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] transition-colors duration-150"
        >
          <X size={13} />
        </button>
      )}
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export function Textarea({ error, className, ...props }: TextareaProps) {
  return (
    <div className="w-full">
      <textarea
        {...props}
        aria-invalid={Boolean(error) || undefined}
        className={cx(
          'w-full rounded-xl border bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] resize-y',
          error
            ? 'border-rose-500/60 focus-visible:ring-rose-500/40'
            : 'border-[var(--border)] hover:border-[var(--border-hover)]',
          className,
        )}
      />
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({
  error,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  return (
    <div className="w-full">
      <select
        {...props}
        aria-invalid={Boolean(error) || undefined}
        className={cx(
          'w-full rounded-xl border bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--foreground)]',
          error
            ? 'border-rose-500/60 focus-visible:ring-rose-500/40'
            : 'border-[var(--border)] hover:border-[var(--border-hover)]',
          className,
        )}
      >
        {children}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  closeOnBackdrop?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
  closeOnBackdrop = true,
}: ModalProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cx(
          'w-full max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]/95 backdrop-blur-xl shadow-[var(--shadow-panel)] animate-modal-enter focus:outline-none',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors duration-150"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-3.5 border-t border-[var(--border)] bg-[var(--background-secondary)]/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('ff-skeleton', className)} />;
}

export function SkeletonView() {
  return (
    <div className="space-y-5 py-2" aria-busy="true" aria-label="Loading content">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Skeleton className="h-56 w-full rounded-2xl lg:col-span-2" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}) {
  return (
    <Card
      className={cx(
        'flex flex-col items-center justify-center text-center p-8 space-y-3 border-dashed',
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--primary)]">
        {icon}
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">{title}</h3>
        <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{description}</p>
      </div>
      {(actionLabel || secondaryLabel) && (
        <div className="pt-1 flex flex-wrap justify-center gap-2">
          {actionLabel && onAction && (
            <Button variant="primary" className="text-xs py-1.5 px-3.5" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button variant="subtle" className="text-xs py-1.5 px-3.5" onClick={onSecondaryAction}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
