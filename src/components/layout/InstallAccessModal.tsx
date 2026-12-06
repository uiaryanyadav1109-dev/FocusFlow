import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Github,
  Info,
  Laptop,
  Puzzle,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Button } from '../ui/primitives';
import { APP_VERSION } from '../../shared/config';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const GITHUB_REPO_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow';

const EXTENSION_STEPS = [
  'Download or clone the official repository from GitHub (github.com/uiaryanyadav1109-dev/FocusFlow) and build dist/ with "npm install && npm run build" (or extract a release ZIP if provided).',
  'Open Google Chrome and navigate to chrome://extensions in the address bar.',
  'Turn on "Developer mode" using the toggle in the top-right corner.',
  `Click "Load unpacked" and select the built "dist" folder containing manifest.json (FocusFlow v${APP_VERSION}, Manifest V3).`,
  'Pin FocusFlow to your browser toolbar for one-click access to the timer and website blocker.',
];

const PWA_STEPS = [
  'Desktop Chrome / Edge: Click the "Install" icon on the right side of the address bar (or use the Install button below when available).',
  'Android Chrome: Tap the browser menu (⋮) and choose "Install app" or "Add to Home screen".',
  'iPhone / iPad Safari: Tap the Share button and select "Add to Home Screen".',
];

interface InstallAccessModalProps {
  open: boolean;
  initialTab: 'pwa' | 'extension';
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandaloneInstalled: boolean;
  onTriggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onEnterApp: () => void;
  onClose: () => void;
}

export function InstallAccessModal({
  open,
  initialTab,
  deferredPrompt,
  isStandaloneInstalled,
  onTriggerNativeInstall,
  onEnterApp,
  onClose,
}: InstallAccessModalProps) {
  const [tab, setTab] = useState<'pwa' | 'extension'>(initialTab);
  const [copied, setCopied] = useState(false);
  const [installFeedback, setInstallFeedback] = useState('');
  const [installing, setInstalling] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setInstallFeedback('');
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const isExtensionContext =
    typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);

  const handleCopySteps = async () => {
    const lines = tab === 'extension' ? EXTENSION_STEPS : PWA_STEPS;
    const text = lines.map((s, i) => `${i + 1}. ${s}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setInstallFeedback('Clipboard access unavailable. Please copy the steps manually.');
    }
  };

  const handlePwaInstall = async () => {
    setInstalling(true);
    setInstallFeedback('');
    const outcome = await onTriggerNativeInstall();
    setInstalling(false);
    if (outcome === 'accepted') {
      setInstallFeedback('FocusFlow installation started by your browser.');
    } else if (outcome === 'dismissed') {
      setInstallFeedback('Installation prompt was dismissed. You can install anytime using the steps below.');
    } else {
      setInstallFeedback('Direct prompt is unavailable in this browser. Follow the manual steps below.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-access-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-2xl animate-modal-enter"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 id="install-access-title" className="font-serif text-xl text-[var(--foreground)]">
              Install &amp; Access FocusFlow
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Use FocusFlow as a standalone PWA or load the companion Manifest V3 Chrome extension.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close installation guide"
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-2 border-b border-[var(--border)] px-6 py-2.5 bg-[var(--background-secondary)]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pwa'}
            onClick={() => setTab('pwa')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === 'pwa'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]'
            }`}
          >
            <Laptop size={14} /> Desktop &amp; Mobile App (PWA)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'extension'}
            onClick={() => setTab('extension')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === 'extension'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]'
            }`}
          >
            <Puzzle size={14} /> Browser Extension (Chrome MV3)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {tab === 'pwa' ? (
            <>
              {isStandaloneInstalled ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 text-emerald-300">
                    <CheckCircle2 size={18} className="shrink-0" />
                    <span>FocusFlow is currently running as an installed app on this device.</span>
                  </div>
                  <Button
                    variant="primary"
                    className="text-xs py-1.5 px-3 shrink-0"
                    onClick={() => {
                      onClose();
                      onEnterApp();
                    }}
                  >
                    Open Workspace
                  </Button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[var(--foreground)]">
                      Install FocusFlow on Your Device
                    </div>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {deferredPrompt
                        ? 'Your browser supports one-click PWA installation.'
                        : 'Follow the browser steps below if the native install prompt is not active.'}
                    </p>
                  </div>
                  {deferredPrompt ? (
                    <Button
                      variant="primary"
                      loading={installing}
                      loadingText="Opening prompt..."
                      onClick={() => void handlePwaInstall()}
                      className="text-xs shrink-0"
                    >
                      <Download size={14} /> Install App Now
                    </Button>
                  ) : (
                    <Button
                      variant="subtle"
                      onClick={() => {
                        onClose();
                        onEnterApp();
                      }}
                      className="text-xs shrink-0"
                    >
                      Open Web Workspace
                    </Button>
                  )}
                </div>
              )}

              {installFeedback && (
                <p role="status" className="text-xs text-[var(--primary)]">
                  {installFeedback}
                </p>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Installation Steps
                </h3>
                <ol className="space-y-2 text-xs text-[var(--foreground-secondary)]">
                  {PWA_STEPS.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--primary)]">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 flex items-start gap-3 text-xs">
                <Info size={16} className="shrink-0 mt-0.5 text-[var(--primary)]" />
                <div className="space-y-1">
                  <div className="font-semibold text-[var(--foreground)]">
                    {isExtensionContext
                      ? `Extension Installed & Active (v${APP_VERSION} · Manifest V3)`
                      : `Unpacked Chrome Extension Setup (v${APP_VERSION} · Manifest V3)`}
                  </div>
                  <p className="text-[var(--muted-foreground)] leading-relaxed">
                    {isExtensionContext
                      ? 'You are currently viewing FocusFlow inside the installed Chrome extension.'
                      : 'FocusFlow is currently distributed via the official GitHub repository (not yet listed on the Chrome Web Store). Installation status cannot be automatically verified from an external web page.'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Load Unpacked in Chrome
                </h3>
                <ol className="space-y-2 text-xs text-[var(--foreground-secondary)]">
                  {EXTENSION_STEPS.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--primary)]">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-200">
                <ShieldAlert size={15} className="shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Security notice: Only download or load FocusFlow from the official GitHub repository.
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] bg-[var(--background-secondary)] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="subtle" className="text-xs py-1.5 px-3" onClick={() => void handleCopySteps()}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Instructions Copied' : 'Copy Instructions'}
            </Button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-hover)] transition-colors"
            >
              <Github size={13} /> Official GitHub <ExternalLink size={11} />
            </a>
          </div>
          <Button variant="primary" className="text-xs py-1.5 px-4" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
