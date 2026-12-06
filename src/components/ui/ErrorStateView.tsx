import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Home,
  LayoutDashboard,
  Lock,
  RefreshCw,
  ServerCrash,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Button, Card, cx } from './primitives';

export type ErrorVariant = '404' | '500' | 'network' | 'auth' | 'maintenance';

export interface ErrorStateViewProps {
  variant: ErrorVariant;
  title?: string;
  description?: string;
  isAuthenticated?: boolean;
  compact?: boolean;
  onGoHome?: () => void;
  onGoDashboard?: () => void;
  onGoBack?: () => void;
  onRetry?: () => void | Promise<void>;
  onSignIn?: () => void;
  onContinueOffline?: () => void;
  retryCooldownMs?: number;
}

interface VariantMeta {
  badge: string;
  defaultTitle: string;
  defaultDescription: string;
  accentClass: string;
}

const VARIANT_META: Record<ErrorVariant, VariantMeta> = {
  '404': {
    badge: '404 · Page Not Found',
    defaultTitle: "Looks like you've lost your focus.",
    defaultDescription:
      "The page or section you're looking for doesn't exist or may have moved. Your tasks, timers, and saved preferences are safe.",
    accentClass: 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)]',
  },
  '500': {
    badge: '500 · Unexpected Error',
    defaultTitle: 'Something went wrong on our end',
    defaultDescription:
      'FocusFlow hit an unexpected error while rendering this view. Your timers, tasks, and local workspace data remain intact.',
    accentClass:
      'bg-[var(--terracotta-soft)] text-[var(--terracotta)] border-[var(--terracotta-border)]',
  },
  network: {
    badge: 'Connection · Offline',
    defaultTitle: 'Unable to reach FocusFlow',
    defaultDescription:
      'Please check your internet connection. Any unsaved work and local focus records are preserved safely in this browser.',
    accentClass: 'bg-[var(--sand-soft)] text-[var(--sand)] border-[var(--sand-border)]',
  },
  auth: {
    badge: 'Session · Authentication',
    defaultTitle: 'Your session needs attention',
    defaultDescription:
      'Your sign-in session may have expired or the authentication service could not be reached. Your account and saved data remain intact.',
    accentClass:
      'bg-[var(--lavender-muted-soft)] text-[var(--lavender-muted)] border-[var(--lavender-muted-border)]',
  },
  maintenance: {
    badge: '503 · Temporarily Unavailable',
    defaultTitle: 'Service temporarily unavailable',
    defaultDescription:
      'FocusFlow cloud services are temporarily unavailable right now. You can retry shortly or continue working locally.',
    accentClass: 'bg-[var(--platinum-soft)] text-[var(--platinum)] border-[var(--platinum-border)]',
  },
};

function VariantIllustration({
  variant,
  isOnline,
}: {
  variant: ErrorVariant;
  isOnline: boolean;
}) {
  if (variant === '404') {
    return (
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]">
        <Compass size={30} strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }
  if (variant === 'network') {
    return (
      <div
        className={cx(
          'relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border transition-colors',
          isOnline
            ? 'border-[var(--sage-border)] bg-[var(--sage-soft)] text-[var(--sage)]'
            : 'border-[var(--sand-border)] bg-[var(--sand-soft)] text-[var(--sand)]',
        )}
      >
        {isOnline ? (
          <Wifi size={28} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <WifiOff size={28} strokeWidth={1.75} aria-hidden="true" />
        )}
      </div>
    );
  }
  if (variant === 'auth') {
    return (
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--lavender-muted-border)] bg-[var(--lavender-muted-soft)] text-[var(--lavender-muted)]">
        <Lock size={28} strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }
  if (variant === 'maintenance') {
    return (
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--platinum-border)] bg-[var(--platinum-soft)] text-[var(--platinum)]">
        <ServerCrash size={28} strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--terracotta-border)] bg-[var(--terracotta-soft)] text-[var(--terracotta)]">
      <AlertTriangle size={28} strokeWidth={1.75} aria-hidden="true" />
    </div>
  );
}

/**
 * Sanitizes error messages so stack traces, local file paths, database errors,
 * or tokens are never surfaced to end users.
 */
export function sanitizeUserErrorMessage(rawMessage?: string | null): string | null {
  if (!rawMessage) return null;
  const trimmed = rawMessage.trim();
  if (!trimmed) return null;

  const sensitivePatterns = [
    /at\s+\S+\s+\(/i,
    /[a-zA-Z]:\\/,
    /\/src\//i,
    /postgres|sql|supabase|jwt|bearer|apikey|service_role|token/i,
    /\b(select|insert|update|delete)\b.*\b(from|into|where)\b/i,
    /stack|syntaxerror|typeerror|referenceerror/i,
  ];
  if (sensitivePatterns.some((re) => re.test(trimmed)) || trimmed.length > 180) {
    return null;
  }
  return trimmed;
}

export function ErrorStateView({
  variant,
  title,
  description,
  isAuthenticated = false,
  compact = false,
  onGoHome,
  onGoDashboard,
  onGoBack,
  onRetry,
  onSignIn,
  onContinueOffline,
  retryCooldownMs = 1500,
}: ErrorStateViewProps) {
  const meta = VARIANT_META[variant];
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [retrying, setRetrying] = useState(false);
  const lastRetryAtRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const safeGoHome = () => {
    if (onGoHome) {
      onGoHome();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  const safeGoDashboard = () => {
    if (onGoDashboard) {
      onGoDashboard();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/#app/overview');
    }
  };

  const safeGoBack = () => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    if (typeof window !== 'undefined') {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        safeGoHome();
      }
    }
  };

  const handleThrottledRetry = async () => {
    if (!onRetry || retrying) return;
    const now = Date.now();
    if (now - lastRetryAtRef.current < retryCooldownMs) return;
    lastRetryAtRef.current = now;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      window.setTimeout(() => setRetrying(false), 300);
    }
  };

  const safeDescription = sanitizeUserErrorMessage(description) ?? meta.defaultDescription;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cx(
        'flex flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)] font-sans px-4 sm:px-6',
        compact ? 'py-10' : 'min-h-[100dvh] py-12',
      )}
    >
      <div className="w-full max-w-lg animate-fade-in-up motion-reduce:animate-none">
        {!compact && (
          <div className="mb-6 flex justify-center">
            <a
              href="/"
              onClick={(e) => {
                if (onGoHome) {
                  e.preventDefault();
                  onGoHome();
                }
              }}
              aria-label="FocusFlow Home"
              className="inline-flex items-center gap-2.5 rounded-xl px-2 py-1 text-[var(--foreground)] hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              <BrandLogo size="md" />
              <span className="text-lg font-semibold tracking-tight">FocusFlow</span>
            </a>
          </div>
        )}

        <Card className="p-6 sm:p-8 text-center space-y-6 bg-[var(--surface)] border-[var(--border)] shadow-xl">
          <div className="space-y-4">
            <VariantIllustration variant={variant} isOnline={isOnline} />
            <div className="flex justify-center">
              <span
                className={cx(
                  'inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide uppercase',
                  meta.accentClass,
                )}
              >
                {meta.badge}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--foreground)]">
              {title || meta.defaultTitle}
            </h1>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed max-w-md mx-auto">
              {safeDescription}
            </p>
          </div>

          {variant === 'network' && (
            <div
              className={cx(
                'mx-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium',
                isOnline
                  ? 'border-[var(--sage-border)] bg-[var(--sage-soft)] text-[var(--sage)]'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--muted-foreground)]',
              )}
            >
              <span
                className={cx(
                  'h-2 w-2 rounded-full',
                  isOnline ? 'bg-[var(--sage)]' : 'bg-[var(--sand)]',
                )}
                aria-hidden="true"
              />
              {isOnline ? 'Connection restored — ready to retry' : 'Waiting for connection...'}
            </div>
          )}

          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            {variant === '404' && (
              <>
                <Button variant="primary" onClick={safeGoHome} className="text-xs sm:text-sm py-2.5 px-4">
                  <Home size={15} aria-hidden="true" />
                  <span>Back to Home</span>
                </Button>
                {isAuthenticated && (
                  <Button
                    variant="subtle"
                    onClick={safeGoDashboard}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <LayoutDashboard size={15} aria-hidden="true" />
                    <span>Go to Dashboard</span>
                  </Button>
                )}
                <Button variant="ghost" onClick={safeGoBack} className="text-xs sm:text-sm py-2.5 px-4">
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Go Back</span>
                </Button>
              </>
            )}

            {(variant === '500' || variant === 'maintenance') && (
              <>
                {onRetry && (
                  <Button
                    variant="primary"
                    onClick={() => void handleThrottledRetry()}
                    disabled={retrying}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <RefreshCw size={15} className={retrying ? 'animate-spin' : ''} aria-hidden="true" />
                    <span>{retrying ? 'Retrying...' : 'Try Again'}</span>
                  </Button>
                )}
                <Button variant="subtle" onClick={safeGoHome} className="text-xs sm:text-sm py-2.5 px-4">
                  <Home size={15} aria-hidden="true" />
                  <span>Back to Home</span>
                </Button>
                {onContinueOffline && (
                  <Button
                    variant="ghost"
                    onClick={onContinueOffline}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <span>Continue Locally</span>
                  </Button>
                )}
              </>
            )}

            {variant === 'network' && (
              <>
                {onRetry && (
                  <Button
                    variant="primary"
                    onClick={() => void handleThrottledRetry()}
                    disabled={retrying}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <RefreshCw size={15} className={retrying ? 'animate-spin' : ''} aria-hidden="true" />
                    <span>{retrying ? 'Reconnecting...' : 'Retry Connection'}</span>
                  </Button>
                )}
                {onContinueOffline && (
                  <Button
                    variant="subtle"
                    onClick={onContinueOffline}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <span>Continue Locally</span>
                  </Button>
                )}
                <Button variant="ghost" onClick={safeGoHome} className="text-xs sm:text-sm py-2.5 px-4">
                  <Home size={15} aria-hidden="true" />
                  <span>Back to Home</span>
                </Button>
              </>
            )}

            {variant === 'auth' && (
              <>
                {onSignIn && (
                  <Button variant="primary" onClick={onSignIn} className="text-xs sm:text-sm py-2.5 px-4">
                    <Lock size={15} aria-hidden="true" />
                    <span>Sign In Again</span>
                  </Button>
                )}
                {onRetry && (
                  <Button
                    variant={onSignIn ? 'subtle' : 'primary'}
                    onClick={() => void handleThrottledRetry()}
                    disabled={retrying}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <RefreshCw size={15} className={retrying ? 'animate-spin' : ''} aria-hidden="true" />
                    <span>{retrying ? 'Checking...' : 'Retry Session'}</span>
                  </Button>
                )}
                {onContinueOffline && (
                  <Button
                    variant="ghost"
                    onClick={onContinueOffline}
                    className="text-xs sm:text-sm py-2.5 px-4"
                  >
                    <span>Continue in Guest Mode</span>
                  </Button>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
