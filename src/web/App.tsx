import { useState, useEffect } from 'react';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from '../dashboard/Dashboard';
import { OnboardingModal } from '../components/OnboardingModal';
import { ErrorBoundary } from '../components/ErrorBoundary';

export function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [view, setView] = useState<'landing' | 'app'>(() => {
    // If URL hash is #app or user was previously in app, default to app
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#app' || window.location.pathname.startsWith('/app')) {
        return 'app';
      }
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

  const handleEnterApp = () => {
    setView('app');
    window.location.hash = '#app';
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

  // Listen to hash changes (e.g. back button)
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#app') {
        setView('app');
      } else {
        setView('landing');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (view === 'landing') {
    return <LandingPage onEnterApp={handleEnterApp} />;
  }

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen bg-ink-950">
        {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}
        {/* Return to landing button in top-right for web workspace users */}
        <div className="fixed top-3 right-5 z-50">
          <button
            type="button"
            onClick={handleReturnToLanding}
            className="rounded-full border border-ink-800 bg-ink-900/90 px-3 py-1 text-[11px] font-medium text-ink-400 hover:text-ink-100 transition-colors shadow-lg backdrop-blur-md"
          >
            &larr; About FocusFlow
          </button>
        </div>
        <Dashboard />
      </div>
    </ErrorBoundary>
  );
}
