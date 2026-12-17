/**
 * FocusFlow Zero-Dependency Supabase Auth & REST Client.
 * Implements Supabase Auth API and PostgREST endpoints natively via fetch,
 * guaranteeing zero external package installation requirements and complete
 * compatibility in sandbox/offline environments.
 */

import { PRODUCTION_APP_URL } from '../shared/config';

export interface SupabaseUser {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    display_name?: string;
    avatar_url?: string;
    bio?: string;
    timezone?: string;
    onboarding_completed?: boolean;
    productivity_goals?: string[];
    last_login_at?: string;
  };
  created_at?: string;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  user: SupabaseUser;
}

export interface AuthResponse {
  user: SupabaseUser | null;
  session: SupabaseSession | null;
  error?: string;
  requiresEmailConfirmation?: boolean;
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env || {};
const supabaseUrl = (metaEnv.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const supabaseAnonKey =
  metaEnv.VITE_SUPABASE_ANON_KEY ||
  metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseUrl.includes('your-project.supabase.co') &&
    !supabaseAnonKey.includes('your-supabase-anon-key-here'),
);

export function getSupabasePublicConfig(): { url: string; anonKey: string } {
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

const SESSION_STORAGE_KEY = 'focusflow_supabase_session';
const SESSION_PERSIST_PREF_KEY = 'focusflow_session_persistent';
const OAUTH_RETURN_ROUTE_KEY = 'focusflow_oauth_return_route';
const ACTIVE_ACCOUNT_KEY = 'focusflow_active_account_id';
const USER_SNAPSHOT_PREFIX = 'focusflow_user_snapshot_';
const USER_SCOPED_STORAGE_KEYS = [
  'focusflow_local_profile',
  'focusflow_onboarding_completed',
  'focusflow_last_sync_at',
  'focusflow_sync_pending',
  'focusflow_auto_snapshot_v1',
  'focusflow_dashboard_widgets',
  'focusflow_startup_route',
  'focusflow_audio_favorites',
  'focusflow_audio_custom_mixes',
  'focusflow_audio_history',
  'focusflow_audio_timer_prefs',
];

function localUserIdForEmail(email: string): string {
  return `local_${email.trim().toLowerCase()}`;
}

async function clearActiveLocalWorkspace(): Promise<void> {
  try {
    const { repo } = await import('./repository');
    await repo.clearAllData();
  } catch {
    /* ignore in non-DOM test contexts */
  }
  if (typeof localStorage !== 'undefined') {
    for (const key of USER_SCOPED_STORAGE_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* noop */
      }
    }
  }
}

async function snapshotOfflineWorkspace(userId: string): Promise<void> {
  if (typeof localStorage === 'undefined') return;
  try {
    const { repo } = await import('./repository');
    const backup = await repo.createBackup();
    const scopedKeys: Record<string, string> = {};
    for (const k of USER_SCOPED_STORAGE_KEYS) {
      const val = localStorage.getItem(k);
      if (val !== null) scopedKeys[k] = val;
    }
    localStorage.setItem(
      `${USER_SNAPSHOT_PREFIX}${userId}`,
      JSON.stringify({ backup, scopedKeys }),
    );
  } catch {
    /* ignore quota or test-env errors */
  }
}

async function restoreOfflineWorkspace(userId: string): Promise<void> {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(`${USER_SNAPSHOT_PREFIX}${userId}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      backup?: unknown;
      scopedKeys?: Record<string, string>;
    };
    if (parsed.backup) {
      const { repo } = await import('./repository');
      await repo.restoreBackup(parsed.backup);
    }
    if (parsed.scopedKeys) {
      for (const [k, v] of Object.entries(parsed.scopedKeys)) {
        if (USER_SCOPED_STORAGE_KEYS.includes(k)) {
          localStorage.setItem(k, v);
        }
      }
    }
  } catch {
    /* ignore corrupted offline snapshot */
  }
}

async function prepareWorkspaceForUser(nextUserId: string): Promise<void> {
  if (typeof localStorage === 'undefined') return;
  const prevUserId = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  if (prevUserId && prevUserId !== nextUserId) {
    if (!isSupabaseConfigured) {
      await snapshotOfflineWorkspace(prevUserId);
    }
    await clearActiveLocalWorkspace();
    if (!isSupabaseConfigured) {
      await restoreOfflineWorkspace(nextUserId);
    }
  } else if (!prevUserId && !isSupabaseConfigured) {
    // Switching from guest/logged-out state into an existing offline user
    await restoreOfflineWorkspace(nextUserId);
  }
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, nextUserId);
  } catch {
    /* noop */
  }
}

class SupabaseAuthService {
  private currentSession: SupabaseSession | null = null;
  private authListeners: ((session: SupabaseSession | null) => void)[] = [];
  private oauthPromise: Promise<{ handled: boolean; session: SupabaseSession | null; error?: string; returnRoute?: string }> | null = null;
  private lastOAuthError: string | null = null;

  constructor() {
    this.restoreSession();
  }

  hasPendingOAuthCallback(): boolean {
    if (typeof window === 'undefined') return false;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    return (
      hash.includes('access_token=') ||
      hash.includes('error=') ||
      search.includes('error=')
    );
  }

  consumeLastOAuthError(): string | null {
    const err = this.lastOAuthError;
    this.lastOAuthError = null;
    return err;
  }

  private async ensureUserProfile(session: SupabaseSession): Promise<void> {
    if (!isSupabaseConfigured || !session.access_token || !session.user?.id) return;
    try {
      const checkRes = await fetch(
        `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );
      if (!checkRes.ok) return;
      const rows = (await checkRes.json()) as { id: string }[];
      if (Array.isArray(rows) && rows.length > 0) {
        // Existing profile found — preserve it without overwriting
        return;
      }

      const meta = session.user.user_metadata as Record<string, string | undefined> | undefined;
      const displayName =
        meta?.display_name ||
        meta?.full_name ||
        meta?.name ||
        session.user.email?.split('@')[0] ||
        'Focus User';
      const avatarUrl = meta?.avatar_url || meta?.picture || null;

      await fetch(`${supabaseUrl}/rest/v1/profiles`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates',
        },
        body: JSON.stringify({
          id: session.user.id,
          email: session.user.email,
          display_name: displayName,
          avatar_url: avatarUrl,
        }),
      });
    } catch {
      /* non-fatal: local workspace continues cleanly */
    }
  }

  async resolvePendingOAuth(): Promise<{
    handled: boolean;
    session: SupabaseSession | null;
    error?: string;
    returnRoute?: string;
    isPasswordRecovery?: boolean;
  }> {
    if (this.oauthPromise) return this.oauthPromise;
    this.oauthPromise = this.processOAuthCallbackInternal().finally(() => {
      this.oauthPromise = null;
    });
    return this.oauthPromise;
  }

  private async processOAuthCallbackInternal(): Promise<{
    handled: boolean;
    session: SupabaseSession | null;
    error?: string;
    returnRoute?: string;
    isPasswordRecovery?: boolean;
  }> {
    if (typeof window === 'undefined') return { handled: false, session: null };

    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(search.replace(/^\?/, ''));

    const oauthError =
      hashParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error_description') ||
      searchParams.get('error');

    let returnRoute = 'overview';
    try {
      returnRoute = sessionStorage.getItem(OAUTH_RETURN_ROUTE_KEY) || 'overview';
      sessionStorage.removeItem(OAUTH_RETURN_ROUTE_KEY);
    } catch {
      /* noop */
    }

    if (oauthError) {
      const friendly =
        oauthError === 'access_denied'
          ? 'Google sign-in was cancelled.'
          : decodeURIComponent(oauthError.replace(/\+/g, ' '));
      this.lastOAuthError = friendly;
      window.history.replaceState(null, '', window.location.pathname);
      return { handled: true, session: null, error: friendly };
    }

    const accessToken = hashParams.get('access_token');
    if (!accessToken) {
      return { handled: false, session: null };
    }
    const callbackType = hashParams.get('type') || searchParams.get('type') || '';
    const isPasswordRecovery = callbackType === 'recovery';

    if (!isSupabaseConfigured) {
      window.history.replaceState(null, '', window.location.pathname);
      return { handled: true, session: null, error: 'Supabase is not configured.' };
    }

    const refreshToken = hashParams.get('refresh_token') || '';
    const expiresIn = Number(hashParams.get('expires_in') || 3600);

    // Strip OAuth tokens from URL immediately so tokens are never exposed in history/logs
    window.history.replaceState(null, '', `${window.location.pathname}#app/${returnRoute}`);

    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!res.ok) {
        const msg = 'Unable to verify Google authentication session. Please try again.';
        this.lastOAuthError = msg;
        return { handled: true, session: null, error: msg };
      }
      const user = (await res.json()) as SupabaseUser;
      const session: SupabaseSession = {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: expiresIn,
        expires_at: Math.floor(Date.now() / 1000) + expiresIn,
        user,
      };
      await prepareWorkspaceForUser(user.id);
      this.saveSession(session);
      await this.ensureUserProfile(session);
      return { handled: true, session, returnRoute, isPasswordRecovery };
    } catch {
      const msg = 'Network error while completing Google sign-in.';
      this.lastOAuthError = msg;
      return { handled: true, session: null, error: msg };
    }
  }

  private restoreSession() {
    try {
      const raw =
        (typeof localStorage !== 'undefined' ? localStorage.getItem(SESSION_STORAGE_KEY) : null) ||
        (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_STORAGE_KEY) : null);
      if (raw) {
        const parsed = JSON.parse(raw) as SupabaseSession;
        if (parsed && parsed.access_token && parsed.user) {
          this.currentSession = parsed;
        } else {
          localStorage?.removeItem(SESSION_STORAGE_KEY);
          sessionStorage?.removeItem(SESSION_STORAGE_KEY);
          this.currentSession = null;
        }
      }
    } catch {
      this.currentSession = null;
    }
  }

  setSessionPersistence(persistent: boolean): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SESSION_PERSIST_PREF_KEY, persistent ? '1' : '0');
      }
      if (this.currentSession) {
        this.saveSession(this.currentSession);
      }
    } catch {
      /* noop */
    }
  }

  private isSessionPersistent(): boolean {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(SESSION_PERSIST_PREF_KEY) !== '0';
      }
    } catch {
      /* noop */
    }
    return true;
  }

  private saveSession(session: SupabaseSession | null) {
    const normalized =
      session && session.access_token
        ? {
            ...session,
            expires_at:
              session.expires_at ?? Math.floor(Date.now() / 1000) + (session.expires_in || 3600),
          }
        : null;
    this.currentSession = normalized;
    const persistent = this.isSessionPersistent();
    try {
      if (normalized) {
        if (persistent && typeof localStorage !== 'undefined') {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
          sessionStorage?.removeItem(SESSION_STORAGE_KEY);
        } else if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
          localStorage?.removeItem(SESSION_STORAGE_KEY);
        }
      } else {
        localStorage?.removeItem(SESSION_STORAGE_KEY);
        sessionStorage?.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      /* noop */
    }
    this.notify();
  }

  async refreshSession(): Promise<SupabaseSession | null> {
    if (!this.currentSession?.refresh_token || !isSupabaseConfigured) {
      return this.currentSession;
    }
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: this.currentSession.refresh_token }),
      });
      if (!res.ok) {
        this.saveSession(null);
        return null;
      }
      const data = await res.json();
      const nextSession: SupabaseSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || this.currentSession.refresh_token,
        expires_in: data.expires_in || 3600,
        expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
        user: data.user || this.currentSession.user,
      };
      this.saveSession(nextSession);
      return nextSession;
    } catch {
      return this.currentSession;
    }
  }

  getSession(): SupabaseSession | null {
    return this.currentSession;
  }

  getUser(): SupabaseUser | null {
    return this.currentSession?.user ?? null;
  }

  onAuthStateChange(cb: (session: SupabaseSession | null) => void): () => void {
    this.authListeners.push(cb);
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== cb);
    };
  }

  private notify() {
    for (const cb of this.authListeners) {
      try {
        cb(this.currentSession);
      } catch {
        /* noop */
      }
    }
  }

  // 1. Email & Password Registration
  async signUp(
    email: string,
    password: string,
    fullName?: string,
    displayName?: string,
  ): Promise<AuthResponse> {
    const safeFullName = fullName?.trim() || '';
    const safeDisplayName = displayName?.trim() || safeFullName.split(' ')[0] || '';
    if (!isSupabaseConfigured) {
      // Local-first simulated auth resolution
      const userId = localUserIdForEmail(email);
      await prepareWorkspaceForUser(userId);
      const user: SupabaseUser = {
        id: userId,
        email,
        user_metadata: {
          full_name: safeFullName,
          display_name: safeDisplayName,
          onboarding_completed: false,
          last_login_at: new Date().toISOString(),
        },
        created_at: new Date().toISOString(),
      };
      const session: SupabaseSession = {
        access_token: `token_${Date.now()}`,
        refresh_token: `refresh_${Date.now()}`,
        expires_in: 3600,
        user,
      };
      this.saveSession(session);
      return { user, session };
    }

    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          data: {
            full_name: safeFullName,
            display_name: safeDisplayName,
            onboarding_completed: false,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          user: null,
          session: null,
          error: data.msg || data.error_description || data.message || 'Signup failed',
        };
      }
      const rawSession = data.session || (data.access_token ? data : null);
      if (!rawSession || !rawSession.access_token) {
        return {
          user: data.user ?? null,
          session: null,
          requiresEmailConfirmation: true,
        };
      }
      const session: SupabaseSession = {
        access_token: rawSession.access_token,
        refresh_token: rawSession.refresh_token || '',
        expires_in: rawSession.expires_in || 3600,
        expires_at: Math.floor(Date.now() / 1000) + (rawSession.expires_in || 3600),
        user: rawSession.user || data.user,
      };
      await prepareWorkspaceForUser(session.user.id);
      this.saveSession(session);
      return { user: session.user, session };
    } catch (e) {
      return { user: null, session: null, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 2. Email & Password Sign In
  async signInWithPassword(email: string, password: string): Promise<AuthResponse> {
    if (!isSupabaseConfigured) {
      const userId = localUserIdForEmail(email);
      await prepareWorkspaceForUser(userId);
      const user: SupabaseUser = {
        id: userId,
        email,
        user_metadata: {
          onboarding_completed: true,
          last_login_at: new Date().toISOString(),
        },
      };
      const session: SupabaseSession = {
        access_token: `token_${Date.now()}`,
        refresh_token: `refresh_${Date.now()}`,
        expires_in: 3600,
        user,
      };
      this.saveSession(session);
      return { user, session };
    }

    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { user: null, session: null, error: data.error_description || data.msg || 'Invalid login credentials' };
      }
      const session: SupabaseSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
        user: data.user,
      };
      await prepareWorkspaceForUser(session.user.id);
      this.saveSession(session);
      return { user: data.user, session };
    } catch (e) {
      return { user: null, session: null, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 3. Password Reset & Resend Verification
  async resetPasswordForEmail(email: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      return { success: true };
    }
    try {
      const origin =
        typeof window !== 'undefined' &&
        (window.location.protocol === 'https:' || window.location.protocol === 'http:')
          ? `${window.location.origin}${window.location.pathname}`
          : PRODUCTION_APP_URL;
      const redirectTo = origin;
      const res = await fetch(`${supabaseUrl}/auth/v1/recover`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(redirectTo ? { email, redirect_to: redirectTo } : { email }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) {
          return { success: false, error: 'Too many reset requests. Please wait a minute and try again.' };
        }
        return { success: false, error: data.msg || 'Failed to send reset email' };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  async resendConfirmationEmail(email: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) return { success: true };
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/resend`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'signup', email }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { success: false, error: data.msg || 'Could not resend verification email.' };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  async updateUserEmail(newEmail: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.currentSession) return { ok: false, error: 'Not signed in.' };
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Email updates require a configured Supabase backend.' };
    }
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${this.currentSession.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: newEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.msg || 'Failed to update email address.' };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 4. Sign Out
  async signOut(scope: 'local' | 'global' = 'local'): Promise<void> {
    const prevUserId = this.currentSession?.user?.id;
    if (isSupabaseConfigured && this.currentSession?.access_token) {
      try {
        await fetch(`${supabaseUrl}/auth/v1/logout?scope=${scope}`, {
          method: 'POST',
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${this.currentSession.access_token}`,
          },
        });
      } catch {
        /* noop */
      }
    }
    if (prevUserId) {
      let hasPendingLocal = false;
      try {
        hasPendingLocal =
          typeof localStorage !== 'undefined' &&
          localStorage.getItem('focusflow_sync_pending') === '1';
      } catch {
        hasPendingLocal = false;
      }
      if (!isSupabaseConfigured || hasPendingLocal) {
        await snapshotOfflineWorkspace(prevUserId);
      }
      await clearActiveLocalWorkspace();
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
        } catch {
          /* noop */
        }
      }
    }
    this.saveSession(null);
  }

  // 4b. Update Profile Metadata
  async updateUserProfile(metadata: {
    full_name?: string;
    display_name?: string;
    avatar_url?: string;
    bio?: string;
    timezone?: string;
    onboarding_completed?: boolean;
    productivity_goals?: string[];
    last_login_at?: string;
  }): Promise<{ ok: boolean; error?: string }> {
    if (!this.currentSession) return { ok: false, error: 'Not signed in.' };
    if (!isSupabaseConfigured) {
      const updatedUser: SupabaseUser = {
        ...this.currentSession.user,
        user_metadata: {
          ...this.currentSession.user.user_metadata,
          ...metadata,
        },
      };
      this.saveSession({ ...this.currentSession, user: updatedUser });
      return { ok: true };
    }
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${this.currentSession.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: metadata }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.msg || 'Failed to update profile.' };
      this.saveSession({ ...this.currentSession, user: data.user || this.currentSession.user });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 4c. Change Password
  async updateUserPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.currentSession) return { ok: false, error: 'Not signed in.' };
    if (newPassword.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Password changes require a configured Supabase backend.',
      };
    }
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${this.currentSession.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.msg || 'Failed to update password.' };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 5. Google Sign-In (Chrome Extension Identity OR Web Supabase OAuth)
  async signInWithGoogle(returnRoute = 'overview'): Promise<AuthResponse> {
    if (typeof chrome !== 'undefined' && typeof chrome.identity?.launchWebAuthFlow === 'function') {
      return this.signInWithGoogleExtension();
    }
    if (!isSupabaseConfigured || typeof window === 'undefined') {
      return {
        user: null,
        session: null,
        error:
          'Google sign-in requires Supabase OAuth configuration (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
      };
    }
    try {
      sessionStorage.setItem(OAUTH_RETURN_ROUTE_KEY, returnRoute);
    } catch {
      /* noop */
    }
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    window.location.assign(
      `${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}&prompt=select_account`,
    );
    return { user: null, session: null };
  }

  // 5b. Chrome/Edge Extension OAuth Flow via Supabase Auth (launchWebAuthFlow)
  async signInWithGoogleExtension(): Promise<AuthResponse> {
    if (
      typeof chrome === 'undefined' ||
      typeof chrome.identity?.launchWebAuthFlow !== 'function' ||
      typeof chrome.identity?.getRedirectURL !== 'function'
    ) {
      return {
        user: null,
        session: null,
        error: 'Extension Identity API is only available inside Chrome or Edge.',
      };
    }
    if (!isSupabaseConfigured) {
      return {
        user: null,
        session: null,
        error: 'Google sign-in requires Supabase configuration.',
      };
    }

    const redirectUri = chrome.identity.getRedirectURL();
    const authUrl = `${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectUri)}&prompt=select_account`;

    return new Promise((resolve) => {
      chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true }, async (callbackUrl) => {
        if (chrome.runtime.lastError || !callbackUrl) {
          const msg = chrome.runtime.lastError?.message || 'Google sign-in was cancelled.';
          resolve({
            user: null,
            session: null,
            error: /cancel|closed|did not approve/i.test(msg)
              ? 'Google sign-in was cancelled.'
              : msg,
          });
          return;
        }

        try {
          const parsedUrl = new URL(callbackUrl);
          const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));
          const queryParams = parsedUrl.searchParams;
          const oauthErr =
            hashParams.get('error_description') ||
            queryParams.get('error_description') ||
            hashParams.get('error') ||
            queryParams.get('error');
          if (oauthErr) {
            resolve({ user: null, session: null, error: oauthErr });
            return;
          }

          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token') || '';
          const expiresIn = Number(hashParams.get('expires_in') || 3600);
          if (!accessToken) {
            resolve({ user: null, session: null, error: 'Missing access token from Google OAuth callback.' });
            return;
          }

          const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${accessToken}`,
            },
          });
          if (!userRes.ok) {
            resolve({ user: null, session: null, error: 'Failed to verify Google user session.' });
            return;
          }
          const user = (await userRes.json()) as SupabaseUser;
          const session: SupabaseSession = {
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_in: expiresIn,
            expires_at: Math.floor(Date.now() / 1000) + expiresIn,
            user,
          };
          await prepareWorkspaceForUser(user.id);
          this.saveSession(session);
          await this.ensureUserProfile(session);
          resolve({ user, session });
        } catch (e) {
          resolve({
            user: null,
            session: null,
            error: e instanceof Error ? e.message : 'Failed to complete Google sign-in.',
          });
        }
      });
    });
  }

  onAuthChange(listener: (session: SupabaseSession | null) => void): () => void {
    this.authListeners.push(listener);
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== listener);
    };
  }
}

export const authService = new SupabaseAuthService();
