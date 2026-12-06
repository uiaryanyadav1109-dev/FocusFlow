import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  EyeOff,
  Flame,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import type {
  ChallengeItem,
  ChallengeMetric,
  ChallengePeriod,
  ClaimedChallengeReward,
  RecoveryEvent,
  SessionRecord,
  Settings,
  TaskItem,
} from '../../types';
import {
  calculateLevel,
  calculateStreak,
  checkAchievements,
  type AchievementCategory,
  type AchievementTier,
  type Badge as AchievementBadge,
  type BadgeIconKey,
} from '../../utils/gamification';
import { sanitizeSessionRecords, startOfDay, summarize } from '../../utils/analytics';
import {
  PRESET_CHALLENGES,
  computePersonalRecords,
  evaluateChallenges,
} from '../../shared/challenges';
import { Badge, Button, Card, Chip, Modal, cx } from '../ui/primitives';

const SEEN_CELEBRATIONS_KEY = 'focusflow_seen_achievement_celebrations';
const STREAK_MILESTONES = [3, 5, 7, 14, 30, 60, 100];

const BADGE_ICONS: Record<BadgeIconKey, typeof Award> = {
  sprout: Sprout,
  flame: Flame,
  zap: Zap,
  shield: Shield,
  target: Target,
  award: Award,
  sun: Sun,
};

const TIER_STYLES: Record<
  AchievementTier,
  { label: string; border: string; bg: string; icon: string; bar: string }
> = {
  bronze: {
    label: 'Bronze',
    border: 'border-[var(--copper-border)]',
    bg: 'bg-[var(--copper-soft)]',
    icon: 'text-[var(--copper)]',
    bar: 'bg-[var(--copper)]',
  },
  silver: {
    label: 'Silver',
    border: 'border-[var(--platinum-border)]',
    bg: 'bg-[var(--platinum-soft)]',
    icon: 'text-[var(--platinum)]',
    bar: 'bg-[var(--platinum)]',
  },
  gold: {
    label: 'Gold',
    border: 'border-[var(--gold-border)]',
    bg: 'bg-[var(--gold-soft)]',
    icon: 'text-[var(--gold)]',
    bar: 'bg-[var(--gold)]',
  },
  special: {
    label: 'Special',
    border: 'border-[var(--lavender-muted-border)]',
    bg: 'bg-[var(--lavender-muted-soft)]',
    icon: 'text-[var(--lavender-muted)]',
    bar: 'bg-[var(--lavender-muted)]',
  },
};

function readSeenCelebrations(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_CELEBRATIONS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeSeenCelebrations(ids: Set<string>) {
  try {
    localStorage.setItem(SEEN_CELEBRATIONS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    /* noop */
  }
}

interface GamificationWidgetProps {
  history: SessionRecord[];
  settings: Settings;
  tasks?: TaskItem[];
  recoveryEvents?: RecoveryEvent[];
  customChallenges?: ChallengeItem[];
  claimedRewards?: ClaimedChallengeReward[];
  onSaveCustomChallenges?: (challenges: ChallengeItem[]) => void;
  onClaimReward?: (reward: ClaimedChallengeReward) => Promise<boolean>;
  onToggleGamification?: (enabled: boolean) => void;
}

export function GamificationWidget({
  history,
  settings,
  tasks = [],
  recoveryEvents = [],
  customChallenges = [],
  claimedRewards = [],
  onSaveCustomChallenges,
  onClaimReward,
  onToggleGamification,
}: GamificationWidgetProps) {
  const [subView, setSubView] = useState<'achievements' | 'streaks'>('achievements');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AchievementCategory>('all');
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);
  const [celebration, setCelebration] = useState<{
    title: string;
    description: string;
    xp?: number;
    tier?: AchievementTier;
  } | null>(null);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPeriod, setNewPeriod] = useState<ChallengePeriod>('daily');
  const [newMetric, setNewMetric] = useState<ChallengeMetric>('sessions');
  const [newTarget, setNewTarget] = useState(2);

  const gamificationEnabled = settings.gamificationEnabled !== false;
  const now = Date.now();
  const cleanHistory = useMemo(() => sanitizeSessionRecords(history), [history]);

  const streak = useMemo(() => calculateStreak(cleanHistory, now), [cleanHistory, now]);
  const level = useMemo(() => calculateLevel(cleanHistory), [cleanHistory]);
  const badges = useMemo(() => checkAchievements(cleanHistory), [cleanHistory]);
  const todaySummary = useMemo(() => summarize(cleanHistory, startOfDay(now)), [cleanHistory, now]);

  const goalMinutes = settings.dailyGoalMinutes || 120;
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const goalProgressPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  const records = useMemo(
    () => computePersonalRecords(cleanHistory, tasks, recoveryEvents, goalMinutes),
    [cleanHistory, tasks, recoveryEvents, goalMinutes],
  );

  const allChallenges = useMemo(
    () => [...customChallenges, ...PRESET_CHALLENGES],
    [customChallenges],
  );

  const challengeProgress = useMemo(
    () => evaluateChallenges(allChallenges, cleanHistory, tasks, claimedRewards, now),
    [allChallenges, cleanHistory, tasks, claimedRewards, now],
  );

  // Repeat-safe celebration for newly unlocked achievements
  useEffect(() => {
    if (!gamificationEnabled || settings.notifications === false) return;
    const unlocked = badges.filter((b) => b.unlocked);
    if (unlocked.length === 0) return;

    const seen = readSeenCelebrations();
    const newlyUnlocked = unlocked.find((b) => !seen.has(b.id));
    if (newlyUnlocked) {
      unlocked.forEach((b) => seen.add(b.id));
      writeSeenCelebrations(seen);
      setCelebration({
        title: newlyUnlocked.title,
        description: newlyUnlocked.description,
        tier: newlyUnlocked.tier,
      });
    }
  }, [badges, gamificationEnabled, settings.notifications]);

  // Active days & 30-day heatmap (local calendar boundaries)
  const { totalActiveDays, last7Days, last30Days, nextStreakMilestone } = useMemo(() => {
    const dayMinutes = new Map<number, number>();
    for (const r of cleanHistory) {
      if (r.focusedMs > 0) {
        const dayKey = startOfDay(r.startedAt);
        dayMinutes.set(dayKey, (dayMinutes.get(dayKey) || 0) + Math.round(r.focusedMs / 60_000));
      }
    }

    const anchor = new Date(now);
    const buildDays = (count: number) => {
      const arr: { key: number; label: string; dateStr: string; minutes: number }[] = [];
      for (let i = count - 1; i >= 0; i--) {
        const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - i);
        const key = d.getTime();
        arr.push({
          key,
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          minutes: dayMinutes.get(key) || 0,
        });
      }
      return arr;
    };

    const nextTarget =
      STREAK_MILESTONES.find((m) => m > streak.currentStreak) ?? streak.currentStreak + 30;

    return {
      totalActiveDays: dayMinutes.size,
      last7Days: buildDays(7),
      last30Days: buildDays(30),
      nextStreakMilestone: nextTarget,
    };
  }, [cleanHistory, now, streak.currentStreak]);

  if (!gamificationEnabled) {
    return (
      <Card className="p-6 text-center space-y-3">
        <EyeOff size={22} className="mx-auto text-[var(--muted)]" />
        <div className="text-sm font-medium text-[var(--foreground)]">
          Gamification &amp; Challenges Paused
        </div>
        <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
          You&apos;ve opted out of XP, streaks, and challenges. Your focus sessions and analytics continue to work normally.
        </p>
        {onToggleGamification && (
          <Button
            variant="subtle"
            size="sm"
            onClick={() => onToggleGamification(true)}
          >
            Re-enable Achievements &amp; Challenges
          </Button>
        )}
      </Card>
    );
  }

  const handleClaim = async (item: (typeof challengeProgress)[number]) => {
    if (!item.completed || item.claimed || !onClaimReward) return;
    const reward: ClaimedChallengeReward = {
      claimKey: item.claimKey,
      challengeId: item.challenge.id,
      title: item.challenge.title,
      xpAwarded: item.challenge.xpReward,
      claimedAt: Date.now(),
    };
    const ok = await onClaimReward(reward);
    if (ok) {
      setCelebration({
        title: item.challenge.title,
        description: `Challenge milestone completed!`,
        xp: item.challenge.xpReward,
        tier: 'gold',
      });
    }
  };

  const handleCreateCustomChallenge = () => {
    if (!newTitle.trim() || !onSaveCustomChallenges) return;
    const safeTarget = Math.max(1, Math.min(newMetric === 'minutes' ? 300 : 10, newTarget));
    const custom: ChallengeItem = {
      id: `ch-custom-${Date.now()}`,
      title: newTitle.trim(),
      description: `Custom ${newPeriod} goal`,
      period: newPeriod,
      metric: newMetric,
      target: safeTarget,
      xpReward: newPeriod === 'daily' ? 30 : 80,
      isCustom: true,
    };
    onSaveCustomChallenges([custom, ...customChallenges]);
    setNewTitle('');
    setShowCustomForm(false);
  };

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const lockedCount = badges.length - unlockedCount;
  const completionPct = Math.round((unlockedCount / Math.max(1, badges.length)) * 100);
  const filteredBadges =
    categoryFilter === 'all' ? badges : badges.filter((b) => b.category === categoryFilter);
  const daysToNextStreak = Math.max(1, nextStreakMilestone - streak.currentStreak);
  const streakMilestonePct = Math.min(
    100,
    Math.round((streak.currentStreak / Math.max(1, nextStreakMilestone)) * 100),
  );

  return (
    <div data-page="achievements" className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header + View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
            Achievements &amp; Streaks
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Verifiable milestones, consistency tracking, and personal records from your real focus activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Chip
            active={subView === 'achievements'}
            tone="gold"
            onClick={() => setSubView('achievements')}
          >
            <Trophy size={12} className="inline mr-1" /> Achievements
          </Chip>
          <Chip
            active={subView === 'streaks'}
            tone="gold"
            onClick={() => setSubView('streaks')}
          >
            <Flame size={12} className="inline mr-1" /> Streaks &amp; Consistency
          </Chip>
          {onToggleGamification && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggleGamification(false)}
              title="Hide gamification features"
            >
              <EyeOff size={13} /> Hide
            </Button>
          )}
        </div>
      </div>

      {/* Achievements Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Badges', value: String(badges.length), tone: 'text-[var(--foreground)]' },
          { label: 'Unlocked', value: String(unlockedCount), tone: 'text-[var(--gold)]' },
          { label: 'Locked', value: String(lockedCount), tone: 'text-[var(--muted)]' },
          { label: 'Current XP', value: `${level.totalXp} XP`, tone: 'text-[var(--gold)]' },
          { label: `Level ${level.level}`, value: level.title, tone: 'text-[var(--copper)]', small: true },
          { label: 'Completion', value: `${completionPct}%`, tone: 'text-[var(--sage)]' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {item.label}
            </div>
            <div
              className={cx(
                'font-mono font-semibold tabular-nums truncate',
                item.small ? 'text-sm' : 'text-xl',
                item.tone,
              )}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {subView === 'streaks' ? (
        /* DEDICATED STREAKS & CONSISTENCY DASHBOARD */
        <div data-page="streaks" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-4 border-[var(--terracotta-border)] space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="uppercase tracking-wider text-[10px] font-semibold">Current Streak</span>
                <Flame size={15} className="text-[var(--terracotta)]" />
              </div>
              <div className="font-mono text-2xl font-semibold text-[var(--terracotta)]">
                {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
              </div>
              <div className="text-[11px] text-[var(--sand)]">
                {streak.todayHasSession ? 'Maintained today' : 'Log a focus session today'}
              </div>
            </Card>

            <Card className="p-4 border-[var(--sand-border)] space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="uppercase tracking-wider text-[10px] font-semibold">Best Streak</span>
                <Trophy size={15} className="text-[var(--sand)]" />
              </div>
              <div className="font-mono text-2xl font-semibold text-[var(--foreground)]">
                {streak.longestStreak} {streak.longestStreak === 1 ? 'Day' : 'Days'}
              </div>
              <div className="text-[11px] text-[var(--muted)]">All-time personal record</div>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="uppercase tracking-wider text-[10px] font-semibold">Total Active Days</span>
                <Calendar size={15} className="text-[var(--sage)]" />
              </div>
              <div className="font-mono text-2xl font-semibold text-[var(--sage)]">
                {totalActiveDays}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Unique local calendar days</div>
            </Card>

            <Card className="p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="uppercase tracking-wider text-[10px] font-semibold">Today&apos;s Goal</span>
                <Target size={15} className="text-[var(--sage)]" />
              </div>
              <div className="font-mono text-2xl font-semibold text-[var(--foreground)]">
                {goalProgressPct}%
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
                <div
                  className="h-full rounded-full bg-[var(--sage)] transition-all duration-500"
                  style={{ width: `${goalProgressPct}%` }}
                />
              </div>
            </Card>
          </div>

          {/* Upcoming Streak Milestone */}
          <Card className="p-5 space-y-3 border-[var(--terracotta-border)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--terracotta)]">
                  Next Streak Milestone: {nextStreakMilestone} Days
                </div>
                <p className="text-xs text-[var(--foreground-secondary)] mt-0.5">
                  {daysToNextStreak} more consecutive active day{daysToNextStreak === 1 ? '' : 's'} needed to reach your next milestone.
                </p>
              </div>
              <Badge tone="sand">{streak.currentStreak}/{nextStreakMilestone} days</Badge>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--background-secondary)]">
              <div
                className="h-full rounded-full bg-[var(--terracotta)] transition-all duration-500"
                style={{ width: `${streakMilestonePct}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              Active Day Rule: Any local calendar day with at least one logged focus session (&gt; 0m) counts as an active day.
            </p>
          </Card>

          {/* Weekly Activity Calendar & 30-Day Heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--sand)]">
                Last 7 Days Activity
              </div>
              <div className="grid grid-cols-7 gap-2">
                {last7Days.map((d) => {
                  const active = d.minutes > 0;
                  const metGoal = d.minutes >= goalMinutes;
                  return (
                    <div
                      key={d.key}
                      title={`${d.dateStr}: ${d.minutes}m`}
                      className={cx(
                        'rounded-xl border p-2.5 text-center space-y-1 transition-colors',
                        metGoal
                          ? 'border-[var(--sage-border)] bg-[var(--sage-soft)]'
                          : active
                            ? 'border-[var(--terracotta-border)] bg-[var(--terracotta-soft)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)]',
                      )}
                    >
                      <div className="text-[10px] font-medium text-[var(--muted)]">{d.label}</div>
                      <div className="font-mono text-xs font-semibold text-[var(--foreground)]">
                        {d.minutes}m
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--terracotta)]">
                  30-Day Consistency Heatmap
                </div>
                <span className="text-[11px] text-[var(--muted)]">Local timezone</span>
              </div>
              <div className="grid grid-cols-10 gap-1.5">
                {last30Days.map((d) => {
                  const active = d.minutes > 0;
                  const metGoal = d.minutes >= goalMinutes;
                  return (
                    <div
                      key={d.key}
                      title={`${d.dateStr}: ${d.minutes}m focused`}
                      className={cx(
                        'h-6 rounded-md border transition-colors',
                        metGoal
                          ? 'border-[var(--sage-border)] bg-[var(--sage)]'
                          : active
                            ? 'border-[var(--terracotta-border)] bg-[var(--terracotta-soft)]'
                            : 'border-[var(--border)] bg-[var(--background-secondary)]',
                      )}
                    />
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        /* ACHIEVEMENTS, PERSONAL RECORDS & CHALLENGES */
        <div className="space-y-6">
          {/* Achievement Milestones Grid */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                <Award size={15} /> Focus Milestones ({unlockedCount}/{badges.length} Unlocked)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'focus', label: 'Focus' },
                    { id: 'consistency', label: 'Consistency' },
                    { id: 'long-session', label: 'Long Sessions' },
                    { id: 'special', label: 'Special' },
                  ] as const
                ).map((cat) => (
                  <Chip
                    key={cat.id}
                    active={categoryFilter === cat.id}
                    tone="gold"
                    onClick={() => setCategoryFilter(cat.id)}
                  >
                    {cat.label}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredBadges.map((b) => {
                const Icon = BADGE_ICONS[b.iconKey];
                const tier = TIER_STYLES[b.tier];
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBadge(b)}
                    className={cx(
                      'text-left rounded-2xl border p-4 space-y-2.5 transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]',
                      b.unlocked
                        ? `${tier.border} ${tier.bg}`
                        : 'border-[var(--border)] bg-[var(--background-secondary)] opacity-80 hover:opacity-100',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cx(
                          'flex h-9 w-9 items-center justify-center rounded-xl border',
                          b.unlocked
                            ? `${tier.border} bg-[var(--surface)] ${tier.icon}`
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]',
                        )}
                      >
                        {b.unlocked ? <Icon size={16} /> : <Lock size={14} />}
                      </span>
                      <Badge tone={b.tier === 'bronze' ? 'copper' : b.tier === 'silver' ? 'neutral' : b.tier === 'gold' ? 'gold' : 'lavender'}>
                        {tier.label}
                      </Badge>
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-[var(--foreground)]">{b.title}</div>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)] leading-relaxed line-clamp-2">
                        {b.unlocked ? b.description : b.requirement}
                      </p>
                    </div>

                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[10px] font-mono text-[var(--muted)]">
                        <span>{b.progressText}</span>
                        <span>{b.unlocked ? 'Unlocked' : `${b.progressPct}%`}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                        <div
                          className={cx('h-full rounded-full transition-all duration-300', b.unlocked ? tier.bar : 'bg-[var(--muted)]')}
                          style={{ width: `${b.progressPct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Personal Records */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
              <Trophy size={15} /> Personal Records (Verified Activity)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              {[
                { label: 'Longest Session', value: `${records.longestSessionMinutes}m` },
                { label: 'Best Focus Day', value: `${records.bestDayMinutes}m` },
                { label: 'Best Focus Week', value: `${records.bestWeekMinutes}m` },
                { label: 'Most Tasks / Day', value: String(records.mostTasksInOneDay) },
                { label: 'Longest Streak', value: `${records.longestStreakDays}d` },
                { label: 'Completed Sessions', value: String(records.totalCompletedSessions) },
                { label: 'Total Focus Hours', value: `${records.totalHoursFocused}h` },
                { label: 'Successful Recoveries', value: String(records.successfulRecoveries) },
                { label: 'Weekly Goals Hit', value: String(records.weeklyGoalsAchieved) },
                { label: 'Best Day Date', value: records.bestDayDate || '—' },
              ].map((rec) => (
                <div
                  key={rec.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 space-y-1"
                >
                  <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{rec.label}</div>
                  <div className="font-mono text-base font-semibold text-[var(--foreground)]">{rec.value}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Daily & Weekly Challenges */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--copper)]">
                <Sparkles size={15} /> Daily &amp; Weekly Challenges
              </div>
              {onSaveCustomChallenges && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCustomForm((v) => !v)}
                >
                  <Plus size={12} /> Custom Challenge
                </Button>
              )}
            </div>

            {showCustomForm && (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 text-xs">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Challenge title..."
                  className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[var(--foreground)]"
                />
                <select
                  value={newPeriod}
                  onChange={(e) => setNewPeriod(e.target.value as ChallengePeriod)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
                <select
                  value={newMetric}
                  onChange={(e) => setNewMetric(e.target.value as ChallengeMetric)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5"
                >
                  <option value="sessions">Sessions</option>
                  <option value="minutes">Minutes</option>
                  <option value="tasks">Tasks</option>
                  <option value="days">Active Days</option>
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-16 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5"
                  />
                  <Button variant="gold" size="sm" onClick={handleCreateCustomChallenge}>
                    Add
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {challengeProgress.map((item) => (
                <div
                  key={item.challenge.id}
                  className={cx(
                    'rounded-2xl border p-4 space-y-2.5',
                    item.completed
                      ? 'border-[var(--gold-border)] bg-[var(--gold-soft)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge tone="gold">{item.challenge.period}</Badge>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          +{item.challenge.xpReward} XP
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                        {item.challenge.title}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {item.challenge.description}
                      </div>
                    </div>

                    {item.challenge.isCustom && onSaveCustomChallenges && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCustomChallenges(
                            customChallenges.filter((c) => c.id !== item.challenge.id),
                          )
                        }
                        aria-label="Delete custom challenge"
                        className="rounded p-1 text-[var(--muted)] hover:text-rose-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-[var(--muted)]">
                      <span>
                        {item.current} / {item.target} {item.challenge.metric}
                      </span>
                      <span>{item.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
                      <div
                        className="h-full rounded-full bg-[var(--gold)] transition-all duration-300"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>

                  {item.completed && onClaimReward && (
                    <div className="pt-1 flex justify-end">
                      {item.claimed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sage)]">
                          <Check size={12} /> Reward Claimed
                        </span>
                      ) : (
                        <Button
                          variant="gold"
                          size="sm"
                          onClick={() => void handleClaim(item)}
                        >
                          Claim +{item.challenge.xpReward} XP
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Achievement Details Modal */}
      <Modal
        open={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        title={selectedBadge?.title || 'Achievement'}
        description={
          selectedBadge
            ? `${TIER_STYLES[selectedBadge.tier].label} Milestone · ${selectedBadge.unlocked ? 'Unlocked' : 'Locked'}`
            : undefined
        }
        footer={
          <Button variant="secondary" size="sm" onClick={() => setSelectedBadge(null)}>
            Close
          </Button>
        }
      >
        {selectedBadge && (
          <div className="space-y-4 text-xs">
            <p className="text-sm text-[var(--foreground-secondary)] leading-relaxed">
              {selectedBadge.description}
            </p>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Requirement</span>
                <span className="font-medium text-[var(--foreground)]">{selectedBadge.requirement}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Progress</span>
                <span className="font-mono text-[var(--foreground)]">
                  {selectedBadge.progressText} ({selectedBadge.progressPct}%)
                </span>
              </div>
              {selectedBadge.unlockedAt && (
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Unlocked Date</span>
                  <span className="font-mono text-[var(--foreground)]">
                    {new Date(selectedBadge.unlockedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Repeat-Safe Celebration Modal */}
      <Modal
        open={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        title="Milestone Unlocked"
        maxWidthClass="max-w-md"
        footer={
          <Button variant="gold" size="sm" onClick={() => setCelebration(null)}>
            Continue
          </Button>
        }
      >
        {celebration && (
          <div className="text-center space-y-3 py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]">
              <Trophy size={26} />
            </div>
            <h3 className="font-serif text-2xl text-[var(--foreground)]">{celebration.title}</h3>
            <p className="text-xs text-[var(--foreground-secondary)] leading-relaxed">
              {celebration.description}
            </p>
            {typeof celebration.xp === 'number' && (
              <div className="pt-1">
                <Badge tone="gold">+{celebration.xp} XP Earned</Badge>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
