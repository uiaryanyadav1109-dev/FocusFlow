import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  MOTIVATIONAL_QUOTES,
  QUOTE_CATEGORIES,
  formatQuoteForCopy,
  getDailyQuote,
  type MotivationalQuote,
  type QuoteCategory,
} from '../../shared/quotes';
import type { DailyEncouragement } from '../../shared/motivation';
import { repo } from '../../services/repository';
import { Card, cx } from '../ui/primitives';

interface DashboardMotivationCardProps {
  encouragement: DailyEncouragement;
}

export function DashboardMotivationCard({ encouragement }: DashboardMotivationCardProps) {
  const [now] = useState(() => new Date());
  const dailyQuote = useMemo(() => getDailyQuote(now), [now]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState<'saved' | 'browse'>('saved');
  const [selectedCategory, setSelectedCategory] = useState<'All' | QuoteCategory>('All');

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let alive = true;
    const loadFavorites = async () => {
      const ids = await repo.getFavoriteQuoteIds();
      if (alive) setFavoriteIds(ids);
    };
    void loadFavorites();
    const unsub = repo.subscribe(() => void loadFavorites());
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!libraryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLibraryOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [libraryOpen]);

  const handleToggleFavorite = async (quoteId: string) => {
    const updated = await repo.toggleFavoriteQuote(quoteId);
    setFavoriteIds(updated);
  };

  const handleCopyQuote = async (quote: MotivationalQuote) => {
    try {
      await navigator.clipboard.writeText(formatQuoteForCopy(quote));
      setCopiedId(quote.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === quote.id ? null : prev));
      }, 2000);
    } catch {
      /* noop */
    }
  };

  const handleShareQuote = async (quote: MotivationalQuote) => {
    if (!canShare) return;
    try {
      await navigator.share({
        title: 'FocusFlow — Quote of the Day',
        text: formatQuoteForCopy(quote),
      });
    } catch {
      /* user cancelled share */
    }
  };

  const isDailyFavorited = favoriteIds.includes(dailyQuote.id);
  const dateLabel = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const savedQuotes = useMemo(
    () =>
      favoriteIds
        .map((id) => MOTIVATIONAL_QUOTES.find((q) => q.id === id))
        .filter((q): q is MotivationalQuote => Boolean(q)),
    [favoriteIds],
  );

  const filteredQuotes = useMemo(
    () =>
      selectedCategory === 'All'
        ? MOTIVATIONAL_QUOTES
        : MOTIVATIONAL_QUOTES.filter((q) => q.category === selectedCategory),
    [selectedCategory],
  );

  return (
    <>
      <Card className="relative overflow-hidden p-5 sm:p-6 animate-fade-in motion-reduce:animate-none">
        {/* Subtle top emerald accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--primary)]/50 to-transparent"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Contextual Daily Encouragement + Real Progress */}
          <div className="space-y-3 lg:col-span-5 lg:border-r lg:border-[var(--border)] lg:pr-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                <Sparkles size={13} /> Daily Encouragement
              </span>
              <span className="font-mono text-[11px] text-[var(--muted)]">
                {encouragement.goalPct}% of goal
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="font-serif text-xl sm:text-2xl leading-snug text-[var(--foreground)]">
                {encouragement.headline}
              </h2>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
                {encouragement.message}
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-500 motion-reduce:transition-none"
                  style={{ width: `${encouragement.goalPct}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-[var(--muted)]">
                {encouragement.contextLine}
              </p>
            </div>
          </div>

          {/* Right: Deterministic Quote of the Day */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                  {dailyQuote.category}
                </span>
                <span className="text-[11px] text-[var(--muted)]">
                  Quote of the Day &middot; {dateLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLibraryTab(savedQuotes.length > 0 ? 'saved' : 'browse');
                  setLibraryOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                <BookOpen size={13} />
                <span>Saved ({savedQuotes.length})</span>
              </button>
            </div>

            <blockquote className="space-y-2">
              <p className="font-serif text-lg sm:text-xl leading-relaxed text-[var(--foreground)]">
                &ldquo;{dailyQuote.text}&rdquo;
              </p>
              <footer className="text-xs font-medium text-[var(--foreground-secondary)]">
                &mdash; {dailyQuote.author}
              </footer>
            </blockquote>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleToggleFavorite(dailyQuote.id)}
                aria-pressed={isDailyFavorited}
                aria-label={
                  isDailyFavorited ? 'Remove quote from favorites' : 'Save quote to favorites'
                }
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  isDailyFavorited
                    ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]',
                )}
              >
                <Bookmark size={13} fill={isDailyFavorited ? 'currentColor' : 'none'} />
                <span>{isDailyFavorited ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyQuote(dailyQuote)}
                aria-label="Copy quote to clipboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] transition-all duration-150 hover:border-[var(--border-hover)] hover:text-[var(--foreground)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                {copiedId === dailyQuote.id ? (
                  <>
                    <Check size={13} className="text-[var(--primary)]" />
                    <span className="text-[var(--primary)]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {canShare && (
                <button
                  type="button"
                  onClick={() => void handleShareQuote(dailyQuote)}
                  aria-label="Share quote"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground-secondary)] transition-all duration-150 hover:border-[var(--border-hover)] hover:text-[var(--foreground)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  <Share2 size={13} />
                  <span>Share</span>
                </button>
              )}

              <span className="sr-only" aria-live="polite">
                {copiedId === dailyQuote.id ? 'Quote copied to clipboard.' : ''}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Saved Quotes & Quote Library Modal */}
      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quote Library and Saved Quotes"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in motion-reduce:animate-none"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
              <div>
                <h3 className="font-serif text-xl text-[var(--foreground)]">
                  Quotes &amp; Reflections
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Curated thoughts for steady focus and consistency.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close quote library"
                onClick={() => setLibraryOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-6 py-3">
              <button
                type="button"
                onClick={() => setLibraryTab('saved')}
                className={cx(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  libraryTab === 'saved'
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]',
                )}
              >
                Saved Quotes ({savedQuotes.length})
              </button>
              <button
                type="button"
                onClick={() => setLibraryTab('browse')}
                className={cx(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  libraryTab === 'browse'
                    ? 'bg-[var(--accent-soft)] text-[var(--primary)]'
                    : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]',
                )}
              >
                Browse Library ({MOTIVATIONAL_QUOTES.length})
              </button>
            </div>

            {/* Category Filter (Browse tab only) */}
            {libraryTab === 'browse' && (
              <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] px-6 py-3">
                {(['All', ...QUOTE_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cx(
                      'rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                      selectedCategory === cat
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]',
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {libraryTab === 'saved' && savedQuotes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--background-secondary)] p-8 text-center space-y-3">
                  <Bookmark size={22} className="mx-auto text-[var(--muted)]" />
                  <div className="text-sm font-medium text-[var(--foreground)]">
                    No saved quotes yet
                  </div>
                  <p className="mx-auto max-w-sm text-xs text-[var(--muted)]">
                    Save quotes that resonate with you to revisit them whenever you need a steady
                    reminder.
                  </p>
                  <button
                    type="button"
                    onClick={() => setLibraryTab('browse')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)]"
                  >
                    Browse Quote Library
                  </button>
                </div>
              ) : (
                (libraryTab === 'saved' ? savedQuotes : filteredQuotes).map((quote) => {
                  const isSaved = favoriteIds.includes(quote.id);
                  return (
                    <div
                      key={quote.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-3 transition-colors hover:border-[var(--border-hover)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                          {quote.category}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopyQuote(quote)}
                            aria-label={`Copy quote by ${quote.author}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                          >
                            {copiedId === quote.id ? (
                              <>
                                <Check size={12} className="text-[var(--primary)]" />
                                <span className="text-[var(--primary)]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {canShare && (
                            <button
                              type="button"
                              onClick={() => void handleShareQuote(quote)}
                              aria-label={`Share quote by ${quote.author}`}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                            >
                              <Share2 size={12} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(quote.id)}
                            aria-label={
                              libraryTab === 'saved'
                                ? `Remove quote by ${quote.author}`
                                : isSaved
                                ? `Remove quote by ${quote.author} from favorites`
                                : `Save quote by ${quote.author} to favorites`
                            }
                            className={cx(
                              'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                              isSaved
                                ? 'text-[var(--primary)] hover:bg-[var(--hover-surface)]'
                                : 'text-[var(--foreground-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--foreground)]',
                            )}
                          >
                            {libraryTab === 'saved' ? (
                              <>
                                <Trash2 size={12} />
                                <span>Remove</span>
                              </>
                            ) : (
                              <>
                                <Bookmark size={12} fill={isSaved ? 'currentColor' : 'none'} />
                                <span>{isSaved ? 'Saved' : 'Save'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="font-serif text-base leading-relaxed text-[var(--foreground)]">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      <div className="text-xs text-[var(--foreground-secondary)]">
                        &mdash; {quote.author}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
