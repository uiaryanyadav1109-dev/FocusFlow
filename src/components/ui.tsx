import type { ButtonHTMLAttributes, ReactNode } from 'react';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

type Variant = 'primary' | 'subtle' | 'ghost' | 'amber' | 'gradient' | 'danger';

export function Button({
  variant = 'subtle',
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary:
      'bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] font-semibold shadow-sm active:scale-[0.98]',
    gradient:
      'bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold hover:opacity-95 shadow-sm active:scale-[0.98]',
    subtle:
      'bg-[var(--background-secondary)] text-[var(--foreground)] hover:bg-[var(--hover-surface)] border border-[var(--border)] hover:border-[var(--border-hover)] active:scale-[0.98]',
    ghost:
      'text-[var(--foreground-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--hover-surface)] active:scale-[0.98]',
    amber:
      'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 active:scale-[0.98]',
    danger:
      'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 active:scale-[0.98]',
  };

  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald/60 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100',
        styles[variant],
        className,
      )}
    />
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
        'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald/60',
        active
          ? 'bg-brand-emerald/15 text-brand-emerald border border-brand-emerald/40 shadow-sm'
          : 'bg-elevated text-ink-400 hover:text-ink-100 border border-[var(--ff-border)] hover:border-[var(--ff-border-hover)]',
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
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cx(
        'rounded-2xl glass-card p-5 text-ink-200',
        onClick && 'cursor-pointer',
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
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 border border-[var(--ff-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald/60',
        checked ? 'bg-brand-emerald' : 'bg-ink-800',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-md transition-all duration-200',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  );
}
