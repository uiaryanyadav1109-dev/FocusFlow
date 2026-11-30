import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Play, Pause, Headphones } from 'lucide-react';
import { audioEngine, SOUND_OPTIONS, type AmbientSoundPreset } from '../shared/audio';
import { cx } from './ui';

export function AmbientPlayer({ compact }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [preset, setPreset] = useState<AmbientSoundPreset>('rain');
  const [volume, setVolume] = useState(0.45);

  useEffect(() => {
    const status = audioEngine.getStatus();
    setPlaying(status.isPlaying);
    if (status.preset) setPreset(status.preset);
    setVolume(audioEngine.getVolume());
  }, []);

  function handleToggle() {
    audioEngine.toggle(preset);
    setPlaying(audioEngine.getStatus().isPlaying);
  }

  function handleSelectPreset(p: AmbientSoundPreset) {
    setPreset(p);
    if (playing) {
      audioEngine.play(p);
    }
  }

  function handleVolumeChange(v: number) {
    setVolume(v);
    audioEngine.setVolume(v);
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-900/80 px-3 py-1.5 backdrop-blur-sm">
        <button
          type="button"
          onClick={handleToggle}
          title={playing ? 'Pause ambient sound' : 'Play ambient sound'}
          className={cx(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
            playing ? 'bg-focus text-ink-950 font-bold' : 'bg-ink-800 text-ink-300 hover:text-ink-100',
          )}
        >
          {playing ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
        </button>

        <select
          value={preset}
          onChange={(e) => handleSelectPreset(e.target.value as AmbientSoundPreset)}
          className="rounded border border-ink-700 bg-ink-800 py-0.5 text-xs text-ink-200 focus:outline-none"
        >
          {SOUND_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.icon} {opt.label}
            </option>
          ))}
        </select>

        {playing && (
          <div className="flex items-end gap-0.5 h-3.5 px-1">
            <span className="w-0.5 bg-focus rounded-full animate-pulse h-3" />
            <span className="w-0.5 bg-focus rounded-full animate-pulse delay-100 h-2" />
            <span className="w-0.5 bg-focus rounded-full animate-pulse delay-200 h-3.5" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900/90 p-4 shadow-lg backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-100">
          <Headphones size={16} className="text-focus" />
          <span>Ambient Focus Audio</span>
        </div>
        {playing && (
          <div className="flex items-center gap-1.5 rounded-full bg-focus/15 px-2.5 py-0.5 text-[11px] font-medium text-focus">
            <span className="h-1.5 w-1.5 rounded-full bg-focus animate-ping" />
            <span>Active</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 mb-3">
        {SOUND_OPTIONS.map((opt) => {
          const isSelected = preset === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectPreset(opt.id)}
              className={cx(
                'flex flex-col items-start rounded-xl border p-2.5 text-left transition-all',
                isSelected
                  ? 'border-focus/60 bg-focus/10 text-focus shadow-sm'
                  : 'border-ink-700 bg-ink-800/80 text-ink-300 hover:border-ink-600 hover:text-ink-100',
              )}
            >
              <span className="text-lg">{opt.icon}</span>
              <span className="mt-1 text-xs font-semibold text-ink-100">{opt.label}</span>
              <span className="text-[10px] text-ink-400 line-clamp-1">{opt.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={handleToggle}
          className={cx(
            'flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all',
            playing
              ? 'bg-focus text-ink-950 shadow-md shadow-focus/20 hover:bg-emerald-400'
              : 'border border-ink-600 bg-ink-800 text-ink-100 hover:bg-ink-700',
          )}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          <span>{playing ? 'Pause Audio' : 'Play Background'}</span>
        </button>

        <div className="flex items-center gap-2 text-ink-400 text-xs">
          {volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-24 accent-focus cursor-pointer"
            aria-label="Sound volume"
          />
          <span className="w-8 tabular-nums text-right text-[11px] text-ink-300">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
