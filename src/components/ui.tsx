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
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Info, Loader2, X } from 'lucide-react';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

type Variant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'gold'
  | 'accent'
  | 'subtle'
  | 'ghost'
  | 'amber'
  | 'gradient'
  | 'danger'
  | 'destructive';

type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  success?: boolean;
}

export function Button({
  variant = 'subtle',
  size = 'md',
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
      'bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] font-semibold shadow-sm active:scale-[0.98]',
    secondary:
      'bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-[var(--border)] hover:border-[var(--border-hover)] shadow-sm active:scale-[0.98]',
    tertiary:
      'bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-transparent active:scale-[0.98]',
    gold:
      'bg-[var(--gold)] text-[var(--gold-foreground)] hover:bg-[var(--gold-hover)] font-semibold shadow-sm active:scale-[0.98]',
    accent:
      'bg-[var(--page-accent)] text-[var(--page-accent-foreground)] hover:bg-[var(--page-accent-hover)] font-semibold shadow-sm active:scale-[0.98]',
    gradient:
      'bg-[image:var(--grad-gold)] text-[var(--gold-foreground)] font-semibold hover:brightness-105 shadow-sm active:scale-[0.98]',
    subtle:
      'bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-[var(--border)] hover:border-[var(--border-hover)] shadow-sm active:scale-[0.98]',
    ghost:
      'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] active:scale-[0.98]',
    amber:
      'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 active:scale-[0.98]',
    danger:
      'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 active:scale-[0.98]',
    destructive:
      'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 active:scale-[0.98]',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg',
    md: 'h-9 px-4 text-sm rounded-xl',
    lg: 'h-11 px-5 text-sm rounded-xl',
    icon: 'h-9 w-9 p-0 rounded-xl',
  };

  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      {...p}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--page-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
        sizes[size],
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
  tone = 'accent',
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
  tone?: 'accent' | 'gold' | 'monochrome';
  className?: string;
}) {
  const activeClass =
    tone === 'accent'
      ? 'bg-[var(--page-accent-soft)] text-[var(--page-accent)] border border-[var(--page-accent-border)] shadow-sm'
      : tone === 'gold'
        ? 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)] shadow-sm'
        : 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)] shadow-sm';

  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]',
        active
          ? activeClass
          : 'bg-[var(--surface)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--border-hover)]',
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
          'glass-card-interactive cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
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
  tone?:
    | 'gold'
    | 'accent'
    | 'sage'
    | 'terracotta'
    | 'roseDust'
    | 'lavender'
    | 'sand'
    | 'teal'
    | 'copper'
    | 'emerald'
    | 'amber'
    | 'rose'
    | 'indigo'
    | 'cyan'
    | 'neutral';
  className?: string;
}) {
  const tones = {
    gold: 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)]',
    accent: 'bg-[var(--page-accent-soft)] text-[var(--page-accent)] border-[var(--page-accent-border)]',
    sage: 'bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage-border)]',
    terracotta: 'bg-[var(--terracotta-soft)] text-[var(--terracotta)] border-[var(--terracotta-border)]',
    roseDust: 'bg-[var(--rose-dust-soft)] text-[var(--rose-dust)] border-[var(--rose-dust-border)]',
    lavender: 'bg-[var(--lavender-muted-soft)] text-[var(--lavender-muted)] border-[var(--lavender-muted-border)]',
    sand: 'bg-[var(--sand-soft)] text-[var(--sand)] border-[var(--sand-border)]',
    teal: 'bg-[var(--teal-muted-soft)] text-[var(--teal-muted)] border-[var(--teal-muted-border)]',
    copper: 'bg-[var(--copper-soft)] text-[var(--copper)] border-[var(--copper-border)]',
    emerald: 'bg-brand-emerald/15 text-brand-emerald border-brand-emerald/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    indigo: 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)]',
    cyan: 'bg-[var(--accent-soft)] text-[var(--foreground-secondary)] border-[var(--border-hover)]',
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
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 border border-[var(--ff-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] disabled:opacity-45 disabled:cursor-not-allowed',
        checked ? 'bg-[var(--gold)] border-[var(--gold-border)]' : 'bg-[var(--background-secondary)]',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4 w-4 rounded-full shadow-md transition-all duration-200 ease-out',
          checked
            ? 'left-[22px] bg-[var(--gold-foreground)]'
            : 'left-0.5 bg-[var(--foreground-secondary)]',
        )}
      />
    </button>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  onClear?: () => void;
  leftIcon?: ReactNode;
}

export function Input({ error, onClear, leftIcon, value, className, ...props }: InputProps) {
  const showClear = Boolean(onClear && typeof value === 'string' && value.length > 0);
  return (
    <div className="relative w-full">
      {leftIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        >
          {leftIcon}
        </span>
      )}
      <input
        {...props}
        value={value}
        aria-invalid={Boolean(error) || undefined}
        className={cx(
          'h-9 w-full rounded-xl border bg-[var(--surface-elevated)] px-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors',
          error
            ? 'border-rose-500/60 focus-visible:ring-rose-500/40'
            : 'border-[var(--border)] hover:border-[var(--border-hover)]',
          Boolean(leftIcon) && 'pl-9',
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
          'h-9 w-full rounded-xl border bg-[var(--surface-elevated)] px-3 text-sm text-[var(--foreground)] transition-colors',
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
          'w-full max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-panel)] animate-modal-enter focus:outline-none',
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
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-3.5 border-t border-[var(--border)] bg-[var(--background-secondary)]">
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

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cx(
        'flex items-start gap-2.5 text-sm select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--border-hover)] bg-[var(--surface-elevated)] accent-[var(--page-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--page-accent)]"
      />
      <span className="space-y-0.5 leading-snug">
        <span className="block text-xs font-medium text-[var(--foreground)]">{label}</span>
        {description && (
          <span className="block text-[11px] text-[var(--muted-foreground)]">{description}</span>
        )}
      </span>
    </label>
  );
}

export function Radio({
  checked,
  onChange,
  name,
  value,
  label,
  description,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: () => void;
  name: string;
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cx(
        'flex items-start gap-2.5 text-sm select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="mt-0.5 h-4 w-4 shrink-0 border-[var(--border-hover)] bg-[var(--surface-elevated)] accent-[var(--page-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--page-accent)]"
      />
      <span className="space-y-0.5 leading-snug">
        <span className="block text-xs font-medium text-[var(--foreground)]">{label}</span>
        {description && (
          <span className="block text-[11px] text-[var(--muted-foreground)]">{description}</span>
        )}
      </span>
    </label>
  );
}

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  valueLabel,
  disabled = false,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  valueLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cx('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--foreground-secondary)]">{label}</span>
        {valueLabel && (
          <span className="font-mono text-[11px] font-semibold text-[var(--page-accent)] tabular-nums">
            {valueLabel}
          </span>
        )}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer rounded-full bg-[var(--background-secondary)] accent-[var(--page-accent)] disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'accent',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'accent';
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'accent'}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-[var(--foreground-secondary)] leading-relaxed">{description}</p>
    </Modal>
  );
}

export function AlertBanner({
  tone = 'info',
  title,
  message,
  onDismiss,
  className,
}: {
  tone?: 'success' | 'warning' | 'error' | 'info';
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}) {
  const styles = {
    success: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
    warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
    error: 'border-rose-500/35 bg-rose-500/10 text-rose-400',
    info: 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--foreground-secondary)]',
  };
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? AlertCircle
          : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs',
        styles[tone],
        className,
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          {title && <div className="font-semibold">{title}</div>}
          <div className="leading-relaxed">{message}</div>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 rounded-md p-1 opacity-75 hover:opacity-100 hover:bg-black/10 transition-opacity"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
