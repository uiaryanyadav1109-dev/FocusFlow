import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import type { AuthPortalMode } from '../components/auth/AuthPortalModal';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { ErrorStateView, type ErrorVariant } from '../components/ui/ErrorStateView';
import { FocusCursor } from '../components/ui/FocusCursor';
import { SplashLoader } from '../components/ui/SplashLoader';

const Dashboard = lazy(() =>
  import('../dashboard/Dashboard').then((m) => ({ default: m.Dashboard })),
);
const OnboardingModal = lazy(() =>
  import('../components/layout/OnboardingModal').then((m) => ({ default: m.OnboardingModal })),
);
const AuthPortalModal = lazy(() =>
  import('../components/auth/AuthPortalModal').then((m) => ({ default: m.AuthPortalModal })),
);
const PublicPagesModal = lazy(() =>
  import('../components/layout/PublicPagesModal').then((m) => ({ default: m.PublicPagesModal })),
);
import { authService, isSupabaseConfigured } from '../services/supabase';
import { performCloudSync } from '../services/cloudSync';
import { applyTheme, getInitialTheme } from '../utils/theme';

const KNOWN_PATHS = new Set([
  '/',
  '/index.html',
  '/app',
  '/privacy-policy',
  '/privacy-policy.html',
  '/privacy',
  '/privacy.html',
  '/terms-of-service',
  '/terms-of-service.html',
  '/terms',
  '/terms.html',
  '/dashboard.html',
  '/popup.html',
]);

function isKnownPath(): boolean {
  if (typeof window === 'undefined') return true;
  const normalized = window.location.pathname.replace(/\/+$/, '') || '/';
  return KNOWN_PATHS.has(normalized);
}

const VALID_APP_ROUTES = new Set([
  'overview',
  'session',
  'tasks',
  'inbox',
  'history',
  'analytics',
  'achievements',
  'habits',
  'planning',
  'calendar',
  'journal',
  'projects',
  'coach',
  'rules',
  'audio',
  'rituals',
  'profiles',
  'timeline',
  'distractions',
  'weekly',
  'settings',
  'help',
]);

function extractSafeAppRoute(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#app\/([a-z-]+)$/i);
  if (match?.[1] && VALID_APP_ROUTES.has(match[1])) {
    return match[1];
  }
  if (window.location.hash === '#app' || window.location.pathname.startsWith('/app')) {
    return getPreferredStartupRoute();
  }
  return null;
}

function isAppUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#app' ||
    window.location.hash.startsWith('#app/') ||
    window.location.pathname.startsWith('/app')
  );
}

function getPreferredStartupRoute(): string {
  try {
    return localStorage.getItem('focusflow_startup_route') || 'overview';
  } catch {
    return 'overview';
  }
}

function sessionNeedsRefresh(): boolean {
  const session = authService.getSession();
  if (!session || !isSupabaseConfigured) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return (session.expires_at ?? 0) <= nowSec + 60;
}

export function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [authMode, setAuthMode] = useState<AuthPortalMode | null>(() =>
    !authService.getSession() && isAppUrl() ? 'login' : null,
  );
  const [authRedirectNotice, setAuthRedirectNotice] = useState<string | null>(() =>
    !authService.getSession() && isAppUrl()
      ? 'Sign in to access your FocusFlow dashboard.'
      : null,
  );
  const [pendingAppRoute, setPendingAppRoute] = useState<string | null>(() =>
    !authService.getSession() ? extractSafeAppRoute() : null,
  );
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms' | null>(null);
  const [authUser, setAuthUser] = useState(() => authService.getUser());

  const [initializing, setInitializing] = useState<boolean>(
    () => authService.hasPendingOAuthCallback() || sessionNeedsRefresh(),
  );
  const [splashExiting, setSplashExiting] = useState(false);
  const [initError, setInitError] = useState<{ variant: ErrorVariant; message: string } | null>(
    null,
  );
  const [isNotFoundPath, setIsNotFoundPath] = useState<boolean>(() => !isKnownPath());
  const didValidateRef = useRef(false);

  const [view, setView] = useState<'landing' | 'app'>(() => {
    if (authService.getSession()) return 'app';
    return 'landing';
  });

  useEffect(() => {
    applyTheme(getInitialTheme());
  }, []);

  const finishSplash = useCallback(() => {
    setSplashExiting(true);
    window.setTimeout(() => {
      setInitializing(false);
      setSplashExiting(false);
    }, 260);
  }, []);

  const validateSession = useCallback(async () => {
    setInitError(null);
    try {
      if (authService.hasPendingOAuthCallback()) {
        const oauthRes = await authService.resolvePendingOAuth();
        if (oauthRes.session) {
          if (oauthRes.isPasswordRecovery) {
            setAuthUser(oauthRes.session.user);
            setView('landing');
            setAuthMode('reset');
            setAuthRedirectNotice('Set a new password for your FocusFlow account.');
            finishSplash();
            return;
          }
          await performCloudSync().catch(() => {});
          setAuthUser(oauthRes.session.user);
          setView('app');
          const target =
            oauthRes.returnRoute && VALID_APP_ROUTES.has(oauthRes.returnRoute)
              ? oauthRes.returnRoute
              : getPreferredStartupRoute();
          window.location.hash = `#app/${target}`;
          finishSplash();
          return;
        }
        setView('landing');
        if (oauthRes.error) {
          setAuthMode('login');
          setAuthRedirectNotice(oauthRes.error);
        }
        finishSplash();
        return;
      }

      const refreshed = await authService.refreshSession();
      if (refreshed) {
        setAuthUser(refreshed.user);
        setView('app');
        if (!isAppUrl()) {
          window.location.hash = `#app/${getPreferredStartupRoute()}`;
        }
      } else {
        setAuthUser(null);
        setView('landing');
        if (isAppUrl()) {
          setPendingAppRoute(extractSafeAppRoute());
          setAuthRedirectNotice('Your session has expired. Please sign in again.');
          setAuthMode('login');
          window.history.replaceState(null, '', '/');
        }
      }
      finishSplash();
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : 'Could not validate your session. Check your connection or continue locally.';
      const isOffline =
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        /network|fetch|timeout|offline/i.test(rawMsg);
      const isAuthErr = /session|token|auth|expired|unauthorized|401|403/i.test(rawMsg);
      const variant: ErrorVariant = isOffline ? 'network' : isAuthErr ? 'auth' : 'maintenance';
      setInitError({ variant, message: rawMsg });
    }
  }, [finishSplash]);

  // Keep authUser synchronized and immediately lock private dashboard on sign-out/expiry
  useEffect(() => {
    return authService.onAuthStateChange((s) => {
      const nextUser = s?.user ?? null;
      setAuthUser(nextUser);
      if (!nextUser) {
        setView('landing');
        setShowOnboarding(false);
        if (isAppUrl()) {
          window.history.replaceState(null, '', '/');
        }
      }
    });
  }, []);

  // Run async session validation only when an authenticated token actually needs refresh
  useEffect(() => {
    if (!initializing || didValidateRef.current) return;
    didValidateRef.current = true;
    void validateSession();
  }, [initializing, validateSession]);

  // Ensure authenticated returning users arriving at '/' land on their preferred route
  useEffect(() => {
    if (!initializing && view === 'app' && authUser && !isAppUrl()) {
      window.location.hash = `#app/${getPreferredStartupRoute()}`;
    }
  }, [initializing, view, authUser]);

  useEffect(() => {
    if (view === 'app') {
      const completed = localStorage.getItem('focusflow_onboarding_completed');
      const user = authService.getUser();
      if (!completed && !user?.user_metadata?.onboarding_completed) {
        setShowOnboarding(true);
      } else {
        setShowOnboarding(false);
      }
    }
  }, [view]);

  const handleOpenAuth = (mode: 'signup' | 'login') => {
    if (authService.getUser()) {
      handleEnterApp();
      return;
    }
    setAuthMode(mode);
  };

  const handleEnterApp = (targetRoute?: string) => {
    if (!authService.getSession()) {
      const requested =
        targetRoute && VALID_APP_ROUTES.has(targetRoute)
          ? targetRoute
          : extractSafeAppRoute() || getPreferredStartupRoute();
      setPendingAppRoute(requested);
      setAuthRedirectNotice('Sign in or create an account to access your FocusFlow dashboard.');
      setAuthMode('login');
      return;
    }
    setView('app');
    const resolvedRoute =
      targetRoute && VALID_APP_ROUTES.has(targetRoute)
        ? targetRoute
        : pendingAppRoute || getPreferredStartupRoute();
    setPendingAppRoute(null);
    setAuthRedirectNotice(null);
    window.location.hash = `#app/${resolvedRoute}`;
    try {
      localStorage.setItem('focusflow_last_view', 'app');
    } catch {
      /* noop */
    }
  };

  const handleReturnToLanding = () => {
    setIsNotFoundPath(false);
    setView('landing');
    if (typeof window !== 'undefined') {
      if (!isKnownPath()) {
        window.history.pushState(null, '', '/');
      } else {
        window.location.hash = '';
      }
    }
    try {
      localStorage.setItem('focusflow_last_view', 'landing');
    } catch {
      /* noop */
    }
  };

  // Listen to hash/popstate changes (e.g. browser back/forward) and enforce auth on #app/*
  useEffect(() => {
    const syncViewFromUrl = () => {
      setIsNotFoundPath(!isKnownPath());
      if (isAppUrl()) {
        if (authService.getSession()) {
          setView('app');
        } else {
          setView('landing');
          setPendingAppRoute(extractSafeAppRoute());
          setAuthRedirectNotice('Sign in to access your FocusFlow dashboard.');
          setAuthMode('login');
          window.history.replaceState(null, '', '/');
        }
      } else {
        setView('landing');
      }
    };
    window.addEventListener('hashchange', syncViewFromUrl);
    window.addEventListener('popstate', syncViewFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncViewFromUrl);
      window.removeEventListener('popstate', syncViewFromUrl);
    };
  }, []);

  if (isNotFoundPath) {
    const isAuthenticated = Boolean(authService.getUser());
    return (
      <>
        <FocusCursor />
        <ErrorStateView
          variant="404"
          isAuthenticated={isAuthenticated}
          onGoHome={handleReturnToLanding}
          onGoDashboard={() => {
            setIsNotFoundPath(false);
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', `/#app/${getPreferredStartupRoute()}`);
            }
            setView('app');
          }}
        />
      </>
    );
  }

  if (initializing && initError) {
    return (
      <>
        <FocusCursor />
        <ErrorStateView
          variant={initError.variant}
          description={initError.message}
          isAuthenticated={Boolean(authService.getUser())}
          onRetry={() => void validateSession()}
          onSignIn={() => {
            setInitError(null);
            setInitializing(false);
            setView('landing');
            setAuthMode('login');
          }}
          onContinueOffline={() => {
            setInitError(null);
            setView('app');
            finishSplash();
          }}
          onGoHome={() => {
            setInitError(null);
            setInitializing(false);
            handleReturnToLanding();
          }}
        />
      </>
    );
  }

  if (initializing && !splashExiting) {
    return <SplashLoader label="Preparing your workspace..." />;
  }

  return (
    <>
      {view === 'landing' || !authUser ? (
        <ErrorBoundary onReturnHome={handleReturnToLanding}>
          <FocusCursor />
          <LandingPage onEnterApp={handleEnterApp} onOpenAuth={handleOpenAuth} />
          <Suspense fallback={null}>
            {authMode !== null && (
              <AuthPortalModal
                open
                initialMode={authMode}
                notice={authRedirectNotice}
                onClose={() => {
                  setAuthMode(null);
                  setAuthRedirectNotice(null);
                }}
                onAuthenticated={(needsOnboarding) => {
                  setAuthMode(null);
                  setAuthRedirectNotice(null);
                  setAuthUser(authService.getUser());
                  if (!needsOnboarding) {
                    try {
                      localStorage.setItem('focusflow_onboarding_completed', '1');
                    } catch {
                      /* noop */
                    }
                  }
                  setShowOnboarding(needsOnboarding);
                  handleEnterApp(pendingAppRoute ?? undefined);
                }}
                onOpenLegal={(tab) => setLegalTab(tab)}
              />
            )}
            {legalTab && <PublicPagesModal initialTab={legalTab} onClose={() => setLegalTab(null)} />}
          </Suspense>
        </ErrorBoundary>
      ) : (
        <ErrorBoundary onReturnHome={handleReturnToLanding}>
          <FocusCursor />
          <Suspense fallback={<SplashLoader label="Loading your workspace..." />}>
            <Dashboard onReturnToLanding={handleReturnToLanding} />
            {showOnboarding && (
              <OnboardingModal
                onComplete={() => {
                  setShowOnboarding(false);
                  try {
                    localStorage.setItem('focusflow_onboarding_completed', '1');
                  } catch {
                    /* noop */
                  }
                }}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      )}

      {initializing && splashExiting && (
        <div className="fixed inset-0 z-50">
          <SplashLoader label="Preparing your workspace..." exiting />
        </div>
      )}
    </>
  );
}
