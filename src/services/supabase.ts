/**
 * FocusFlow Zero-Dependency Supabase Auth & REST Client.
 * Implements Supabase Auth API and PostgREST endpoints natively via fetch,
 * guaranteeing zero external package installation requirements and complete
 * compatibility in sandbox/offline environments.
 */

export interface SupabaseUser {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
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
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env || {};
const supabaseUrl = metaEnv.VITE_SUPABASE_URL || '';
const supabaseAnonKey =
  metaEnv.VITE_SUPABASE_ANON_KEY ||
  metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key-here'),
);

const SESSION_STORAGE_KEY = 'focusflow_supabase_session';

class SupabaseAuthService {
  private currentSession: SupabaseSession | null = null;
  private authListeners: ((session: SupabaseSession | null) => void)[] = [];

  constructor() {
    this.restoreSession();
  }

  private restoreSession() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        this.currentSession = JSON.parse(raw);
      }
    } catch {
      this.currentSession = null;
    }
  }

  private saveSession(session: SupabaseSession | null) {
    this.currentSession = session;
    try {
      if (session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      /* noop */
    }
    this.notify();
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
  async signUp(email: string, password: string, displayName?: string): Promise<AuthResponse> {
    if (!isSupabaseConfigured) {
      // Local-first simulated auth resolution
      const user: SupabaseUser = {
        id: `usr_${Date.now()}`,
        email,
        user_metadata: { full_name: displayName || email.split('@')[0] },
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
          data: { full_name: displayName },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { user: null, session: null, error: data.msg || data.error_description || 'Signup failed' };
      }
      const session = data.session || {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
        user: data.user,
      };
      this.saveSession(session);
      return { user: data.user, session };
    } catch (e) {
      return { user: null, session: null, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 2. Email & Password Sign In
  async signInWithPassword(email: string, password: string): Promise<AuthResponse> {
    if (!isSupabaseConfigured) {
      const user: SupabaseUser = {
        id: `usr_${Date.now()}`,
        email,
        user_metadata: { full_name: email.split('@')[0] },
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
      this.saveSession(session);
      return { user: data.user, session };
    } catch (e) {
      return { user: null, session: null, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 3. Password Reset
  async resetPasswordForEmail(email: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      return { success: true };
    }
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/recover`, {
        method: 'POST',
        headers: {
          apikey: supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const data = await res.json();
        return { success: false, error: data.msg || 'Failed to send reset email' };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  // 4. Sign Out
  async signOut(scope: 'local' | 'global' = 'local'): Promise<void> {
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
    this.saveSession(null);
  }

  // 4b. Update Profile Metadata
  async updateUserProfile(metadata: {
    full_name?: string;
    avatar_url?: string;
    timezone?: string;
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

  // 5. Chrome Extension Identity Flow (Google OAuth)
  async signInWithGoogleExtension(): Promise<AuthResponse> {
    if (typeof chrome === 'undefined' || !chrome.identity?.getAuthToken) {
      return { user: null, session: null, error: 'Chrome Identity API is only available in extension mode.' };
    }

    return new Promise((resolve) => {
      chrome.identity.getAuthToken({ interactive: true }, async (token) => {
        if (chrome.runtime.lastError || !token) {
          resolve({ user: null, session: null, error: chrome.runtime.lastError?.message || 'Authorization failed' });
          return;
        }

        try {
          // Fetch Google User Profile info
          const gRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const gProfile = await gRes.json();

          const user: SupabaseUser = {
            id: `google_${gProfile.id || Date.now()}`,
            email: gProfile.email,
            user_metadata: {
              full_name: gProfile.name,
              avatar_url: gProfile.picture,
            },
          };

          const session: SupabaseSession = {
            access_token: token,
            refresh_token: '',
            expires_in: 3600,
            user,
          };

          this.saveSession(session);
          resolve({ user, session });
        } catch (e) {
          resolve({ user: null, session: null, error: e instanceof Error ? e.message : 'Failed to profile Google user' });
        }
      });
    });
  }
}

export const authService = new SupabaseAuthService();
