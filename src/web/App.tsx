import { useState, useEffect } from 'react';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from '../dashboard/Dashboard';
import { OnboardingModal } from '../components/OnboardingModal';
import { AuthPortalModal, type AuthPortalMode } from '../components/AuthPortalModal';
import { PublicPagesModal } from '../components/PublicPagesModal';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { FocusCursor } from '../components/FocusCursor';
import { authService } from '../services/supabase';
import { applyTheme, getInitialTheme } from '../utils/theme';

function isAppUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#app' ||
    window.location.hash.startsWith('#app/') ||
    window.location.pathname.startsWith('/app')
  );
}

export function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [authMode, setAuthMode] = useState<AuthPortalMode | null>(null);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    applyTheme(getInitialTheme());
  }, []);
  const [view, setView] = useState<'landing' | 'app'>(() =>
    isAppUrl() ? 'app' : 'landing',
  );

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
    window.location.hash = targetRoute ? `#app/${targetRoute}` : '#app/overview';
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

  if (view === 'landing') {
    return (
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
    );
  }

  return (
    <ErrorBoundary>
      <FocusCursor />
      <div className="relative min-h-screen bg-canvas">
        {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}
        <Dashboard onReturnToLanding={handleReturnToLanding} />
      </div>
    </ErrorBoundary>
  );
}
