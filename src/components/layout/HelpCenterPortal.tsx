import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Lock,
  MessageSquare,
  Search,
  Send,
} from 'lucide-react';
import { Button, Card, cx } from '../ui/primitives';
import { APP_VERSION } from '../../shared/config';

interface HelpArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
}

const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Set up your daily goal, first task, and focus cadence in under two minutes.',
    body: 'FocusFlow works offline-first out of the box. Choose a focus duration (15m, 25m, 50m, or 90m), pick a task or enter an intention, and start your timer. You can restart the 7-step onboarding anytime from Settings or the Command Palette (Ctrl+K).',
  },
  {
    id: 'focus-timer',
    title: 'Focus Timer & Recovery Mode',
    summary: 'Start, pause, take breaks, or use calm Focus Recovery if distracted.',
    body: 'Timer accuracy uses wall-clock timestamps so your remaining time stays exact even if your laptop sleeps or tabs suspend. If you lose concentration, click "I got distracted" to enter Focus Recovery Mode without losing accumulated focus time or XP.',
  },
  {
    id: 'task-management',
    title: 'Task Management, Templates & Recurrence',
    summary: 'Organize tasks, subtasks, recurring habits, and break down large work.',
    body: 'Create tasks with priorities, due dates, and subtasks. Use Task Templates for one-click setups, configure Daily/Weekdays/Weekly/Monthly recurring schedules, or click the Breakdown icon on any large task to split it into smaller steps.',
  },
  {
    id: 'planner',
    title: 'Smart Daily Planner & Time Blocking',
    summary: 'Balance workload against available time and schedule calendar blocks.',
    body: 'Use Daily Planning to pin 1–3 Today’s Focus tasks, run "Plan My Day", and detect over-capacity days. Use Time Blocking to drag-and-drop or keyboard-schedule blocks on your day/week grid.',
  },
  {
    id: 'analytics',
    title: 'Analytics, Heatmap & Weekly Review',
    summary: 'Track real focus minutes, streaks, heatmaps, and weekly reflections.',
    body: 'All charts and heatmaps are computed strictly from your verified local sessions and completed tasks. Click any day in the Focus Consistency Map for a full session and task breakdown.',
  },
  {
    id: 'website-blocker',
    title: 'Website Blocker & Shielding',
    summary: 'Gentle, Moderate, or Strict interventions on distracting domains.',
    body: 'Configure domains and sensitivity levels in Website Blocker. During active sessions, opening a blocked site displays a calm FocusFlow overlay with "Return to Focus" or an optional break.',
  },
  {
    id: 'chrome-extension',
    title: 'Chrome Extension Companion',
    summary: 'Manage timer, today’s tasks, Quick Capture, and audio from the popup.',
    body: 'The Manifest V3 extension shares state with the web workspace via local extension storage. Use its tabs for Focus, Tasks, Quick Capture, Today Stats, and Ambient Audio.',
  },
  {
    id: 'shortcuts',
    title: 'Keyboard Shortcuts & Command Palette',
    summary: 'Navigate fast with Ctrl+K / Cmd+K, Ctrl+Shift+Space, and ?.',
    body: 'Press Ctrl+K (Cmd+K on Mac) for the Command Palette, Ctrl+Shift+Space for Quick Capture, and ? for the Keyboard Shortcuts reference where you can customize key bindings.',
  },
  {
    id: 'account-settings',
    title: 'Account, Cloud Sync & Settings',
    summary: 'Customize theme, accessibility, and optional Supabase cloud sync.',
    body: 'FocusFlow requires no account. If you optionally sign in under Settings -> Account, your workspace snapshots sync securely across devices with Row-Level Security and timestamped conflict resolution.',
  },
  {
    id: 'backup-restore',
    title: 'Backup, Restore & CSV Portability',
    summary: 'Export full/selective JSON backups and CSV spreadsheets.',
    body: 'In Settings -> Data & Privacy, export JSON backups (excluding credentials/tokens) or CSVs for Sessions, Tasks, Habits, and Journal. Preview backups before merging or replacing.',
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    summary: 'Resolve audio, extension sync, or offline PWA update questions.',
    body: 'If ambient audio does not play, click inside the page first so the browser unlocks Web Audio. If a new PWA version is available, click "Update Now" in the top status banner.',
  },
  {
    id: 'faq',
    title: 'Frequently Asked Questions',
    summary: 'Common questions about offline storage, privacy, and data ownership.',
    body: 'Your tasks, sessions, journal entries, and distraction logs are stored locally on your machine. You can export or permanently delete all data anytime.',
  },
  {
    id: 'privacy-security',
    title: 'Privacy & Security',
    summary: 'Zero telemetry, no secret browsing tracking, and local-first architecture.',
    body: 'FocusFlow never secretly logs browsing history or sends private journal/distraction notes to third-party services. See docs/reports/docs/reports/SECURITY_AUDIT_REPORT.md for details.',
  },
];

type FeedbackCategory =
  | 'Report a Bug'
  | 'Request a Feature'
  | 'General Feedback'
  | 'Report a Security Issue'
  | 'Contact Support';

const LAST_FEEDBACK_TS_KEY = 'focusflow_last_feedback_ts';

export function HelpCenterPortal({
  onOpenShortcuts,
}: {
  onOpenShortcuts?: () => void;
}) {
  const [search, setSearch] = useState('');
  const [openArticleId, setOpenArticleId] = useState<string | null>('getting-started');

  // Feedback form
  const [category, setCategory] = useState<FeedbackCategory>('Report a Bug');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [includeEnv, setIncludeEnv] = useState(false);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return HELP_ARTICLES;
    return HELP_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q),
    );
  }, [search]);

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      setFeedbackStatus({
        text: 'Screenshot must be an image under 2MB.',
        isError: true,
      });
      return;
    }
    setScreenshotName(file.name);
    setFeedbackStatus(null);
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || description.trim().length < 10) {
      setFeedbackStatus({
        text: 'Please provide a title and a description of at least 10 characters.',
        isError: true,
      });
      return;
    }

    // Simple client-side rate-limit guard against accidental double submits
    const lastTs = Number(localStorage.getItem(LAST_FEEDBACK_TS_KEY) || '0');
    if (Date.now() - lastTs < 30_000) {
      setFeedbackStatus({
        text: 'Please wait 30 seconds before sending another submission.',
        isError: true,
      });
      return;
    }

    const endpoint = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_SUPPORT_ENDPOINT;
    if (!endpoint) {
      setFeedbackStatus({
        text:
          category === 'Report a Security Issue'
            ? 'No private support backend (VITE_SUPPORT_ENDPOINT) is configured. Please report security vulnerabilities privately via GitHub Security Advisories rather than public issues.'
            : 'No support backend (VITE_SUPPORT_ENDPOINT) is configured in this local build. Please submit feedback via the GitHub Repository.',
        isError: true,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          title: title.trim(),
          description: description.trim(),
          appVersion: APP_VERSION,
          environment: includeEnv ? navigator.userAgent : undefined,
        }),
      });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      localStorage.setItem(LAST_FEEDBACK_TS_KEY, String(Date.now()));
      setTitle('');
      setDescription('');
      setScreenshotName(null);
      setFeedbackStatus({ text: 'Feedback accepted by support endpoint. Thank you!' });
    } catch (err) {
      setFeedbackStatus({
        text: err instanceof Error ? err.message : 'Submission failed.',
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Search */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <HelpCircle size={15} /> Help Center &amp; Feedback
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Guides, Troubleshooting &amp; Support
            </h2>
          </div>
          {onOpenShortcuts && (
            <Button variant="subtle" onClick={onOpenShortcuts} className="text-xs px-3.5 py-2">
              Keyboard Shortcuts (?)
            </Button>
          )}
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-3 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help articles (timer, tasks, offline, sync, shortcuts)..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-2.5 text-xs text-[var(--foreground)]"
          />
        </div>
      </Card>

      {/* Help Articles Accordion */}
      <Card className="p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)] pb-2">
          <BookOpen size={14} /> Help Articles ({filteredArticles.length})
        </div>
        {filteredArticles.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--muted)]">
            No help articles matched &ldquo;{search}&rdquo;.
          </p>
        ) : (
          filteredArticles.map((art) => {
            const open = openArticleId === art.id;
            return (
              <div
                key={art.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenArticleId(open ? null : art.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs hover:bg-[var(--hover-surface)]"
                >
                  <div>
                    <div className="font-semibold text-[var(--foreground)]">{art.title}</div>
                    <div className="text-[11px] text-[var(--muted)]">{art.summary}</div>
                  </div>
                  <ChevronDown
                    size={15}
                    className={cx('shrink-0 transition-transform', open && 'rotate-180')}
                  />
                </button>
                {open && (
                  <div className="border-t border-[var(--border)] px-4 py-3 text-xs leading-relaxed text-[var(--foreground-secondary)]">
                    {art.body}
                  </div>
                )}
              </div>
            );
          })
        )}
      </Card>

      {/* Feedback & Support Form */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <MessageSquare size={14} /> Send Feedback or Report an Issue
          </div>
          <a
            href="https://github.com/uiaryanyadav1109-dev/FocusFlow/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[var(--primary)] hover:underline"
          >
            GitHub Issues <ExternalLink size={11} />
          </a>
        </div>

        {category === 'Report a Security Issue' && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <Lock size={14} className="shrink-0 mt-0.5" />
            <span>
              <strong>Private Security Reporting:</strong> Do not post security vulnerabilities in public GitHub issues. Use a private support endpoint or GitHub Security Advisories.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmitFeedback} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              aria-label="Feedback category"
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
            >
              <option value="Report a Bug">Report a Bug</option>
              <option value="Request a Feature">Request a Feature</option>
              <option value="General Feedback">General Feedback</option>
              <option value="Report a Security Issue">Report a Security Issue</option>
              <option value="Contact Support">Contact Support</option>
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short summary title..."
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
            />
          </div>

          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue, steps to reproduce, or feature idea..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-[var(--foreground)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 hover:border-[var(--border-hover)]">
                {screenshotName ? `Attached: ${screenshotName}` : 'Attach Screenshot (optional)'}
                <input type="file" accept="image/*" onChange={handleScreenshotChange} className="hidden" />
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={includeEnv}
                  onChange={(e) => setIncludeEnv(e.target.checked)}
                />
                <span>Include browser &amp; version (v{APP_VERSION})</span>
              </label>
            </div>

            <Button type="submit" variant="primary" disabled={submitting} className="px-4 py-2 text-xs">
              <Send size={13} /> {submitting ? 'Submitting...' : 'Submit Feedback'}
            </Button>
          </div>
        </form>

        {feedbackStatus && (
          <div
            className={cx(
              'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs',
              feedbackStatus.isError
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]',
            )}
          >
            {feedbackStatus.isError ? (
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
            )}
            <span>{feedbackStatus.text}</span>
          </div>
        )}
      </Card>
    </div>
  );
}
