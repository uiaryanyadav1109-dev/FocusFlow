import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
import { authService, isSupabaseConfigured } from '../../services/supabase';
import { PRODUCTION_APP_URL } from '../../shared/config';
import { evaluatePasswordStrength } from '../auth/AuthPortalModal';
import { BrandLogo } from '../ui/BrandLogo';
import { cx } from '../ui/primitives';

type AuthMode = 'welcome' | 'login' | 'signup' | 'forgot';

interface ExtensionAuthViewProps {
  initialMode?: AuthMode;
  onAuthenticated: () => void;
  onOpenWebsite: (url?: string) => void;
}

export function ExtensionAuthView({
  initialMode = 'welcome',
  onAuthenticated,
  onOpenWebsite,
}: ExtensionAuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Rate-limiting & brute-force protection
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [lastResetSentAt, setLastResetSentAt] = useState<number>(0);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) {
      setCooldownRemaining(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownRemaining(rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [cooldownUntil]);

  const strength = evaluatePasswordStrength(password);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const canExtensionGoogleOAuth =
    isSupabaseConfigured &&
    typeof chrome !== 'undefined' &&
    typeof chrome.identity?.launchWebAuthFlow === 'function';

  const handleGoogleExtensionSignIn = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await authService.signInWithGoogleExtension();
      if (res.error) setError(res.error);
      else if (res.session) onAuthenticated();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      const now = Date.now();
      if (now - lastResetSentAt < 60_000) {
        const waitSec = Math.ceil((60_000 - (now - lastResetSentAt)) / 1000);
        setError(`Please wait ${waitSec}s before requesting another reset link.`);
        return;
      }
      setLoading(true);
      try {
        const res = await authService.resetPasswordForEmail(trimmedEmail);
        if (res.error) {
          setError(res.error);
        } else {
          setLastResetSentAt(Date.now());
          setInfo('If an account exists for this email, a password reset link has been sent.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'login' && cooldownUntil > Date.now()) {
      setError(`Too many attempts. Please wait ${cooldownRemaining}s and try again.`);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!agreeTerms) {
        setError('Please agree to the Privacy Policy and Terms of Service.');
        return;
      }
    }

    setLoading(true);
    try {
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
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= 5) {
          setCooldownUntil(Date.now() + 30_000);
        }
        setError(res.error);
      } else if (res.session) {
        setFailedAttempts(0);
        setCooldownUntil(0);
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

        {/* WELCOME SCREEN */}
        {mode === 'welcome' && (
          <div className="space-y-4 py-2 animate-fade-in">
            <div className="space-y-2">
              <h1 className="text-lg font-semibold tracking-tight">
                Welcome to FocusFlow
              </h1>
              <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
                Sign in with your FocusFlow account to synchronize your focus timer, existing
                tasks, website shield rules, and distraction notes across Chrome and the web app.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gold)] py-2.5 text-xs font-semibold text-[var(--gold-foreground)] hover:opacity-95 transition-opacity"
              >
                <LogIn size={13} />
                <span>Sign In to Existing Account</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--gold-border)] transition-colors"
              >
                <UserPlus size={13} />
                <span>Create New Account</span>
              </button>

              {canExtensionGoogleOAuth && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGoogleExtensionSignIn()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] py-2.5 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--gold-border)] transition-colors disabled:opacity-50"
                >
                  <span>Continue with Google</span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
              <div className="text-[11px] text-[var(--foreground-secondary)] leading-relaxed">
                {isSupabaseConfigured
                  ? 'Prefer Google Sign-In? Open the FocusFlow website to authenticate with Google.'
                  : 'Local workspace mode active (Supabase environment variables are not configured in this build).'}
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
        )}

        {/* LOGIN / SIGNUP / FORGOT FORMS */}
        {mode !== 'welcome' && (
          <div className="space-y-3 animate-fade-in">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => switchMode('welcome')}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
              {mode !== 'forgot' && (
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                  className="text-[11px] text-[var(--gold)] hover:underline"
                >
                  {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
                </button>
              )}
            </div>

            <div className="space-y-0.5">
              <h1 className="text-base font-semibold tracking-tight">
                {mode === 'login'
                  ? 'Sign in to FocusFlow'
                  : mode === 'signup'
                    ? 'Create your FocusFlow account'
                    : 'Reset your password'}
              </h1>
              <p className="text-[11px] text-[var(--foreground-secondary)]">
                {mode === 'login'
                  ? 'Use your existing FocusFlow credentials to restore your workspace.'
                  : mode === 'signup'
                    ? 'One account works across the FocusFlow website and Chrome extension.'
                    : 'Enter your registered email to receive a secure password reset link.'}
              </p>
            </div>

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
                <div className="space-y-1">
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

                  {mode === 'signup' && password.length > 0 && (
                    <div className="flex items-center justify-between text-[10px] px-0.5">
                      <span className="text-[var(--foreground-muted)]">Password strength</span>
                      <span className={cx('font-medium', strength.colorClass)}>{strength.label}</span>
                    </div>
                  )}
                </div>
              )}

              {mode === 'signup' && (
                <>
                  <div className="relative">
                    <Lock
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]"
                    />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      aria-label="Confirm password"
                      required
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                    >
                      {showConfirmPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>

                  <label className="flex items-start gap-2 text-[11px] text-[var(--foreground-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 accent-[var(--gold)]"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onOpenWebsite(`${PRODUCTION_APP_URL}privacy-policy`)}
                        className="text-[var(--gold)] hover:underline"
                      >
                        Privacy Policy
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => onOpenWebsite(`${PRODUCTION_APP_URL}terms-of-service`)}
                        className="text-[var(--gold)] hover:underline"
                      >
                        Terms of Service
                      </button>
                      .
                    </span>
                  </label>
                </>
              )}

              {mode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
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
                disabled={loading || (mode === 'login' && cooldownRemaining > 0)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--gold)] py-2 text-xs font-semibold text-[var(--gold-foreground)] transition-opacity disabled:opacity-50"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : mode === 'login' && cooldownRemaining > 0
                      ? `Wait ${cooldownRemaining}s`
                      : mode === 'login'
                        ? 'Sign In & Sync'
                        : mode === 'signup'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                </span>
                {!loading && <ArrowRight size={13} />}
              </button>
            </form>
          </div>
        )}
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
