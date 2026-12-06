import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Edit2,
  Headphones,
  Info,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Sliders,
  Square,
  Star,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AUDIO_LICENSE_INFO,
  MIX_PRESETS,
  SOUND_TRACKS,
  audioEngine,
  type AudioCategory,
  type SoundTrackDef,
} from '../../services/audio';
import { AudioVisualizer } from './AudioVisualizer';
import { Badge, Button, Card, Chip, Modal, Select, Toggle, cx } from '../ui/primitives';

type QuickFilter = 'all' | 'featured' | 'favorites' | 'recent' | 'most-used' | 'new' | 'sleep';

const CATEGORY_LABEL: Record<'all' | AudioCategory, string> = {
  all: 'All Sounds',
  nature: 'Nature',
  music: 'Focus Music',
  noise: 'Noise',
  relaxation: 'Meditation & Sleep',
};

export function AmbientPlayer({ compact = false }: { compact?: boolean }) {
  const [, setTick] = useState(0);
  const [category, setCategory] = useState<'all' | AudioCategory>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [search, setSearch] = useState('');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [customMixName, setCustomMixName] = useState('');
  const [editingMixId, setEditingMixId] = useState<string | null>(null);
  const [editingMixName, setEditingMixName] = useState('');
  const [showTimerPrefs, setShowTimerPrefs] = useState(false);

  useEffect(() => {
    return audioEngine.subscribe(() => setTick((t) => t + 1));
  }, []);

  const isPlaying = audioEngine.isPlaying();
  const isPaused = audioEngine.isPlaybackPaused();
  const isMuted = audioEngine.isMasterMuted();
  const isLooping = audioEngine.isLooping();
  const masterVolume = audioEngine.getMasterVolume();
  const activeTracks = audioEngine.getActiveTracks();
  const trackStates = audioEngine.getTrackStates();
  const activePresetId = audioEngine.getActivePresetId();
  const customMixes = audioEngine.getCustomMixes();
  const favorites = audioEngine.getFavorites();
  const recentTracks = audioEngine.getRecentTracks();
  const mostUsedTracks = audioEngine.getMostUsedTracks();
  const timerPrefs = audioEngine.getTimerPrefs();

  const allPresets = useMemo(() => [...MIX_PRESETS, ...customMixes], [customMixes]);
  const activePreset = allPresets.find((p) => p.id === activePresetId) ?? null;

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const favSet = new Set(favorites);
    const recentSet = new Set(recentTracks);
    const mostSet = new Set(mostUsedTracks);

    let list = SOUND_TRACKS.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (q && !t.label.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
        return false;
      }
      if (quickFilter === 'featured' && !t.featured) return false;
      if (quickFilter === 'favorites' && !favSet.has(t.id)) return false;
      if (quickFilter === 'recent' && !recentSet.has(t.id)) return false;
      if (quickFilter === 'most-used' && !mostSet.has(t.id)) return false;
      if (quickFilter === 'new' && !t.isNew) return false;
      if (quickFilter === 'sleep' && !t.sleepFriendly) return false;
      return true;
    });

    if (quickFilter === 'recent') {
      list = [...list].sort((a, b) => recentTracks.indexOf(a.id) - recentTracks.indexOf(b.id));
    } else if (quickFilter === 'most-used') {
      list = [...list].sort((a, b) => mostUsedTracks.indexOf(a.id) - mostUsedTracks.indexOf(b.id));
    }

    return list;
  }, [category, quickFilter, search, favorites, recentTracks, mostUsedTracks]);

  const handleSkipPreset = (dir: -1 | 1) => {
    const idx = allPresets.findIndex((p) => p.id === activePresetId);
    const nextIdx =
      idx === -1 ? 0 : (idx + dir + allPresets.length) % allPresets.length;
    audioEngine.applyPreset(allPresets[nextIdx]);
  };

  const handleSaveMix = () => {
    if (!customMixName.trim()) return;
    audioEngine.saveCustomMix(customMixName);
    setCustomMixName('');
    setSaveModalOpen(false);
  };

  const categoryTone = (cat: AudioCategory) => {
    if (cat === 'music') return 'lavender' as const;
    if (cat === 'relaxation') return 'sage' as const;
    return 'teal' as const;
  };

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Headphones size={14} className={isPlaying ? 'text-[var(--teal-muted)]' : 'text-ink-400'} />
            <span className="text-xs font-medium text-ink-200">
              {isPlaying
                ? `${activeTracks.length} active sound${activeTracks.length === 1 ? '' : 's'}`
                : isPaused
                  ? 'Audio paused'
                  : 'Ambient sound mixer'}
            </span>
          </div>
          {activeTracks.length > 0 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => (isPaused ? audioEngine.resumeAll() : audioEngine.pauseAll())}
                className="rounded p-1 text-ink-400 hover:text-[var(--foreground)] transition-colors"
                title={isPaused ? 'Resume audio' : 'Pause audio'}
              >
                {isPaused ? <Play size={13} /> : <Pause size={13} />}
              </button>
              <button
                type="button"
                onClick={() => audioEngine.stopAll()}
                className="rounded p-1 text-ink-400 hover:text-rose-400 transition-colors"
                title="Stop all sounds"
              >
                <Square size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => audioEngine.applyPreset(MIX_PRESETS[0])}
              className="rounded p-1 text-ink-400 hover:text-[var(--teal-muted)] transition-colors"
              title="Play Deep Work preset"
            >
              <Play size={13} />
            </button>
          )}
        </div>

        {isPlaying && <AudioVisualizer compact={true} height={20} barCount={14} />}

        <div className="flex flex-wrap gap-1">
          {MIX_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => audioEngine.applyPreset(p)}
              className={cx(
                'rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors',
                activePresetId === p.id
                  ? 'border border-[var(--teal-muted-border)] bg-[var(--teal-muted-soft)] text-[var(--teal-muted)]'
                  : 'border border-ink-800 bg-ink-900 text-ink-400 hover:text-ink-200',
              )}
            >
              {p.name}
            </button>
          ))}
        </div>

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
            className="h-1.5 w-full cursor-pointer accent-[var(--teal-muted)] bg-ink-800 rounded"
          />
        </div>
      </div>
    );
  }

  const activeTrackDefs: SoundTrackDef[] = activeTracks
    .map((id) => SOUND_TRACKS.find((t) => t.id === id))
    .filter((x): x is SoundTrackDef => Boolean(x));

  const nowPlayingTitle = activePreset
    ? activePreset.name
    : activeTrackDefs.length === 1
      ? activeTrackDefs[0].label
      : activeTrackDefs.length > 1
        ? `${activeTrackDefs.length}-Layer Custom Mix`
        : 'Audio Studio Ready';

  const nowPlayingDesc = activePreset
    ? activePreset.description
    : activeTrackDefs.length === 1
      ? activeTrackDefs[0].description
      : activeTrackDefs.length > 1
        ? activeTrackDefs.map((t) => t.label).join(' + ')
        : 'Select a curated preset or layer any combination of 45 procedural sounds & music tracks.';

  return (
    <div data-page="audio" className="space-y-6 animate-fade-in">
      {/* 1. Studio Player Header & Transport */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Headphones size={18} className="text-[var(--teal-muted)]" />
              <h2 className="font-serif text-2xl text-[var(--foreground)]">{nowPlayingTitle}</h2>
              <Badge tone={isPlaying ? 'teal' : isPaused ? 'amber' : 'neutral'}>
                {isMuted
                  ? 'Muted'
                  : isPaused
                    ? 'Paused'
                    : isPlaying
                      ? `${activeTracks.length} Active Layer${activeTracks.length === 1 ? '' : 's'}`
                      : 'Stopped'}
              </Badge>
              <Badge tone="sage">Offline Ready</Badge>
            </div>
            <p className="text-xs text-[var(--muted-foreground)] max-w-2xl">{nowPlayingDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => handleSkipPreset(-1)}
              title="Previous preset"
              aria-label="Previous preset"
            >
              <SkipBack size={14} />
            </Button>

            {activeTracks.length > 0 ? (
              <Button
                variant="gold"
                size="sm"
                onClick={() => (isPaused ? audioEngine.resumeAll() : audioEngine.pauseAll())}
              >
                {isPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </Button>
            ) : (
              <Button
                variant="gold"
                size="sm"
                onClick={() => audioEngine.applyPreset(MIX_PRESETS[0])}
              >
                <Play size={13} fill="currentColor" /> Start Studio
              </Button>
            )}

            <Button
              variant="secondary"
              size="icon"
              onClick={() => handleSkipPreset(1)}
              title="Next preset"
              aria-label="Next preset"
            >
              <SkipForward size={14} />
            </Button>

            <Button
              variant={isLooping ? 'accent' : 'secondary'}
              size="icon"
              onClick={() => audioEngine.toggleLooping()}
              title={isLooping ? 'Continuous loop enabled' : 'Loop disabled'}
              aria-label="Toggle continuous loop"
            >
              <Repeat size={14} />
            </Button>

            {activeTracks.length > 0 && (
              <Button variant="destructive" size="sm" onClick={() => audioEngine.stopAll()}>
                <Square size={12} /> Stop All
              </Button>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 w-36">
              <button
                type="button"
                onClick={() => audioEngine.toggleMasterMute()}
                aria-label={isMuted ? 'Unmute master audio' : 'Mute master audio'}
                className="text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {isMuted || masterVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                aria-label="Master Volume"
                value={isMuted ? 0 : masterVolume}
                onChange={(e) => audioEngine.setMasterVolume(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[var(--teal-muted)] rounded"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--border)]">
          <AudioVisualizer compact={false} height={36} barCount={28} />
        </div>
      </Card>

      {/* 2. Active Sound Layers Mixer */}
      {activeTrackDefs.length > 0 && (
        <Card className="p-5 space-y-3 border-[var(--teal-muted-border)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--teal-muted)]">
              <Sliders size={14} /> Active Sound Layers ({activeTrackDefs.length})
            </div>
            <Button variant="secondary" size="sm" onClick={() => setSaveModalOpen(true)}>
              <BookmarkPlus size={13} /> Save Mix
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeTrackDefs.map((t) => {
              const st = trackStates[t.id];
              return (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--foreground)] truncate">{t.label}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => audioEngine.toggleTrackMute(t.id)}
                        className="p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                        title={st.muted ? 'Unmute layer' : 'Mute layer'}
                      >
                        {st.muted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => audioEngine.stopTrack(t.id)}
                        className="p-1 text-[var(--muted)] hover:text-rose-400"
                        title="Remove layer"
                        aria-label={`Remove ${t.label}`}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={st.muted ? 0 : st.volume}
                      onChange={(e) => audioEngine.setTrackVolume(t.id, parseFloat(e.target.value))}
                      aria-label={`${t.label} volume`}
                      className="h-1.5 w-full cursor-pointer accent-[var(--teal-muted)] rounded"
                    />
                    <span className="w-8 text-right font-mono text-[11px] text-[var(--muted)]">
                      {st.muted ? '0%' : `${Math.round(st.volume * 100)}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 3. Curated Presets, Custom Mixes & Timer Integration */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
            <Sliders size={15} className="text-[var(--gold)]" /> Curated Environments ({MIX_PRESETS.length})
          </div>
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => setShowTimerPrefs((v) => !v)}
          >
            <Timer size={13} /> Timer Audio Sync
          </Button>
        </div>

        {showTimerPrefs && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4 space-y-3 text-xs animate-fade-in">
            <div className="font-semibold text-[var(--foreground)]">Smart Focus Timer Integration</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <span>Auto-start on focus</span>
                <Toggle
                  checked={timerPrefs.autoStartWithFocus}
                  onChange={(v) => audioEngine.updateTimerPrefs({ autoStartWithFocus: v })}
                  label="Auto-start audio with focus session"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <span>Play during breaks</span>
                <Toggle
                  checked={timerPrefs.playDuringBreaks}
                  onChange={(v) => audioEngine.updateTimerPrefs({ playDuringBreaks: v })}
                  label="Keep audio playing during breaks"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <span>Stop on session end</span>
                <Toggle
                  checked={timerPrefs.stopWhenSessionEnds}
                  onChange={(v) => audioEngine.updateTimerPrefs({ stopWhenSessionEnds: v })}
                  label="Stop audio when session ends"
                />
              </div>
              <Select
                value={timerPrefs.preferredPresetId}
                onChange={(e) => audioEngine.updateTimerPrefs({ preferredPresetId: e.target.value })}
                aria-label="Preferred focus mix preset"
              >
                {allPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    Focus Mix: {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {MIX_PRESETS.map((p) => {
            const isSelected = activePresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => audioEngine.applyPreset(p)}
                className={cx(
                  'rounded-xl border p-3 text-left transition-all',
                  isSelected
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)]',
                )}
              >
                <div className="font-semibold text-xs text-[var(--foreground)]">{p.name}</div>
                <div className="mt-1 text-[10px] text-[var(--muted)] line-clamp-2">{p.description}</div>
              </button>
            );
          })}
        </div>

        {customMixes.length > 0 && (
          <div className="pt-3 border-t border-[var(--border)] space-y-2">
            <div className="text-xs font-semibold text-[var(--foreground-secondary)]">Your Custom Mixes</div>
            <div className="flex flex-wrap gap-2">
              {customMixes.map((cm) => (
                <div
                  key={cm.id}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs',
                    activePresetId === cm.id
                      ? 'border-[var(--gold-border)] bg-[var(--gold-soft)]'
                      : 'border-[var(--border)] bg-[var(--background-secondary)]',
                  )}
                >
                  {editingMixId === cm.id ? (
                    <>
                      <input
                        type="text"
                        value={editingMixName}
                        onChange={(e) => setEditingMixName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            audioEngine.renameCustomMix(cm.id, editingMixName);
                            setEditingMixId(null);
                          }
                        }}
                        className="w-28 rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.renameCustomMix(cm.id, editingMixName);
                          setEditingMixId(null);
                        }}
                        className="text-[var(--sage)]"
                      >
                        <Check size={12} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => audioEngine.applyPreset(cm)}
                        className="font-medium text-[var(--foreground)] hover:text-[var(--gold)]"
                      >
                        {cm.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMixId(cm.id);
                          setEditingMixName(cm.name);
                        }}
                        aria-label={`Rename ${cm.name}`}
                        className="text-[var(--muted)] hover:text-[var(--foreground)]"
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => audioEngine.deleteCustomMix(cm.id)}
                        aria-label={`Delete ${cm.name}`}
                        className="text-[var(--muted)] hover:text-rose-400"
                      >
                        <Trash2 size={11} />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 4. Audio Library Browser (45 Procedural Tracks) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'nature', 'music', 'noise', 'relaxation'] as const).map((cat) => (
              <Chip
                key={cat}
                active={category === cat}
                tone="gold"
                onClick={() => setCategory(cat)}
              >
                {CATEGORY_LABEL[cat]}
              </Chip>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 45 sounds & music..."
              aria-label="Search audio library"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 text-xs text-[var(--foreground)] focus:border-[var(--teal-muted)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${SOUND_TRACKS.length})` },
              { id: 'featured', label: 'Featured' },
              { id: 'favorites', label: `Favorites (${favorites.length})` },
              { id: 'recent', label: `Recent (${recentTracks.length})` },
              { id: 'most-used', label: 'Most Used' },
              { id: 'new', label: 'Recently Added' },
              { id: 'sleep', label: 'Sleep' },
            ] as const
          ).map((qf) => (
            <Chip key={qf.id} active={quickFilter === qf.id} onClick={() => setQuickFilter(qf.id)}>
              {qf.label}
            </Chip>
          ))}
        </div>

        {filteredTracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] py-8 text-center text-xs text-[var(--muted)]">
            No sounds match this filter. Try another category or clear your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredTracks.map((track) => {
              const state = trackStates[track.id];
              const active = state.enabled;
              const fav = audioEngine.isFavorite(track.id);
              return (
                <div
                  key={track.id}
                  className={cx(
                    'rounded-xl border p-4 space-y-3 transition-colors',
                    active
                      ? 'border-[var(--gold-border)] bg-[var(--background-secondary)]'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-[var(--foreground)] truncate">
                          {track.label}
                        </span>
                        <Badge tone={categoryTone(track.category)}>{track.category}</Badge>
                      </div>
                      <div className="text-[11px] text-[var(--muted)] mt-0.5 line-clamp-2">
                        {track.description}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--muted)] mt-1">
                        {track.durationLabel} &middot; Offline Web Audio
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => audioEngine.toggleFavorite(track.id)}
                        aria-label={fav ? `Remove ${track.label} from favorites` : `Favorite ${track.label}`}
                        className={cx(
                          'rounded-lg p-1.5 transition-colors',
                          fav ? 'text-[var(--gold)]' : 'text-[var(--muted)] hover:text-[var(--foreground)]',
                        )}
                      >
                        <Star size={14} fill={fav ? 'currentColor' : 'none'} />
                      </button>
                      <Button
                        variant={active ? 'gold' : 'secondary'}
                        size="sm"
                        onClick={() => audioEngine.toggleTrack(track.id)}
                      >
                        {active ? 'Active' : 'Add'}
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={!active}
                      onClick={() => audioEngine.toggleTrackMute(track.id)}
                      className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
                      title={state.muted ? 'Unmute track' : 'Mute track'}
                    >
                      {state.muted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      disabled={!active}
                      value={state.muted ? 0 : state.volume}
                      onChange={(e) => audioEngine.setTrackVolume(track.id, parseFloat(e.target.value))}
                      aria-label={`${track.label} volume`}
                      className="h-1.5 w-full cursor-pointer accent-[var(--teal-muted)] rounded disabled:opacity-40"
                    />
                    <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums w-8 text-right">
                      {state.muted ? '0%' : `${Math.round(state.volume * 100)}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 5. Audio Source & License Attribution */}
      <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[11px] text-[var(--muted)]">
        <Info size={14} className="shrink-0 text-[var(--teal-muted)]" />
        <span>
          <strong>Audio License &amp; Source:</strong> {AUDIO_LICENSE_INFO.provider} &middot;{' '}
          {AUDIO_LICENSE_INFO.license}. {AUDIO_LICENSE_INFO.attribution}
        </span>
      </div>

      {/* Save Custom Mix Modal */}
      <Modal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title="Save Custom Audio Mix"
        description={`Save your current ${activeTracks.length}-layer mix and volume levels.`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setSaveModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" onClick={handleSaveMix} disabled={!customMixName.trim()}>
              Save Preset
            </Button>
          </>
        }
      >
        <input
          type="text"
          value={customMixName}
          onChange={(e) => setCustomMixName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSaveMix()}
          placeholder="e.g. Rainy Deep Coding"
          className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--gold)] focus:outline-none"
          autoFocus
        />
      </Modal>
    </div>
  );
}
