import { useMemo } from 'react';
import { Award, CheckCircle2, Clock, Flame, History } from 'lucide-react';
import type { SessionRecord, TaskItem } from '../../types';
import type { Badge as AchievementBadge, StreakInfo } from '../../utils/gamification';
import { dur } from '../../utils/time';
import { Badge, Card, cx } from '../ui/primitives';

interface ActivityEvent {
  id: string;
  kind: 'session' | 'task' | 'achievement' | 'streak';
  title: string;
  meta: string;
  timestamp: number;
  badgeText?: string;
}

interface DashboardRecentActivityProps {
  history: SessionRecord[];
  tasks: TaskItem[];
  badges: AchievementBadge[];
  streak: StreakInfo;
  onOpenHistory: () => void;
}

export function DashboardRecentActivity({
  history,
  tasks,
  badges,
  streak,
  onOpenHistory,
}: DashboardRecentActivityProps) {
  const events = useMemo<ActivityEvent[]>(() => {
    const list: ActivityEvent[] = [];

    for (const rec of history.slice(0, 12)) {
      list.push({
        id: `session-${rec.id}`,
        kind: 'session',
        title: rec.goal,
        meta: `${rec.tag} · ${dur(rec.focusedMs)}`,
        timestamp: rec.endedAt || rec.startedAt,
        badgeText: rec.completed ? 'Done' : 'Partial',
      });
    }

    for (const t of tasks) {
      if (t.completed) {
        const ts = t.completedAt ?? t.createdAt ?? 0;
        if (ts > 0) {
          list.push({
            id: `task-${t.id}`,
            kind: 'task',
            title: t.title,
            meta: 'Task completed',
            timestamp: ts,
            badgeText: t.priority ?? 'done',
          });
        }
      }
    }

    const unlocked = badges.filter((b) => b.unlocked);
    if (unlocked.length > 0 && history.length > 0) {
      const latestSessionTs = history[0]?.endedAt || history[0]?.startedAt || 0;
      const latestBadge = unlocked[unlocked.length - 1];
      if (latestBadge && latestSessionTs > 0) {
        list.push({
          id: `badge-${latestBadge.id}`,
          kind: 'achievement',
          title: latestBadge.title,
          meta: latestBadge.description,
          timestamp: latestSessionTs + 1,
          badgeText: 'Unlocked',
        });
      }
    }

    if (streak.currentStreak >= 2 && history.length > 0) {
      const latestSessionTs = history[0]?.endedAt || history[0]?.startedAt || 0;
      if (latestSessionTs > 0) {
        list.push({
          id: `streak-${streak.currentStreak}`,
          kind: 'streak',
          title: `${streak.currentStreak}-Day Focus Streak`,
          meta: streak.todayHasSession ? 'Maintained today' : 'Active streak',
          timestamp: latestSessionTs + 2,
          badgeText: 'Streak',
        });
      }
    }

    return list.sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
  }, [history, tasks, badges, streak]);

  const iconFor = (kind: ActivityEvent['kind']) => {
    if (kind === 'session') return { Icon: Clock, cls: 'bg-[var(--copper-soft)] text-[var(--copper)]' };
    if (kind === 'task') return { Icon: CheckCircle2, cls: 'bg-[var(--sage-soft)] text-[var(--sage)]' };
    if (kind === 'achievement') return { Icon: Award, cls: 'bg-[var(--gold-soft)] text-[var(--gold)]' };
    return { Icon: Flame, cls: 'bg-[var(--terracotta-soft)] text-[var(--terracotta)]' };
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--rose-dust)]">
          <History size={14} /> Recent Activity
        </div>
        <button
          type="button"
          onClick={onOpenHistory}
          className="text-xs font-medium text-[var(--rose-dust)] hover:underline"
        >
          Full History &rarr;
        </button>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--ff-border)] py-8 px-4 text-center text-xs text-[var(--muted-foreground)]">
          No recent activity yet. Complete a focus session or task to see your chronological feed here.
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((ev) => {
            const { Icon, cls } = iconFor(ev.kind);
            return (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', cls)}>
                    <Icon size={13} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--foreground)]">{ev.title}</div>
                    <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                      {ev.meta} &middot; {new Date(ev.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                {ev.badgeText && (
                  <Badge
                    tone={
                      ev.kind === 'session'
                        ? ev.badgeText === 'Done'
                          ? 'sage'
                          : 'neutral'
                        : ev.kind === 'achievement'
                          ? 'gold'
                          : ev.kind === 'streak'
                            ? 'terracotta'
                            : 'neutral'
                    }
                  >
                    {ev.badgeText}
                  </Badge>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
