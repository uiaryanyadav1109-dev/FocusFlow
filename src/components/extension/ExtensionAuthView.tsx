import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { authService, isSupabaseConfigured } from '../../services/supabase';
import { PRODUCTION_APP_URL } from '../../shared/config';
import { BrandLogo } from '../ui/BrandLogo';
import { cx } from '../ui/primitives';

type AuthMode = 'login' | 'signup' | 'forgot';

interface ExtensionAuthViewProps {
  onAuthenticated: () => void;
  onOpenWebsite: (url?: string) => void;
}

export function ExtensionAuthView({
  onAuthenticated,
  onOpenWebsite,
}: ExtensionAuthViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await authService.sendPasswordResetEmail(trimmedEmail);
        if (res.error) {
          setError(res.error);
        } else {
          setInfo('If an account exists for this email, a password reset link has been sent.');
        }
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'signup') {
        const res = await authService.signUp(
          trimmedEmail,
          password,
          name.trim() || undefined,
        );
        if (res.error) {
          setError(res.error);
        } else if (res.requiresEmailConfirmation) {
          setInfo('Check your inbox to verify your email, then sign in.');
          setMode('login');
        } else if (res.session) {
          onAuthenticated();
        }
        return;
      }

      const res = await authService.signInWithPassword(trimmedEmail, password);
      if (res.error) {
        setError(res.error);
      } else if (res.session) {
        onAuthenticated();
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] pl-8 pr-8 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--gold)] focus:outline-none';

  return (
    <div className="w-[400px] max-w-full bg-[var(--background)] p-4 text-[var(--foreground)] flex flex-col justify-between min-h-[480px]">
      <div className="space-y-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="text-[11px] text-[var(--foreground-muted)] font-medium">
              Chrome Companion
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenWebsite(PRODUCTION_APP_URL)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] transition-colors"
          >
            <span>Website</span>
            <ExternalLink size={11} />
          </button>
        </div>

        {/* Welcome Copy */}
        <div className="space-y-1">
          <h1 className="text-base font-semibold tracking-tight">
            {mode === 'login'
              ? 'Sign in to FocusFlow'
              : mode === 'signup'
                ? 'Create your FocusFlow account'
                : 'Reset your password'}
          </h1>
          <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
            Connect with your FocusFlow account to sync your focus timer, tasks, blocker rules, and
            progress across Chrome and the web app.
          </p>
        </div>

        {/* Mode Switcher */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className={cx(
                'rounded-lg py-1.5 font-medium transition-colors',
                mode === 'login'
                  ? 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)]'
                  : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfo(null);
              }}
              className={cx(
                'rounded-lg py-1.5 font-medium transition-colors',
                mode === 'signup'
                  ? 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)]'
                  : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
              )}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
          {mode === 'signup' && (
            <div className="relative">
              <User
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display name (optional)"
                autoComplete="name"
                aria-label="Display name"
                className={inputClass}
              />
            </div>
          )}

          <div className="relative">
            <Mail
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              aria-label="Email address"
              required
              className={inputClass}
            />
          </div>

          {mode !== 'forgot' && (
            <div className="relative">
              <Lock
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                aria-label="Password"
                required
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
              >
                {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError(null);
                  setInfo(null);
                }}
                className="text-[11px] text-[var(--foreground-muted)] hover:text-[var(--gold)]"
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-400">
              <AlertCircle size={13} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-[11px] text-emerald-400">
              <CheckCircle2 size={13} className="shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--gold)] py-2 text-xs font-semibold text-[var(--gold-foreground)] transition-opacity disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In & Sync'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </span>
            {!loading && <ArrowRight size={13} />}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className="w-full text-center text-[11px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)] pt-1"
            >
              Back to Sign In
            </button>
          )}
        </form>

        {/* Google OAuth / Website Info */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
          <div className="text-[11px] text-[var(--foreground-secondary)] leading-relaxed">
            {isSupabaseConfigured
              ? 'Use Google Sign-In? Open the full FocusFlow website to authenticate with Google and manage connected devices.'
              : 'Supabase cloud environment variables are not configured in this build — signing in creates an isolated local workspace.'}
          </div>
          <button
            type="button"
            onClick={() => onOpenWebsite(`${PRODUCTION_APP_URL}#app`)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] py-1.5 text-[11px] font-medium text-[var(--foreground)] hover:border-[var(--gold-border)] transition-colors"
          >
            <span>Open FocusFlow Website</span>
            <ExternalLink size={11} />
          </button>
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--foreground-muted)]">
        <span>One Account · Encrypted Auth</span>
        <button
          type="button"
          onClick={() => onOpenWebsite(`${PRODUCTION_APP_URL}privacy-policy`)}
          className="hover:text-[var(--foreground)]"
        >
          Privacy &amp; Terms
        </button>
      </div>
    </div>
  );
}
