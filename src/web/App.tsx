import { useState, useEffect } from 'react';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from '../dashboard/Dashboard';
import { OnboardingModal } from '../components/OnboardingModal';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { FocusCursor } from '../components/FocusCursor';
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

  useEffect(() => {
    applyTheme(getInitialTheme());
  }, []);
  const [view, setView] = useState<'landing' | 'app'>(() => {
    if (typeof window !== 'undefined') {
      if (isAppUrl()) return 'app';
      const saved = localStorage.getItem('focusflow_last_view');
      if (saved === 'app') return 'app';
    }
    return 'landing';
  });

  useEffect(() => {
    if (view === 'app') {
      const completed = localStorage.getItem('focusflow_onboarding_completed');
      if (!completed) {
        setShowOnboarding(true);
      }
    }
  }, [view]);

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
        <LandingPage onEnterApp={handleEnterApp} />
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
