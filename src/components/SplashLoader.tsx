import { BrandLogo } from './BrandLogo';
import { cx } from './ui';

interface SplashLoaderProps {
  compact?: boolean;
  label?: string;
}

export function SplashLoader({ compact = false, label = 'Preparing workspace...' }: SplashLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx(
        'flex flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)] animate-fade-in',
        compact ? 'h-56 w-[380px] p-6' : 'min-h-screen w-full p-8',
      )}
    >
      <div className="relative flex flex-col items-center gap-4">
        <div className="relative animate-float-gentle motion-reduce:animate-none">
          <div className="pointer-events-none absolute -inset-3 rounded-3xl bg-[var(--primary)] opacity-15 blur-xl animate-pulse-glow motion-reduce:animate-none" />
          <BrandLogo size={compact ? 'lg' : 'xl'} showText={false} interactive={false} />
        </div>
        <div className="text-center space-y-1">
          <div className="font-serif text-xl tracking-tight text-[var(--foreground)]">
            Focus<span className="text-[var(--primary)] font-sans font-bold">Flow</span>
          </div>
          <p className="text-xs text-[var(--muted)]">{label}</p>
        </div>
      </div>
    </div>
  );
}
