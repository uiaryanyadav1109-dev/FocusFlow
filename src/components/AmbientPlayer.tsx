import { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Square,
  BookmarkPlus,
  Sliders,
  Check,
  Headphones,
} from 'lucide-react';
import {
  audioEngine,
  SOUND_TRACKS,
  MIX_PRESETS,
} from '../services/audio';
import { AudioVisualizer } from './AudioVisualizer';
import { Button, Card, Chip, cx } from './ui';

export function AmbientPlayer({ compact = false }: { compact?: boolean }) {
  const [, setTick] = useState(0);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [customMixName, setCustomMixName] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    return audioEngine.subscribe(() => setTick((t) => t + 1));
  }, []);

  const isPlaying = audioEngine.isPlaying();
  const isMuted = audioEngine.isMasterMuted();
  const masterVolume = audioEngine.getMasterVolume();
  const activeTracks = audioEngine.getActiveTracks();
  const trackStates = audioEngine.getTrackStates();
  const activePresetId = audioEngine.getActivePresetId();
  const customMixes = audioEngine.getCustomMixes();

  const handleSaveMix = () => {
    if (!customMixName.trim()) return;
    audioEngine.saveCustomMix(customMixName);
    setCustomMixName('');
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setSaveModalOpen(false);
    }, 1500);
  };

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Headphones size={14} className={isPlaying ? 'text-focus' : 'text-ink-400'} />
            <span className="text-xs font-medium text-ink-200">
              {isPlaying ? `${activeTracks.length} active sound${activeTracks.length === 1 ? '' : 's'}` : 'Ambient sound mixer'}
            </span>
          </div>
          {isPlaying ? (
            <button
              type="button"
              onClick={() => audioEngine.stopAll()}
              className="rounded p-1 text-ink-400 hover:text-rose-400 transition-colors"
              title="Stop all sounds"
            >
              <Square size={13} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => audioEngine.applyPreset(MIX_PRESETS[0])}
              className="rounded p-1 text-ink-400 hover:text-focus transition-colors"
              title="Play Rainy Study preset"
            >
              <Play size={13} />
            </button>
          )}
        </div>

        {isPlaying && <AudioVisualizer compact={true} height={20} barCount={14} />}

        {/* Compact preset chips */}
        <div className="flex flex-wrap gap-1">
          {MIX_PRESETS.slice(0, 3).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => audioEngine.applyPreset(p)}
              className={cx(
                'rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors',
                activePresetId === p.id
                  ? 'border border-focus/50 bg-focus/15 text-focus'
                  : 'border border-ink-800 bg-ink-900 text-ink-400 hover:text-ink-200',
              )}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Master Volume */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => audioEngine.toggleMasterMute()}
            aria-label={isMuted ? 'Unmute ambient audio' : 'Mute ambient audio'}
            aria-pressed={isMuted}
            className="text-ink-400 hover:text-ink-200 transition-colors"
          >
            {isMuted || masterVolume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            aria-label="Ambient master volume"
            value={isMuted ? 0 : masterVolume}
            onChange={(e) => audioEngine.setMasterVolume(parseFloat(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-focus bg-ink-800 rounded"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header & Live Analyser */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-2xl text-ink-100">Ambient Sound Mixer</h3>
              <span
                className={cx(
                  'rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  isPlaying ? 'bg-focus/20 text-focus' : 'bg-ink-800 text-ink-400',
                )}
              >
                {isMuted
                  ? 'Muted'
                  : isPlaying
                    ? `${activeTracks.length} Active Track${activeTracks.length === 1 ? '' : 's'}`
                    : 'Stopped'}
              </span>
            </div>
            <p className="text-xs text-ink-400 mt-1">
              Pure procedural synthesis powered by Web Audio API. Zero asset downloads, completely offline, anti-clipping limiter.
            </p>
          </div>

          {/* Master Volume & Global Stop */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 w-36">
              <button
                type="button"
                onClick={() => audioEngine.toggleMasterMute()}
                aria-label={isMuted ? 'Unmute master audio' : 'Mute master audio'}
                aria-pressed={isMuted}
                className="rounded-lg p-1 text-ink-400 hover:text-ink-200 transition-colors"
                title={isMuted ? 'Unmute Master' : 'Mute Master'}
              >
                {isMuted || masterVolume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                aria-label="Master Volume"
                value={isMuted ? 0 : masterVolume}
                onChange={(e) => audioEngine.setMasterVolume(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-focus bg-ink-800 rounded"
                title={`Master Volume: ${isMuted ? 0 : Math.round(masterVolume * 100)}%`}
              />
            </div>

            {isPlaying ? (
              <Button variant="amber" onClick={() => audioEngine.stopAll()} className="px-3.5 py-1.5 text-xs">
                <Square size={13} /> Stop All
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => audioEngine.applyPreset(MIX_PRESETS[0])}
                className="px-3.5 py-1.5 text-xs"
              >
                <Play size={13} /> Quick Start
              </Button>
            )}
          </div>
        </div>

        {/* Real Spectrum Visualizer */}
        <div className="pt-2 border-t border-ink-800/80">
          <AudioVisualizer compact={false} height={40} barCount={28} />
        </div>
      </Card>

      {/* 2. Curated Preset Mixes */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders size={15} className="text-focus" />
            <span className="text-sm font-semibold text-ink-100">Curated Preset Mixes</span>
          </div>
          {activeTracks.length > 0 && (
            <button
              type="button"
              onClick={() => setSaveModalOpen(true)}
              className="flex items-center gap-1.5 text-xs text-focus hover:underline"
            >
              <BookmarkPlus size={13} /> Save Current Mix
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {MIX_PRESETS.map((p) => {
            const isSelected = activePresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => audioEngine.applyPreset(p)}
                className={cx(
                  'rounded-xl border p-3 text-left transition-all group',
                  isSelected
                    ? 'border-focus/60 bg-focus/15 text-focus shadow-md shadow-focus/10'
                    : 'border-ink-800 bg-ink-900/60 text-ink-300 hover:border-ink-700 hover:bg-ink-800/80',
                )}
              >
                <div className="font-semibold text-xs text-ink-100 group-hover:text-focus">{p.name}</div>
                <div className="mt-1 text-[10px] text-ink-400 line-clamp-2 leading-relaxed">{p.description}</div>
              </button>
            );
          })}
        </div>

        {/* Custom Saved Mixes if any */}
        {customMixes.length > 0 && (
          <div className="pt-3 border-t border-ink-800/80 space-y-2">
            <span className="text-xs font-semibold text-ink-300">Your Saved Custom Mixes:</span>
            <div className="flex flex-wrap gap-2">
              {customMixes.map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => audioEngine.applyPreset(cm)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 text-xs text-ink-200 hover:border-focus hover:text-focus transition-colors"
                >
                  {cm.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 3. Multi-Track Mixer Board */}
      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink-100">Multi-Track Soundboard</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOUND_TRACKS.map((track) => {
            const state = trackStates[track.id];
            const isTrackActive = state.enabled;
            return (
              <div
                key={track.id}
                className={cx(
                  'rounded-xl border p-4 space-y-3 transition-colors',
                  isTrackActive
                    ? 'border-focus/40 bg-ink-900 shadow-sm'
                    : 'border-ink-800/80 bg-ink-950/40 text-ink-400',
                )}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-ink-100">{track.label}</div>
                    <div className="text-[11px] text-ink-400">{track.description}</div>
                  </div>
                  <Chip active={isTrackActive} onClick={() => audioEngine.toggleTrack(track.id)}>
                    {isTrackActive ? 'Playing' : 'Add'}
                  </Chip>
                </div>

                {/* Track Volume Slider & Mute */}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!isTrackActive}
                    onClick={() => audioEngine.toggleTrackMute(track.id)}
                    className="p-1 text-ink-400 hover:text-ink-200 disabled:opacity-40 transition-colors"
                    title={state.muted ? 'Unmute track' : 'Mute track'}
                  >
                    {state.muted ? <VolumeX size={14} className="text-rose-400" /> : <Volume2 size={14} />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    disabled={!isTrackActive}
                    value={state.muted ? 0 : state.volume}
                    onChange={(e) => audioEngine.setTrackVolume(track.id, parseFloat(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-focus bg-ink-800 rounded disabled:opacity-40"
                    title={`Volume: ${Math.round(state.volume * 100)}%`}
                  />
                  <span className="text-[11px] font-mono text-ink-400 tabular-nums w-8 text-right">
                    {state.muted ? '0%' : `${Math.round(state.volume * 100)}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Save Mix Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="font-serif text-xl text-ink-100">Save Custom Ambient Mix</h3>
            <p className="text-xs text-ink-400">
              Save your current mix of {activeTracks.length} active tracks and volume levels to easily restore later.
            </p>
            <input
              type="text"
              value={customMixName}
              onChange={(e) => setCustomMixName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveMix()}
              placeholder="e.g. My Coding Sanctuary"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-sm text-ink-100 focus:border-focus focus:outline-none"
            />
            {savedSuccess && (
              <div className="flex items-center gap-1.5 text-xs text-focus">
                <Check size={14} /> Mix saved successfully!
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSaveModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSaveMix} disabled={!customMixName.trim()}>
                Save Preset
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
