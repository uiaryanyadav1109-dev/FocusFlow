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
      'bg-focus text-ink-950 hover:bg-emerald-400 font-semibold shadow-glow hover:shadow-emerald-500/40 active:scale-[0.98]',
    gradient:
      'bg-gradient-to-r from-brand-indigo via-brand-violet to-brand-rose text-white font-medium hover:opacity-95 shadow-glow-indigo active:scale-[0.98]',
    subtle:
      'bg-ink-850/80 text-ink-100 hover:bg-ink-800 border border-white/10 hover:border-white/20 active:scale-[0.98] dark:text-ink-100 light:bg-white light:text-slate-800 light:border-slate-200',
    ghost:
      'text-ink-300 hover:text-white hover:bg-white/5 active:scale-[0.98]',
    amber:
      'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 active:scale-[0.98]',
    danger:
      'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30 active:scale-[0.98]',
  };

  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100',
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
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
        active
          ? 'bg-focus/15 text-focus border border-focus/40 shadow-glow'
          : 'bg-ink-850/70 text-ink-400 hover:text-ink-200 hover:bg-ink-800 border border-white/5',
      )}
    >
      {children}
    </button>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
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
        'rounded-2xl glass-card p-5 text-ink-200 transition-all duration-200',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      {children}
    </div>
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
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 border border-white/10 focus:outline-none',
        checked ? 'bg-focus' : 'bg-ink-800',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow-md transition-all duration-200',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  );
}
