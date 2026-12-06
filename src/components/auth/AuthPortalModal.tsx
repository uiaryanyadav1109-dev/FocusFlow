import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { authService, isSupabaseConfigured } from '../../services/supabase';
import { performCloudSync } from '../../services/cloudSync';
import { BrandLogo } from '../ui/BrandLogo';
import { Button, cx } from '../ui/primitives';

export type AuthPortalMode = 'signup' | 'login' | 'forgot' | 'reset';

interface AuthPortalModalProps {
  open: boolean;
  initialMode?: AuthPortalMode;
  notice?: string | null;
  onClose: () => void;
  onAuthenticated: (isNewUser: boolean) => void;
  onContinueAsGuest?: () => void;
  onOpenLegal?: (tab: 'privacy' | 'terms') => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function evaluatePasswordStrength(pw: string): {
  score: number;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  colorClass: string;
} {
  if (pw.length < 8) {
    return { score: 1, label: 'Too short', colorClass: 'bg-rose-500' };
  }
  let score = 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', colorClass: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', colorClass: 'bg-amber-400' };
  if (score === 3) return { score: 3, label: 'Good', colorClass: 'bg-[var(--gold)]' };
  return { score: 4, label: 'Strong', colorClass: 'bg-emerald-400' };
}

export function AuthPortalModal({
  open,
  initialMode = 'signup',
  notice = null,
  onClose,
  onAuthenticated,
  onOpenLegal,
}: AuthPortalModalProps) {
  const [mode, setMode] = useState<AuthPortalMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [displayNameTouched, setDisplayNameTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [lastResetSentAt, setLastResetSentAt] = useState(0);

  useEffect(() => {
    setMode(initialMode);
    const oauthErr = open ? authService.consumeLastOAuthError() : null;
    setError(oauthErr);
    setInfoMsg(null);
    setGoogleLoading(false);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const googleAvailable =
    isSupabaseConfigured ||
    (typeof chrome !== 'undefined' && typeof chrome.identity?.getAuthToken === 'function');

  const strength = evaluatePasswordStrength(password);

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    if (!displayNameTouched) {
      setDisplayName(value.trim().split(/\s+/)[0] || '');
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please agree to the Privacy Policy and Terms of Service to create an account.');
      return;
    }

    authService.setSessionPersistence(rememberMe);
    setSubmitting(true);
    const res = await authService.signUp(
      email.trim(),
      password,
      fullName.trim(),
      displayName.trim() || fullName.trim().split(/\s+/)[0],
    );
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.requiresEmailConfirmation) {
      setMode('login');
      setPassword('');
      setConfirmPassword('');
      setInfoMsg(
        'Account created! Please check your inbox to verify your email address, then sign in.',
      );
      return;
    }

    setPassword('');
    setConfirmPassword('');
    onAuthenticated(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setUnverifiedEmail(null);

    if (Date.now() < cooldownUntil) {
      const waitSec = Math.ceil((cooldownUntil - Date.now()) / 1000);
      setError(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    authService.setSessionPersistence(rememberMe);
    setSubmitting(true);
    const res = await authService.signInWithPassword(email.trim(), password);
    if (res.error) {
      setSubmitting(false);
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 5) {
        setCooldownUntil(Date.now() + 30_000);
        setFailedAttempts(0);
      }
      if (/confirm|verif/i.test(res.error)) {
        setUnverifiedEmail(email.trim());
      }
      setError(res.error);
      return;
    }

    setFailedAttempts(0);
    await performCloudSync();
    setSubmitting(false);
    setPassword('');
    const onboardingDone = Boolean(res.user?.user_metadata?.onboarding_completed);
    onAuthenticated(!onboardingDone);
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail || submitting) return;
    setSubmitting(true);
    const res = await authService.resendConfirmationEmail(unverifiedEmail);
    setSubmitting(false);
    if (res.success) {
      setInfoMsg(`Verification email sent to ${unverifiedEmail}. Check your inbox.`);
      setError(null);
    } else {
      setError(res.error || 'Could not resend verification email.');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (Date.now() - lastResetSentAt < 60_000) {
      const waitSec = Math.ceil((60_000 - (Date.now() - lastResetSentAt)) / 1000);
      setError(`Please wait ${waitSec}s before requesting another reset email.`);
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    const res = await authService.resetPasswordForEmail(email.trim());
    setSubmitting(false);
    if (!res.success) {
      setError(res.error || 'Could not send reset email.');
    } else {
      setLastResetSentAt(Date.now());
      setInfoMsg('If an account exists for that email, password recovery instructions have been sent.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await authService.updateUserPassword(password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Failed to update password. Your reset link may have expired.');
      return;
    }
    setPassword('');
    setConfirmPassword('');
    onAuthenticated(false);
  };

  const handleGoogleAuth = async () => {
    if (submitting || googleLoading) return;
    setError(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    let returnRoute = 'overview';
    try {
      returnRoute = localStorage.getItem('focusflow_startup_route') || 'overview';
    } catch {
      /* noop */
    }
    const res = await authService.signInWithGoogle(returnRoute);
    if (res.error) {
      setGoogleLoading(false);
      setError(res.error);
      return;
    }
    if (res.session) {
      await performCloudSync().catch(() => {});
      setGoogleLoading(false);
      const onboardingDone = Boolean(res.user?.user_metadata?.onboarding_completed);
      onAuthenticated(!onboardingDone);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signup' ? 'Create FocusFlow Account' : 'Sign In to FocusFlow'}
      onClick={onClose}
    >
      <div
        data-page="auth"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-panel)] grid grid-cols-1 lg:grid-cols-12 animate-modal-enter"
      >
        {/* Left: Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <BrandLogo size="sm" interactive={false} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Mode Tabs */}
          {mode !== 'forgot' && mode !== 'reset' && (
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={cx(
                  'rounded-lg px-3.5 py-1.5 font-semibold transition-colors',
                  mode === 'signup'
                    ? 'bg-[var(--gold)] text-[var(--gold-foreground)] shadow-sm'
                    : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={cx(
                  'rounded-lg px-3.5 py-1.5 font-semibold transition-colors',
                  mode === 'login'
                    ? 'bg-[var(--gold)] text-[var(--gold-foreground)] shadow-sm'
                    : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                )}
              >
                Log In
              </button>
            </div>
          )}

          <div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
              {mode === 'signup'
                ? 'Start your personalized workspace'
                : mode === 'login'
                  ? 'Welcome back to FocusFlow'
                  : 'Reset your password'}
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              {mode === 'signup'
                ? 'Create your profile, customize your focus setup, and save your progress automatically.'
                : mode === 'login'
                  ? 'Sign in to restore your saved profile, preferences, tasks, and focus history.'
                  : mode === 'reset'
                    ? 'Choose a new password (minimum 8 characters) to secure your account.'
                    : 'Enter your email address to receive a secure password reset link.'}
            </p>
            {notice && !error && !infoMsg && (
              <div className="mt-3 rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3.5 py-2.5 text-xs text-[var(--gold)]">
                {notice}
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {unverifiedEmail && (
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="font-semibold underline hover:opacity-85 shrink-0"
                >
                  Resend verification email
                </button>
              )}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400"
            >
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--foreground-secondary)]">Full Name *</span>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => handleFullNameChange(e.target.value)}
                      placeholder="Aryan Yadav"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="font-medium text-[var(--foreground-secondary)]">
                    Preferred Display Name
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayNameTouched(true);
                      setDisplayName(e.target.value);
                    }}
                    placeholder="Aryan"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-medium text-[var(--foreground-secondary)]">Email Address *</span>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--foreground-secondary)]">Password *</span>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-9 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="font-medium text-[var(--foreground-secondary)]">
                    Confirm Password *
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </label>
              </div>

              {password.length > 0 && (
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        className={cx(
                          'h-1 rounded-full transition-colors',
                          idx <= strength.score ? strength.colorClass : 'bg-[var(--border)]',
                        )}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    Password strength: <strong className="text-[var(--foreground)]">{strength.label}</strong>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                variant="gradient"
                loading={submitting}
                loadingText="Creating account..."
                className="w-full py-2.5 text-sm font-semibold"
              >
                Create Account &amp; Personalize <ArrowRight size={15} />
              </Button>

              {onOpenLegal && (
                <p className="text-[11px] text-center text-[var(--muted-foreground)]">
                  By creating an account, you agree to our{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="text-[var(--primary)] hover:underline"
                  >
                    Terms of Service
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="text-[var(--primary)] hover:underline"
                  >
                    Privacy Policy
                  </button>
                  .
                </p>
              )}
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-[var(--foreground-secondary)]">Email Address</span>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--foreground-secondary)]">Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="text-[11px] text-[var(--primary)] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-9 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              <label className="flex items-center gap-2 text-[11px] text-[var(--foreground-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[var(--border)] accent-[var(--gold)]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              <Button
                type="submit"
                variant="gradient"
                loading={submitting}
                loadingText="Signing in..."
                className="w-full py-2.5 text-sm font-semibold"
              >
                Log In &amp; Restore Workspace <ArrowRight size={15} />
              </Button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-[var(--foreground-secondary)]">Email Address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="subtle"
                  onClick={() => setMode('login')}
                  className="flex-1 text-xs"
                >
                  Back to Log In
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  className="flex-1 text-xs"
                >
                  Send Reset Link
                </Button>
              </div>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-[var(--foreground-secondary)]">New Password</span>
                <div className="relative">
                  <Lock
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-9 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-[var(--foreground-secondary)]">Confirm New Password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </label>
              <Button
                type="submit"
                variant="gradient"
                loading={submitting}
                loadingText="Updating password..."
                className="w-full py-2.5 text-sm font-semibold"
              >
                Update Password &amp; Continue <ArrowRight size={15} />
              </Button>
            </form>
          )}

          {mode !== 'forgot' && mode !== 'reset' && (
            <div className="pt-1 space-y-3">
              <div className="relative flex items-center justify-center text-[11px] text-[var(--muted)]">
                <span className="bg-[var(--surface-elevated)] px-2 z-10">or</span>
                <span className="absolute inset-x-0 h-px bg-[var(--border)]" />
              </div>
              <Button
                type="button"
                variant="subtle"
                loading={googleLoading}
                loadingText="Connecting to Google..."
                disabled={submitting || googleLoading}
                onClick={() => void handleGoogleAuth()}
                className="w-full text-xs py-2.5 font-medium"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </Button>
              {!googleAvailable && (
                <p className="text-[10px] text-center text-[var(--muted)]">
                  Requires Supabase Google OAuth configuration in production or local `.env.local`.
                </p>
              )}
            </div>
          )}

          {/* Protected Workspace Notice & Legal Agreement */}
          <div className="border-t border-[var(--border)] pt-3 space-y-2 text-[11px] text-[var(--muted-foreground)]">
            {mode === 'signup' && (
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-[var(--border)] accent-[var(--gold)]"
                />
                <span>
                  I agree to FocusFlow&apos;s{' '}
                  <a
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    Privacy Policy
                  </a>{' '}
                  and{' '}
                  <a
                    href="/terms-of-service"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    Terms of Service
                  </a>
                  .
                </span>
              </label>
            )}
            <p className="text-center sm:text-left">
              Your private dashboard requires an account so your tasks, sessions, and preferences stay protected and synchronized.{' '}
              {mode !== 'signup' && (
                <>
                  <a
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    Privacy Policy
                  </a>{' '}
                  &middot;{' '}
                  <a
                    href="/terms-of-service"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    Terms of Service
                  </a>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right: Welcome & Preview Panel (Desktop) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[image:var(--grad-hero)] border-l border-[var(--border)] p-8 text-left">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--primary)]">
              <Sparkles size={13} /> Personalized Productivity
            </span>
            <h3 className="font-serif text-2xl text-[var(--foreground)] leading-snug">
              Build a calmer, deeper focus routine tailored to how you work.
            </h3>
            <ul className="space-y-3 pt-2 text-xs text-[var(--foreground-secondary)]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={15} className="text-[var(--primary)] shrink-0 mt-0.5" />
                <span>Personalized dashboard layout, timer presets, and smart daily greetings.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={15} className="text-[var(--primary)] shrink-0 mt-0.5" />
                <span>Automatic local saving with offline resilience and account-isolated sync.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={15} className="text-[var(--primary)] shrink-0 mt-0.5" />
                <span>Zero external tracking or telemetry. Your focus data belongs to you.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[11px] text-[var(--foreground-secondary)] flex items-start gap-2.5">
            <Shield size={15} className="text-[var(--primary)] shrink-0 mt-0.5" />
            <span>
              Passwords are handled securely by the authentication provider and never stored in plaintext in local profile records.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
