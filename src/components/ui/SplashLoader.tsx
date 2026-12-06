import { cx } from './primitives';

interface SplashLoaderProps {
  compact?: boolean;
  label?: string;
  exiting?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onContinueOffline?: () => void;
}

export function SplashLoader({
  compact = false,
  label = 'Preparing your workspace...',
  exiting = false,
  error = null,
  onRetry,
  onContinueOffline,
}: SplashLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!error}
      className={cx(
        'flex flex-col items-center justify-center bg-[#09090B] text-zinc-100 transition-opacity duration-300 ease-out motion-reduce:transition-none',
        '[html[data-theme="light"]_&]:bg-[#FAFAFA] [html[data-theme="light"]_&]:text-zinc-950',
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100',
        compact ? 'h-56 w-[380px] p-6' : 'min-h-[100dvh] w-full px-6 py-10',
      )}
    >
      <div className="w-full max-w-xs flex flex-col items-center text-center gap-5 animate-splash-logo motion-reduce:animate-none">
        {/* Monochrome Branded Symbol */}
        <div
          className={cx(
            'relative flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/90 shadow-lg',
            '[html[data-theme="light"]_&]:border-zinc-200 [html[data-theme="light"]_&]:bg-white [html[data-theme="light"]_&]:shadow-sm',
            compact ? 'h-14 w-14' : 'h-16 w-16',
          )}
        >
          <img
            src="/logo.png"
            alt="FocusFlow"
            width={compact ? 36 : 42}
            height={compact ? 36 : 42}
            decoding="async"
            className="object-contain rounded-xl grayscale contrast-125 select-none"
          />
        </div>

        {/* Monochrome Wordmark */}
        <div className="space-y-1.5">
          <div className="text-xl sm:text-2xl font-semibold tracking-tight text-white [html[data-theme='light']_&]:text-zinc-950">
            Focus<span className="font-normal text-zinc-400 [html[data-theme='light']_&]:text-zinc-500">Flow</span>
          </div>
          {!error && (
            <p className="text-xs sm:text-sm text-zinc-400 [html[data-theme='light']_&]:text-zinc-600">
              {label}
            </p>
          )}
        </div>

        {/* Refined Monochrome Progress Indicator or Error Recovery */}
        {error ? (
          <div className="w-full space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 [html[data-theme='light']_&]:border-zinc-200 [html[data-theme='light']_&]:bg-white">
            <p className="text-xs text-zinc-300 [html[data-theme='light']_&]:text-zinc-700 leading-relaxed">
              {error}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors [html[data-theme='light']_&]:bg-zinc-950 [html[data-theme='light']_&]:text-white [html[data-theme='light']_&]:hover:bg-zinc-800"
                >
                  Retry
                </button>
              )}
              {onContinueOffline && (
                <button
                  type="button"
                  onClick={onContinueOffline}
                  className="rounded-lg border border-zinc-700 px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors [html[data-theme='light']_&]:border-zinc-300 [html[data-theme='light']_&]:text-zinc-700 [html[data-theme='light']_&]:hover:bg-zinc-100"
                >
                  Continue Locally
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            className={cx(
              'relative h-[2px] overflow-hidden rounded-full bg-zinc-800 [html[data-theme="light"]_&]:bg-zinc-200',
              compact ? 'w-36' : 'w-44',
            )}
            aria-hidden="true"
          >
            <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-zinc-500 via-white to-zinc-500 [html[data-theme='light']_&]:from-zinc-400 [html[data-theme='light']_&]:via-zinc-950 [html[data-theme='light']_&]:to-zinc-400 animate-splash-progress motion-reduce:animate-none motion-reduce:w-3/5 motion-reduce:translate-x-0" />
          </div>
        )}
      </div>
    </div>
  );
}
