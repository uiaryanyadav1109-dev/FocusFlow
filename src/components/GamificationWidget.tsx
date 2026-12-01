import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronRight,
  EyeOff,
  Flame,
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
} from '../shared/types';
import {
  calculateLevel,
  calculateStreak,
  checkAchievements,
  type Badge,
  type BadgeIconKey,
} from '../shared/gamification';
import { startOfDay, summarize } from '../shared/analytics';
import { dur } from '../shared/time';
import {
  PRESET_CHALLENGES,
  computePersonalRecords,
  evaluateChallenges,
} from '../shared/challenges';
import { Button, Card, cx } from './ui';

const BADGE_ICONS: Record<BadgeIconKey, typeof Award> = {
  sprout: Sprout,
  flame: Flame,
  zap: Zap,
  shield: Shield,
  target: Target,
  award: Award,
  sun: Sun,
};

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
  const [showBadges, setShowBadges] = useState(true);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newPeriod, setNewPeriod] = useState<ChallengePeriod>('daily');
  const [newMetric, setNewMetric] = useState<ChallengeMetric>('sessions');
  const [newTarget, setNewTarget] = useState(2);

  const gamificationEnabled = settings.gamificationEnabled !== false;

  const now = Date.now();
  const streak = calculateStreak(history, now);
  const level = calculateLevel(history);
  const badges: Badge[] = checkAchievements(history);
  const todaySummary = summarize(history, startOfDay(now));
  const goalMinutes = settings.dailyGoalMinutes || 120;
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const goalProgressPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  const records = useMemo(
    () => computePersonalRecords(history, tasks, recoveryEvents, goalMinutes),
    [history, tasks, recoveryEvents, goalMinutes],
  );

  const allChallenges = useMemo(
    () => [...PRESET_CHALLENGES, ...customChallenges],
    [customChallenges],
  );

  const challengeProgress = useMemo(
    () =>
      evaluateChallenges(
        allChallenges,
        history,
        tasks,
        claimedRewards,
        goalMinutes,
        now,
      ),
    [allChallenges, history, tasks, claimedRewards, goalMinutes, now],
  );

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
            onClick={() => onToggleGamification(true)}
            className="text-xs px-4 py-2"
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
      setCelebrationMsg(`Milestone reached: "${item.challenge.title}" (+${item.challenge.xpReward} XP)`);
      window.setTimeout(() => setCelebrationMsg(null), 4000);
    }
  };

  const handleCreateCustomChallenge = () => {
    if (!newTitle.trim() || !onSaveCustomChallenges) return;
    // Cap targets to healthy sustainable bounds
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

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Top Opt-out Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-[var(--foreground)]">
            Achievements, Records &amp; Challenges
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Healthy, achievable milestones calculated strictly from your real activity.
          </p>
        </div>
        {onToggleGamification && (
          <button
            type="button"
            onClick={() => onToggleGamification(false)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <EyeOff size={13} /> Hide Gamification
          </button>
        )}
      </div>

      {celebrationMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[var(--border-hover)] bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--primary)]"
        >
          <Sparkles size={14} /> {celebrationMsg}
        </div>
      )}

      {/* Top Banner Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3.5 p-4 border-amber-500/20">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-nudge">
            <Flame size={22} />
          </div>
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-[var(--muted)]">Current Streak</div>
            <div className="font-serif text-2xl text-[var(--foreground)]">
              {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {streak.todayHasSession ? 'Maintained today' : 'Focus today to continue'}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4 border-emerald-500/20">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-focus">
            <Zap size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[var(--muted)]">Lvl {level.level}</span>
              <span className="text-[11px] font-semibold text-focus tabular-nums">{level.totalXp} XP</span>
            </div>
            <div className="truncate font-serif text-lg leading-tight text-[var(--foreground)]">{level.title}</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
              <div
                className="h-full rounded-full bg-focus transition-all duration-500"
                style={{ width: `${level.progressPct}%` }}
              />
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4 border-sky-500/20">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Target size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[var(--muted)]">Daily Target</span>
              <span className="text-[11px] font-semibold text-sky-400 tabular-nums">{goalProgressPct}%</span>
            </div>
            <div className="font-serif text-lg text-[var(--foreground)]">
              {dur(todaySummary.focusedMs)} / {dur(goalMinutes * 60_000)}
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-500"
                style={{ width: `${goalProgressPct}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Personal Records */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          <Trophy size={15} /> Personal Records (Real Data)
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
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)]/60 p-3 space-y-1"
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
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <Sparkles size={15} /> Daily &amp; Weekly Challenges
          </div>
          {onSaveCustomChallenges && (
            <Button
              variant="subtle"
              onClick={() => setShowCustomForm((v) => !v)}
              className="text-xs px-3 py-1.5"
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
              <Button variant="primary" onClick={handleCreateCustomChallenge} className="text-xs px-3">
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
                  ? 'border-[var(--border-hover)] bg-[var(--accent-soft)]/40'
                  : 'border-[var(--border)] bg-[var(--background-secondary)]/50',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">
                      {item.challenge.period}
                    </span>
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
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>

              {item.completed && onClaimReward && (
                <div className="pt-1 flex justify-end">
                  {item.claimed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)]">
                      <Check size={12} /> Reward Claimed
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={() => void handleClaim(item)}
                      className="px-3 py-1 text-[11px]"
                    >
                      Claim +{item.challenge.xpReward} XP
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {claimedRewards.length > 0 && (
          <div className="border-t border-[var(--border)] pt-3 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Challenge History ({claimedRewards.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {claimedRewards.slice(0, 8).map((c) => (
                <span
                  key={c.claimKey}
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1 text-[11px] text-[var(--foreground-secondary)]"
                >
                  {c.title} (+{c.xpAwarded} XP)
                </span>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Badges Drawer */}
      <Card className="p-4">
        <button
          type="button"
          onClick={() => setShowBadges(!showBadges)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <Award size={16} className="text-focus" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Focus Milestones &amp; Achievements
            </span>
            <span className="rounded-full bg-[var(--background-secondary)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
              {badges.filter((b) => b.unlocked).length}/{badges.length} unlocked
            </span>
          </div>
          <ChevronRight
            size={16}
            className={`text-[var(--muted)] transition-transform ${showBadges ? 'rotate-90' : ''}`}
          />
        </button>

        {showBadges && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 pt-2 border-t border-[var(--border)]">
            {badges.map((b) => {
              const Icon = BADGE_ICONS[b.iconKey];
              return (
                <div
                  key={b.id}
                  className={`flex flex-col items-start rounded-xl border p-3 transition-all ${
                    b.unlocked
                      ? 'border-focus/40 bg-focus/5 text-[var(--foreground)] shadow-sm'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]/50 opacity-50 text-[var(--muted)]'
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--background-secondary)] text-focus mb-1">
                    <Icon size={16} />
                  </div>
                  <div className="text-xs font-semibold text-[var(--foreground)]">{b.title}</div>
                  <div className="mt-0.5 text-[10px] leading-tight text-[var(--muted)] line-clamp-2">
                    {b.description}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
