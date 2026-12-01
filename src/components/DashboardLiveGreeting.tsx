import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export function getDynamicGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

export function formatLocalClock(date: Date, use24Hour = false): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24Hour,
  });
}

export function formatLocalDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardLiveGreeting({
  displayName,
  summaryText,
  use24Hour = false,
}: {
  displayName?: string;
  summaryText: string;
  use24Hour?: boolean;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const dateText = now ? formatLocalDate(now) : '';
  const timeText = now ? formatLocalClock(now, use24Hour) : '';
  const greeting = now ? getDynamicGreeting(now.getHours()) : 'Welcome back';

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-brand-emerald">
        <Sparkles size={13} aria-hidden="true" />
        <span>{dateText || '\u00A0'}</span>
        {now && (
          <>
            <span aria-hidden="true" className="text-[var(--muted)]">
              &middot;
            </span>
            <time
              dateTime={now.toISOString()}
              aria-label={`Current local time ${timeText}`}
              className="font-mono tabular-nums text-[var(--foreground-secondary)]"
            >
              {timeText}
            </time>
          </>
        )}
      </div>
      <h1 className="font-serif text-2xl sm:text-3xl text-ink-100 tracking-tight mt-1">
        {greeting}
        {displayName ? `, ${displayName}` : ''}
      </h1>
      <p className="text-xs sm:text-sm text-ink-400 mt-1">{summaryText}</p>
    </div>
  );
}
