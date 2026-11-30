import { cx } from './ui';

export type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<LogoSize, string> = {
  sm: 'h-7 w-7 rounded-lg',
  md: 'h-9 w-9 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
  xl: 'h-16 w-16 rounded-2xl',
};

const TEXT_CLASSES: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

interface BrandLogoProps {
  size?: LogoSize;
  showText?: boolean;
  className?: string;
  interactive?: boolean;
}

export function BrandLogo({
  size = 'md',
  showText = true,
  className,
  interactive = true,
}: BrandLogoProps) {
  return (
    <div className={cx('inline-flex items-center gap-2.5 min-w-0 select-none', className)}>
      <img
        src="/logo.png"
        alt={showText ? '' : 'FocusFlow'}
        aria-hidden={showText ? true : undefined}
        decoding="async"
        className={cx(
          'shrink-0 object-contain transition-transform duration-200',
          interactive && 'hover:scale-[1.04]',
          SIZE_CLASSES[size],
        )}
      />
      {showText && (
        <span
          className={cx(
            'font-serif tracking-tight text-[var(--foreground)] truncate',
            TEXT_CLASSES[size],
          )}
        >
          Focus<span className="text-[var(--primary)] font-sans font-bold">Flow</span>
        </span>
      )}
    </div>
  );
}
