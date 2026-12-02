import { useEffect, useState } from 'react';
import { ArrowLeft, Shield, FileText, ChevronDown, Sparkles } from 'lucide-react';
import { Card, Button, cx } from '../components/ui';

interface PublicPagesModalProps {
  initialTab?: 'faq' | 'help' | 'privacy' | 'terms';
  onClose: () => void;
}

export function PublicPagesModal({ initialTab = 'faq', onClose }: PublicPagesModalProps) {
  const [tab, setTab] = useState<'faq' | 'help' | 'privacy' | 'terms'>(initialTab);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const faqs = [
    {
      q: 'How does FocusFlow protect my private browsing data?',
      a: 'FocusFlow operates entirely locally by default using your browser’s IndexedDB storage. Your browsing history, visited URLs, and active session details are never sent to any remote server or third-party analytics company.',
    },
    {
      q: 'What is the difference between the Web Application and the Chrome Extension?',
      a: 'The Web Application provides the full workspace dashboard, task planner, session analytics, and multi-track audio mixer. The paired Chrome Extension provides native browser-level distraction shielding by intercepting configured distracting domains before you open them.',
    },
    {
      q: 'Does FocusFlow require an account?',
      a: 'No. All timers, tasks, audio mixes, and session statistics are preserved locally on your machine without requiring an email address or password. If you want cross-device backup, you can optionally connect an account via Supabase Auth.',
    },
    {
      q: 'How do the procedural soundscapes work offline?',
      a: 'All sound sources (Rain, Ocean waves, Pink noise, Brown noise, and 40Hz Gamma binaural beats) are synthesized dynamically in real-time using the native Web Audio API. They require no audio streaming, zero data usage, and work completely offline.',
    },
    {
      q: 'Can I export my data or delete everything?',
      a: 'Yes. Navigate to Settings -> Data & Privacy to download a complete versioned JSON backup of all your records, or perform a one-click permanent wipe of your local session history.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-3xl glass-panel border-white/10 p-6 sm:p-8 space-y-6 max-h-[90vh] flex flex-col justify-between my-auto"
        onClick={undefined}
      >
        <div>
          {/* Header & Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <Button variant="ghost" onClick={onClose} className="p-2 text-ink-300 hover:text-white">
                <ArrowLeft size={16} /> Back
              </Button>
              <h2 className="font-serif text-2xl text-white">FocusFlow Resource Center</h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-ink-850 p-1 border border-white/5 text-xs">
              <button
                type="button"
                onClick={() => setTab('faq')}
                className={cx('px-3 py-1.5 rounded-lg transition-colors', tab === 'faq' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-medium' : 'text-ink-400 hover:text-white')}
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => setTab('help')}
                className={cx('px-3 py-1.5 rounded-lg transition-colors', tab === 'help' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-medium' : 'text-ink-400 hover:text-white')}
              >
                Help Center
              </button>
              <button
                type="button"
                onClick={() => setTab('privacy')}
                className={cx('px-3 py-1.5 rounded-lg transition-colors', tab === 'privacy' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-medium' : 'text-ink-400 hover:text-white')}
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setTab('terms')}
                className={cx('px-3 py-1.5 rounded-lg transition-colors', tab === 'terms' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-medium' : 'text-ink-400 hover:text-white')}
              >
                Terms
              </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="pt-4 overflow-y-auto max-h-[55vh] pr-2 space-y-4">
            {tab === 'faq' && (
              <div className="space-y-3">
                {faqs.map((f, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/5 bg-ink-900/60 p-4 cursor-pointer hover:border-white/10 transition-colors"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-white">
                      <span>{f.q}</span>
                      <ChevronDown
                        size={16}
                        className={cx('text-ink-400 transition-transform duration-200', openFaq === i && 'rotate-180')}
                      />
                    </div>
                    {openFaq === i && <p className="text-xs text-ink-300 leading-relaxed mt-2.5 pt-2.5 border-t border-white/5">{f.a}</p>}
                  </div>
                ))}
              </div>
            )}

            {tab === 'help' && (
              <div className="space-y-4 text-xs text-ink-300 leading-relaxed">
                <div className="rounded-xl border border-brand-emerald/20 bg-brand-emerald/5 p-4 text-ink-200">
                  <h3 className="font-semibold text-sm text-white mb-1 flex items-center gap-1.5">
                    <Sparkles size={16} className="text-brand-emerald" /> Quick Onboarding Guide
                  </h3>
                  <p>1. Choose an objective: Enter a clear goal in the Focus tab or select from your planned tasks.</p>
                  <p className="mt-1">2. Pick a duration: 15m Sprint, 25m Pomodoro, 50m Deep Flow, or 90m Ultradian.</p>
                  <p className="mt-1">3. Mask distractions: Select an ambient audio preset to calm your acoustic environment.</p>
                  <p className="mt-1">4. Enter Zen Mode: Press the Zen button for full-screen distraction-free immersion.</p>
                </div>
                <div className="rounded-xl border border-white/5 bg-ink-900/60 p-4 space-y-2">
                  <h3 className="font-semibold text-sm text-white">Support & Feedback</h3>
                  <p>Have an issue or technical suggestion? FocusFlow is actively developed as an open productivity project.</p>
                  <p>Report issues via GitHub: <a href="https://github.com/uiaryanyadav1109-dev/FocusFlow" target="_blank" rel="noreferrer" className="text-[var(--primary)] hover:underline">github.com/uiaryanyadav1109-dev/FocusFlow</a></p>
                </div>
              </div>
            )}

            {tab === 'privacy' && (
              <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
                <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                  <Shield size={16} className="text-brand-emerald" /> FocusFlow Privacy Commitment
                </h3>
                <p>
                  FocusFlow was engineered around the principle that attention tools should never harvest personal activity data.
                </p>
                <div className="space-y-2 pt-2">
                  <div className="rounded-lg bg-ink-900/60 p-3 border border-white/5">
                    <span className="font-semibold text-white block mb-0.5">Zero Telemetry</span>
                    We do not track which websites you browse, what notes you write, or how many sessions you log.
                  </div>
                  <div className="rounded-lg bg-ink-900/60 p-3 border border-white/5">
                    <span className="font-semibold text-white block mb-0.5">Local Storage Priority</span>
                    All records live inside your browser’s IndexedDB or Chrome Storage. You retain complete ownership.
                  </div>
                  <div className="rounded-lg bg-ink-900/60 p-3 border border-white/5">
                    <span className="font-semibold text-white block mb-0.5">Row-Level Security</span>
                    If you choose to use optional Supabase cloud backup, all records are encrypted and isolated strictly to your user account via PostgreSQL Row Level Security.
                  </div>
                </div>
              </div>
            )}

            {tab === 'terms' && (
              <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
                <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                  <FileText size={16} className="text-[var(--primary)]" /> Terms of Service
                </h3>
                <p>FocusFlow is provided as a local-first productivity tool for individual concentration and workflow management.</p>
                <p>You are free to use FocusFlow for personal or professional projects. All intellectual property generated during focus sessions remains 100% yours.</p>
                <p>The software is provided &quot;as is&quot; without warranties of any kind.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/5 flex items-center justify-between text-xs text-ink-400">
          <span>FocusFlow &copy; 2026. Local-First Architecture.</span>
          <Button variant="primary" onClick={onClose} className="text-xs">
            Done
          </Button>
        </div>
      </Card>
    </div>
  );
}
