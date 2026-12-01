import { useState, useEffect } from 'react';
import { Minimize2, Play, Pause, Coffee, Wind, Headphones, Brain } from 'lucide-react';
import type { Session } from '../shared/types';
import { clock, dur, remainingMs } from '../shared/time';
import { send } from '../shared/client';
import { useNow } from '../hooks';
import { Ring } from './Ring';
import { audioEngine } from '../shared/audio';
import { Scratchpad } from './Scratchpad';
import { cx } from './ui';

export function ZenMode({ session, onClose }: { session: Session; onClose: () => void }) {
  const ticking = session.status === 'active' || session.status === 'break';
  const now = useNow(ticking);
  const [breathGuide, setBreathGuide] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [audioActive, setAudioActive] = useState(audioEngine.getStatus().isPlaying);
  const [showPad, setShowPad] = useState(false);

  const rem = remainingMs(session, now);
  const onBreak = session.status === 'break';
  const breakLeft = Math.max(0, session.breakEndsAt - now);
  const progress = onBreak ? 1 - breakLeft / (5 * 60_000) : 1 - rem / session.plannedMs;

  useEffect(() => {
    return audioEngine.subscribe(() => {
      setAudioActive(audioEngine.getStatus().isPlaying);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Box Breathing cycle (4s Inhale, 4s Hold, 4s Exhale, 4s Rest)
  useEffect(() => {
    if (!breathGuide) return;
    const phases: ('Inhale' | 'Hold' | 'Exhale' | 'Rest')[] = ['Inhale', 'Hold', 'Exhale', 'Rest'];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [breathGuide]);

  const livePhaseAnnouncement = onBreak
    ? `Zen Mode: Break time for ${session.goal}`
    : session.status === 'paused'
      ? `Zen Mode: Paused ${session.goal}`
      : `Zen Mode: Focusing on ${session.goal}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zen Focus Space"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-ink-950/95 p-4 sm:p-8 text-ink-100 backdrop-blur-2xl animate-backdrop-enter"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {livePhaseAnnouncement}
      </div>
      {/* Top Header */}
      <div className="flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-3 w-3 rounded-full bg-focus animate-pulse motion-reduce:animate-none" aria-hidden="true" />
          <span className="text-xs uppercase tracking-widest text-ink-400">Zen Focus Space</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              audioEngine.toggle('rain');
              setAudioActive(audioEngine.getStatus().isPlaying);
            }}
            className={cx(
              'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
              audioActive
                ? 'border-focus/50 bg-focus/15 text-focus shadow-lg shadow-focus/10'
                : 'border-ink-700 bg-ink-900 text-ink-300 hover:text-ink-100',
            )}
          >
            <Headphones size={14} />
            <span>{audioActive ? 'Ambient Playing' : 'Ambient Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setBreathGuide(!breathGuide)}
            className={cx(
              'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
              breathGuide
                ? 'border-sky-500/50 bg-sky-950/30 text-sky-400'
                : 'border-ink-700 bg-ink-900 text-ink-300 hover:text-ink-100',
            )}
          >
            <Wind size={14} />
            <span>{breathGuide ? 'Breathing On' : 'Box Breath'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPad(!showPad)}
            className={cx(
              'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
              showPad
                ? 'border-nudge/50 bg-nudge/15 text-nudge'
                : 'border-ink-700 bg-ink-900 text-ink-300 hover:text-ink-100',
            )}
            title="Park a distracting thought"
          >
            <Brain size={14} />
            <span>{showPad ? 'Thoughts Open' : 'Park Thought'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl border border-ink-700 bg-ink-900 px-3 py-1.5 text-xs text-ink-300 hover:bg-ink-800 hover:text-ink-100"
            title="Exit Zen Mode (Esc)"
          >
            <Minimize2 size={14} /> Exit
          </button>
        </div>
      </div>

      {/* Main Focus Center */}
      <div className="relative flex flex-col items-center justify-center space-y-7 text-center">
        {/* Subtle breathing ambient halo */}
        {breathGuide && (
          <div className="absolute -inset-10 rounded-full bg-brand-cyan/15 blur-3xl animate-breathe motion-reduce:animate-none pointer-events-none" />
        )}

        <div className="max-w-lg space-y-2 relative z-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-emerald">Single Task Focus</div>
          <h2 className="font-serif text-3xl font-normal leading-snug text-white sm:text-4xl">
            &ldquo;{session.goal}&rdquo;
          </h2>
          <div className="flex items-center justify-center gap-2 pt-1 text-xs text-ink-400">
            <span className="rounded-full bg-ink-800 px-3 py-1">{session.tag}</span>
            <span className="rounded-full bg-ink-800 px-3 py-1">{dur(session.plannedMs)} Target</span>
          </div>
        </div>

        {/* Big Ring Timer */}
        <div className="relative py-4">
          <Ring size={280} progress={progress} color={onBreak ? '#F59E0B' : '#10B981'}>
            <div className="font-mono text-6xl font-light tabular-nums tracking-tight text-ink-100">
              {clock(onBreak ? breakLeft : rem)}
            </div>
            <div className={`mt-2 text-xs font-medium uppercase tracking-[0.15em] ${onBreak ? 'text-nudge' : 'text-focus'}`}>
              {onBreak ? 'Break Time' : session.status === 'paused' ? 'Paused' : 'In Deep Flow'}
            </div>
          </Ring>
        </div>

        {/* Breathing guide circle if active */}
        {breathGuide && (
          <div className="flex flex-col items-center gap-2 pt-2 animate-fade-in">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/10 text-xs font-semibold text-sky-300 animate-pulse">
              {breathPhase}
            </div>
            <span className="text-[11px] text-ink-400">4s Inhale · 4s Hold · 4s Exhale · 4s Rest</span>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-3">
        {session.status === 'active' ? (
          <button
            type="button"
            onClick={() => void send({ type: 'PAUSE' })}
            className="flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-800/80 px-5 py-2.5 text-sm font-medium text-ink-200 hover:bg-ink-700"
          >
            <Pause size={16} /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void send({ type: 'RESUME' })}
            className="flex items-center gap-2 rounded-xl bg-focus px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-focus/20 hover:bg-emerald-400"
          >
            <Play size={16} /> Resume
          </button>
        )}

        {session.status === 'active' && (
          <button
            type="button"
            onClick={() => void send({ type: 'BREAK' })}
            className="flex items-center gap-2 rounded-xl border border-nudge/40 bg-nudge/15 px-5 py-2.5 text-sm font-medium text-nudge hover:bg-nudge/25"
          >
            <Coffee size={16} /> Take 5m Break
          </button>
        )}
      </div>
      {/* Floating Compact Scratchpad */}
      {showPad && (
        <div className="fixed bottom-24 right-8 z-50 animate-fade-in shadow-2xl">
          <Scratchpad
            initialText={session.scratchpad || ''}
            initialItems={session.scratchpadItems}
            compact={true}
          />
        </div>
      )}
    </div>
  );
}
