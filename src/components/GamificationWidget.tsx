import { useState } from 'react';
import { Flame, Zap, Award, Target, ChevronRight, Sprout, Shield, Sun } from 'lucide-react';
import type { SessionRecord, Settings } from '../shared/types';
import { calculateStreak, calculateLevel, checkAchievements, type BadgeIconKey, type Badge } from '../shared/gamification';
import { summarize, startOfDay } from '../shared/analytics';
import { dur } from '../shared/time';
import { Card } from './ui';

const BADGE_ICONS: Record<BadgeIconKey, typeof Award> = {
  sprout: Sprout,
  flame: Flame,
  zap: Zap,
  shield: Shield,
  target: Target,
  award: Award,
  sun: Sun,
};

export function GamificationWidget({ history, settings }: { history: SessionRecord[]; settings: Settings }) {
  const [showBadges, setShowBadges] = useState(false);
  const now = Date.now();
  const streak = calculateStreak(history, now);
  const level = calculateLevel(history);
  const badges: Badge[] = checkAchievements(history);
  const todaySummary = summarize(history, startOfDay(now));

  // Allow users to reduce or disable gamification UI if preferred
  if (settings.accessibility?.reducedMotion && (settings as any).hideGamification) {
    return null;
  }

  const goalMinutes = settings.dailyGoalMinutes || 120;
  const todayMinutes = Math.round(todaySummary.focusedMs / 60_000);
  const goalProgressPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  return (
    <div className="space-y-4">
      {/* Top Banner Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Streak Card */}
        <Card className="flex items-center gap-3.5 p-4 border-amber-500/20 bg-gradient-to-br from-ink-900 to-amber-950/10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-nudge">
            <Flame size={22} className="animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-ink-400">Current Streak</div>
            <div className="font-serif text-2xl text-ink-100">
              {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
            </div>
            <div className="text-[11px] text-ink-400">
              {streak.todayHasSession ? 'Maintained today' : 'Focus today to keep it'}
            </div>
          </div>
        </Card>

        {/* Level Card */}
        <Card className="flex items-center gap-3.5 p-4 border-emerald-500/20 bg-gradient-to-br from-ink-900 to-emerald-950/10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-focus">
            <Zap size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-ink-400">Lvl {level.level}</span>
              <span className="text-[11px] font-semibold text-focus tabular-nums">{level.totalXp} XP</span>
            </div>
            <div className="truncate font-serif text-lg leading-tight text-ink-100">{level.title}</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full rounded-full bg-focus transition-all duration-500"
                style={{ width: `${level.progressPct}%` }}
              />
            </div>
          </div>
        </Card>

        {/* Daily Goal Card */}
        <Card className="flex items-center gap-3.5 p-4 border-sky-500/20 bg-gradient-to-br from-ink-900 to-sky-950/10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Target size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-ink-400">Daily Target</span>
              <span className="text-[11px] font-semibold text-sky-400 tabular-nums">{goalProgressPct}%</span>
            </div>
            <div className="font-serif text-lg text-ink-100">
              {dur(todaySummary.focusedMs)} / {dur(goalMinutes * 60_000)}
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-500"
                style={{ width: `${goalProgressPct}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Badges Drawer / Expandable list */}
      <Card className="p-4">
        <button
          type="button"
          onClick={() => setShowBadges(!showBadges)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <Award size={16} className="text-focus" />
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-200">
              Focus Milestones & Achievements
            </span>
            <span className="rounded-full bg-ink-800 px-2 py-0.5 text-[11px] text-ink-400">
              {badges.filter((b) => b.unlocked).length}/{badges.length} unlocked
            </span>
          </div>
          <ChevronRight
            size={16}
            className={`text-ink-400 transition-transform ${showBadges ? 'rotate-90' : ''}`}
          />
        </button>

        {showBadges && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 pt-2 border-t border-ink-800">
            {badges.map((b) => {
              const Icon = BADGE_ICONS[b.iconKey];
              return (
                <div
                  key={b.id}
                  className={`flex flex-col items-start rounded-xl border p-3 transition-all ${
                    b.unlocked
                      ? 'border-focus/40 bg-focus/5 text-ink-100 shadow-sm'
                      : 'border-ink-800 bg-ink-900/50 opacity-50 text-ink-400'
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800 text-focus mb-1">
                    <Icon size={16} />
                  </div>
                  <div className="text-xs font-semibold text-ink-100">{b.title}</div>
                  <div className="mt-0.5 text-[10px] leading-tight text-ink-400 line-clamp-2">
                    {b.description}
                  </div>
                  <span className="mt-2 text-[10px] font-medium text-focus">{b.progressText}</span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
