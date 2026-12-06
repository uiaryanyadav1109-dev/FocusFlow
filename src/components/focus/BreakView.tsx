import { useState, useEffect } from 'react';
import { Coffee, Eye, Wind, Play, Plus, SkipForward, Droplets } from 'lucide-react';
import type { Session } from '../../types';
import { send } from '../../services/client';
import { clock } from '../../utils/time';
import { Button, Card, cx } from '../ui/primitives';

export function BreakView({ session, onNow }: { session: Session; onNow: number }) {
  const [guideActive, setGuideActive] = useState<'none' | 'eyes' | 'breath' | 'stretch'>('none');
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');

  const breakLeft = Math.max(0, session.breakEndsAt - onNow);

  // Box breathing cycle
  useEffect(() => {
    if (guideActive !== 'breath') return;
    const phases: ('Inhale' | 'Hold' | 'Exhale' | 'Rest')[] = ['Inhale', 'Hold', 'Exhale', 'Rest'];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [guideActive]);

  return (
    <Card className="p-6 space-y-6 border-amber-500/30 bg-amber-500/5 animate-fade-in text-ink-100">
      {/* Header & Clock */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Coffee size={15} /> Intermission Break
          </div>
          <h2 className="font-serif text-2xl text-ink-100">Step Away & Recharge</h2>
          <p className="text-xs text-ink-400">
            Focus timer is safely paused at {clock(session.remainingMs)} for &ldquo;{session.goal}&rdquo;.
          </p>
        </div>

        {/* Break Countdown Clock */}
        <div className="rounded-2xl border border-amber-500/30 bg-ink-900/90 px-6 py-3 shadow-inner">
          <div className="font-mono text-4xl font-light tabular-nums text-amber-400">
            {clock(breakLeft)}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-ink-400 text-center mt-0.5">
            Break Remaining
          </div>
        </div>
      </div>

      {/* Wellness Suggestions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setGuideActive(guideActive === 'eyes' ? 'none' : 'eyes')}
          className={cx(
            'rounded-xl border p-3 text-left transition-all',
            guideActive === 'eyes'
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
              : 'border-ink-800 bg-ink-900/60 text-ink-300 hover:border-ink-700',
          )}
        >
          <div className="flex items-center gap-2 font-medium text-xs">
            <Eye size={14} className="text-amber-400" /> 20-20-20 Eye Rest
          </div>
          <div className="text-[11px] text-ink-400 mt-1">Look at an object 20 feet away for 20s.</div>
        </button>

        <button
          type="button"
          onClick={() => setGuideActive(guideActive === 'breath' ? 'none' : 'breath')}
          className={cx(
            'rounded-xl border p-3 text-left transition-all',
            guideActive === 'breath'
              ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
              : 'border-ink-800 bg-ink-900/60 text-ink-300 hover:border-ink-700',
          )}
        >
          <div className="flex items-center gap-2 font-medium text-xs">
            <Wind size={14} className="text-sky-400" /> Box Breathing
          </div>
          <div className="text-[11px] text-ink-400 mt-1">Guided 4-4-4-4 rhythm to lower heart rate.</div>
        </button>

        <button
          type="button"
          onClick={() => setGuideActive(guideActive === 'stretch' ? 'none' : 'stretch')}
          className={cx(
            'rounded-xl border p-3 text-left transition-all',
            guideActive === 'stretch'
              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
              : 'border-ink-800 bg-ink-900/60 text-ink-300 hover:border-ink-700',
          )}
        >
          <div className="flex items-center gap-2 font-medium text-xs">
            <Droplets size={14} className="text-emerald-400" /> Movement & Water
          </div>
          <div className="text-[11px] text-ink-400 mt-1">Stand up, roll shoulders, hydrate.</div>
        </button>
      </div>

      {/* Interactive Guide Drawer if active */}
      {guideActive === 'breath' && (
        <div className="rounded-xl border border-sky-400/30 bg-sky-950/20 p-4 text-center space-y-2 animate-fade-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-sky-400/50 bg-sky-500/10 text-sm font-semibold text-sky-300 animate-pulse">
            {breathPhase}
          </div>
          <div className="text-xs text-ink-300">Inhale (4s) &middot; Hold (4s) &middot; Exhale (4s) &middot; Rest (4s)</div>
        </div>
      )}

      {guideActive === 'eyes' && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-4 text-center text-xs text-ink-200 space-y-1 animate-fade-in">
          <div className="font-semibold text-amber-300">Rest Your Eye Muscles</div>
          <p className="text-ink-400">Shift focus away from screens. Find a distant window or wall point.</p>
        </div>
      )}

      {/* Break Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-ink-800">
        <div className="flex items-center gap-2">
          <Button
            variant="subtle"
            className="text-xs px-3 py-1.5"
            onClick={() => void send({ type: 'EXTEND_BREAK', minutes: 2 })}
          >
            <Plus size={13} /> +2 min
          </Button>
          <Button
            variant="subtle"
            className="text-xs px-3 py-1.5"
            onClick={() => void send({ type: 'EXTEND_BREAK', minutes: 5 })}
          >
            <Plus size={13} /> +5 min
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            className="text-xs text-ink-400 hover:text-ink-200"
            onClick={() => void send({ type: 'SKIP_BREAK' })}
          >
            <SkipForward size={13} /> Skip Break
          </Button>
          <Button
            variant="primary"
            className="text-xs px-4 py-2"
            onClick={() => void send({ type: 'RESUME' })}
          >
            <Play size={13} /> Return to Focus
          </Button>
        </div>
      </div>
    </Card>
  );
}
