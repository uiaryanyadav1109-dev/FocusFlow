import { useCallback, useEffect, useRef, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from '../dashboard/Dashboard';
import { OnboardingModal } from '../components/OnboardingModal';
import { AuthPortalModal, type AuthPortalMode } from '../components/AuthPortalModal';
import { PublicPagesModal } from '../components/PublicPagesModal';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { FocusCursor } from '../components/FocusCursor';
import { SplashLoader } from '../components/SplashLoader';
import { authService, isSupabaseConfigured } from '../services/supabase';
import { performCloudSync } from '../services/cloudSync';
import { applyTheme, getInitialTheme } from '../utils/theme';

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
  const [authMode, setAuthMode] = useState<AuthPortalMode | null>(null);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms' | null>(null);

  const [initializing, setInitializing] = useState<boolean>(
    () => authService.hasPendingOAuthCallback() || sessionNeedsRefresh(),
  );
  const [splashExiting, setSplashExiting] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const didValidateRef = useRef(false);

  const [view, setView] = useState<'landing' | 'app'>(() => {
    if (isAppUrl()) return 'app';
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
          await performCloudSync().catch(() => {});
          setView('app');
          const target = oauthRes.returnRoute || getPreferredStartupRoute();
          window.location.hash = `#app/${target}`;
          finishSplash();
          return;
        }
        setView('landing');
        if (oauthRes.error) {
          setAuthMode('login');
        }
        finishSplash();
        return;
      }

      const refreshed = await authService.refreshSession();
      if (refreshed) {
        setView('app');
        if (!isAppUrl()) {
          window.location.hash = `#app/${getPreferredStartupRoute()}`;
        }
      } else if (!isAppUrl()) {
        setView('landing');
      }
      finishSplash();
    } catch (err) {
      setInitError(
        err instanceof Error
          ? err.message
          : 'Could not validate your session. Check your connection or continue locally.',
      );
    }
  }, [finishSplash]);

  // Run async session validation only when an authenticated token actually needs refresh
  useEffect(() => {
    if (!initializing || didValidateRef.current) return;
    didValidateRef.current = true;
    void validateSession();
  }, [initializing, validateSession]);

  // Ensure authenticated returning users arriving at '/' land on their preferred route
  useEffect(() => {
    if (!initializing && view === 'app' && !isAppUrl()) {
      window.location.hash = `#app/${getPreferredStartupRoute()}`;
    }
  }, [initializing, view]);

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
    setView('app');
    const resolvedRoute = targetRoute || getPreferredStartupRoute();
    window.location.hash = `#app/${resolvedRoute}`;
    try {
      localStorage.setItem('focusflow_last_view', 'app');
    } catch {
      /* noop */
    }
  };

  const handleReturnToLanding = () => {
    setView('landing');
    window.location.hash = '';
    try {
      localStorage.setItem('focusflow_last_view', 'landing');
    } catch {
      /* noop */
    }
  };

  // Listen to hash/popstate changes (e.g. browser back/forward)
  useEffect(() => {
    const syncViewFromUrl = () => {
      if (isAppUrl()) {
        setView('app');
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

  if (initializing && !splashExiting) {
    return (
      <SplashLoader
        label="Preparing your workspace..."
        error={initError}
        onRetry={() => void validateSession()}
        onContinueOffline={() => {
          setInitError(null);
          setView('app');
          finishSplash();
        }}
      />
    );
  }

  return (
    <>
      {view === 'landing' ? (
        <>
          <FocusCursor />
          <LandingPage onEnterApp={handleEnterApp} onOpenAuth={handleOpenAuth} />
          <AuthPortalModal
            open={authMode !== null}
            initialMode={authMode ?? 'signup'}
            onClose={() => setAuthMode(null)}
            onAuthenticated={(needsOnboarding) => {
              setAuthMode(null);
              if (!needsOnboarding) {
                try {
                  localStorage.setItem('focusflow_onboarding_completed', '1');
                } catch {
                  /* noop */
                }
              }
              setShowOnboarding(needsOnboarding);
              handleEnterApp();
            }}
            onContinueAsGuest={() => {
              setAuthMode(null);
              handleEnterApp();
            }}
            onOpenLegal={(tab) => setLegalTab(tab)}
          />
          {legalTab && <PublicPagesModal initialTab={legalTab} onClose={() => setLegalTab(null)} />}
        </>
      ) : (
        <ErrorBoundary>
          <FocusCursor />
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
