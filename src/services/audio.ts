// FocusFlow Web Audio API Studio Engine (100% Procedural, Offline-Ready, Zero External Copyrighted Assets)

export type AudioCategory = 'nature' | 'music' | 'noise' | 'relaxation';

export type SoundTrackId =
  // A. Nature & Environment (14)
  | 'rain'
  | 'heavy-rain'
  | 'rain-window'
  | 'thunderstorm'
  | 'waves'
  | 'river'
  | 'waterfall'
  | 'forest'
  | 'birds'
  | 'wind'
  | 'fireplace'
  | 'crickets'
  | 'morning-nature'
  | 'mountain'
  // B. Focus & Instrumental Music (12)
  | 'lofi-beats'
  | 'soft-piano'
  | 'classical-inst'
  | 'ambient-piano'
  | 'cinematic-ambient'
  | 'minimal-electronic'
  | 'deep-focus-synth'
  | 'calm-guitar'
  | 'slow-jazz'
  | 'atmospheric-scapes'
  | 'meditation-music'
  | 'space-ambient'
  // C. Noise & Productivity (11)
  | 'white'
  | 'pink'
  | 'brown'
  | 'fan'
  | 'ac'
  | 'library'
  | 'coffee-shop'
  | 'office'
  | 'keyboard'
  | 'train'
  | 'airplane'
  // D. Relaxation & Meditation (8)
  | 'singing-bowl'
  | 'meditation-bells'
  | 'soft-chimes'
  | 'bowl-soundscapes'
  | 'breathing-ambience'
  | 'relaxation-drones'
  | 'sleep-ambience'
  | 'binaural';

export interface SoundTrackDef {
  id: SoundTrackId;
  label: string;
  category: AudioCategory;
  description: string;
  durationLabel: string;
  defaultVolume: number;
  featured?: boolean;
  isNew?: boolean;
  sleepFriendly?: boolean;
  sourceLicense: string;
}

export const AUDIO_LICENSE_INFO = {
  provider: 'FocusFlow Procedural Web Audio Synthesizer',
  license: 'Original Procedural Synthesis (MIT / Project-Owned)',
  attribution: 'Generated in real time using the browser Web Audio API. Zero external copyrighted recordings.',
};

export const SOUND_TRACKS: SoundTrackDef[] = [
  // A. Nature & Environment
  { id: 'rain', label: 'Gentle Rain', category: 'nature', description: 'Steady precipitation with soft organic droplets', durationLabel: 'Continuous', defaultVolume: 0.6, featured: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'heavy-rain', label: 'Heavy Rain', category: 'nature', description: 'Dense downpour with warm low-mid body', durationLabel: 'Continuous', defaultVolume: 0.55, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'rain-window', label: 'Rain on Window', category: 'nature', description: 'Muffled indoor rain with delicate glass taps', durationLabel: 'Continuous', defaultVolume: 0.55, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'thunderstorm', label: 'Thunderstorm', category: 'nature', description: 'Rolling distant thunder over steady rainfall', durationLabel: 'Continuous', defaultVolume: 0.5, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'waves', label: 'Ocean Waves', category: 'nature', description: 'Rhythmic coastal surf cadence for deep flow', durationLabel: 'Continuous', defaultVolume: 0.5, featured: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'river', label: 'Flowing River', category: 'nature', description: 'Continuous babbling stream over smooth stones', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'waterfall', label: 'Waterfall', category: 'nature', description: 'Full-spectrum cascading water rush', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'forest', label: 'Forest Ambience', category: 'nature', description: 'Soft woodland canopy breeze and foliage rustle', durationLabel: 'Continuous', defaultVolume: 0.5, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'birds', label: 'Birds Singing', category: 'nature', description: 'Gentle woodland chirps over light foliage air', durationLabel: 'Continuous', defaultVolume: 0.35, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'wind', label: 'Gentle Wind', category: 'nature', description: 'Slowly sweeping open-air breeze', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'fireplace', label: 'Fireplace Crackling', category: 'nature', description: 'Warm hearth rumble with crisp ember crackles', durationLabel: 'Continuous', defaultVolume: 0.5, featured: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'crickets', label: 'Night Crickets', category: 'nature', description: 'Calm evening air with rhythmic cricket chorus', durationLabel: 'Continuous', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'morning-nature', label: 'Morning Nature', category: 'nature', description: 'Crisp dawn breeze and early songbird motifs', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'mountain', label: 'Mountain Atmosphere', category: 'nature', description: 'High-altitude open wind and resonant stillness', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },

  // B. Focus & Instrumental Music
  { id: 'lofi-beats', label: 'Lo-fi Beats', category: 'music', description: 'Warm electric chords with muted 72 BPM pulse', durationLabel: 'Generative Loop', defaultVolume: 0.5, featured: true, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'soft-piano', label: 'Soft Piano', category: 'music', description: 'Gentle felt-piano voicings for calm concentration', durationLabel: 'Generative Loop', defaultVolume: 0.5, featured: true, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'classical-inst', label: 'Classical Instrumental', category: 'music', description: 'Warm chamber arpeggios in balanced harmony', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'ambient-piano', label: 'Ambient Piano', category: 'music', description: 'Spacious slow piano notes with long decay', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'cinematic-ambient', label: 'Cinematic Ambient', category: 'music', description: 'Expansive fifths pad with slow filter movement', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'minimal-electronic', label: 'Minimal Electronic', category: 'music', description: 'Clean subtle pulse with soft melodic plucks', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'deep-focus-synth', label: 'Deep Focus Synth', category: 'music', description: 'Warm analog-style low-pass harmonic pad', durationLabel: 'Generative Loop', defaultVolume: 0.45, featured: true, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'calm-guitar', label: 'Calm Guitar', category: 'music', description: 'Soft plucked acoustic chord progressions', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'slow-jazz', label: 'Slow Instrumental Jazz', category: 'music', description: 'Warm Rhodes ii–V–I seventh chord voicings', durationLabel: 'Generative Loop', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'atmospheric-scapes', label: 'Atmospheric Soundscapes', category: 'music', description: 'Evolving shimmer textures for deep immersion', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'meditation-music', label: 'Meditation Music', category: 'music', description: 'Grounding harmonic fifths for mindful focus', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'space-ambient', label: 'Space Ambient', category: 'music', description: 'Deep cosmic sub drone and celestial overtones', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },

  // C. Noise & Productivity
  { id: 'white', label: 'White Noise', category: 'noise', description: 'Full-spectrum neutral acoustic masking', durationLabel: 'Continuous', defaultVolume: 0.35, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'pink', label: 'Pink Noise', category: 'noise', description: 'Balanced 1/f acoustic masking curve', durationLabel: 'Continuous', defaultVolume: 0.4, featured: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'brown', label: 'Brown Noise', category: 'noise', description: 'Deep low-frequency warm acoustic buffer', durationLabel: 'Continuous', defaultVolume: 0.45, featured: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'fan', label: 'Fan Noise', category: 'noise', description: 'Steady bedroom/desk fan airflow whir', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'ac', label: 'Air Conditioner', category: 'noise', description: 'Smooth HVAC hum with steady cool air', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'library', label: 'Library Atmosphere', category: 'noise', description: 'Quiet study hall tone with subtle page turns', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'coffee-shop', label: 'Coffee Shop Ambience', category: 'noise', description: 'Warm cafe room murmur and gentle cup clinks', durationLabel: 'Continuous', defaultVolume: 0.5, featured: true, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'office', label: 'Office Background', category: 'noise', description: 'Soft workspace room tone and gentle air hum', durationLabel: 'Continuous', defaultVolume: 0.4, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'keyboard', label: 'Keyboard Typing', category: 'noise', description: 'Soft rhythmic mechanical typing cadence', durationLabel: 'Continuous', defaultVolume: 0.4, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'train', label: 'Train Ambience', category: 'noise', description: 'Low rail cabin rumble and rhythmic track clack', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'airplane', label: 'Airplane Cabin', category: 'noise', description: 'Steady pressurized cabin drone for masking', durationLabel: 'Continuous', defaultVolume: 0.45, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },

  // D. Relaxation & Meditation
  { id: 'singing-bowl', label: 'Tibetan Singing Bowl', category: 'relaxation', description: 'Resonant harmonic bronze bowl partials', durationLabel: 'Generative Loop', defaultVolume: 0.4, featured: true, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'meditation-bells', label: 'Meditation Bells', category: 'relaxation', description: 'Periodic warm bell strikes with gentle decay', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'soft-chimes', label: 'Soft Chimes', category: 'relaxation', description: 'Delicate pentatonic chime clusters', durationLabel: 'Generative Loop', defaultVolume: 0.35, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'bowl-soundscapes', label: 'Singing Bowl Soundscape', category: 'relaxation', description: 'Layered resonant bowls over a calm drone', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'breathing-ambience', label: 'Breathing Relaxation', category: 'relaxation', description: '4-4-4-4 guided inhale/exhale harmonic swell', durationLabel: 'Generative Loop', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'relaxation-drones', label: 'Deep Relaxation Drones', category: 'relaxation', description: 'Warm grounding 64Hz/96Hz/128Hz harmonic drone', durationLabel: 'Continuous', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'sleep-ambience', label: 'Gentle Sleep Ambience', category: 'relaxation', description: 'Ultra-soft low-passed warm lullaby pad', durationLabel: 'Continuous', defaultVolume: 0.4, isNew: true, sleepFriendly: true, sourceLicense: AUDIO_LICENSE_INFO.license },
  { id: 'binaural', label: '40Hz Gamma Beats', category: 'relaxation', description: '200Hz/240Hz binaural cognitive carrier', durationLabel: 'Continuous', defaultVolume: 0.35, sourceLicense: AUDIO_LICENSE_INFO.license },
];

export interface TrackState {
  enabled: boolean;
  volume: number;
  muted: boolean;
}

export interface MixPreset {
  id: string;
  name: string;
  description: string;
  tracks: Partial<Record<SoundTrackId, number>>;
  isCustom?: boolean;
}

export interface AudioTimerPrefs {
  autoStartWithFocus: boolean;
  playDuringBreaks: boolean;
  stopWhenSessionEnds: boolean;
  preferredPresetId: string;
}

export const MIX_PRESETS: MixPreset[] = [
  { id: 'deep-work', name: 'Deep Work', description: 'Deep focus synth grounded by warm brown noise', tracks: { 'deep-focus-synth': 0.5, brown: 0.4 } },
  { id: 'rainy-study', name: 'Rainy Study', description: 'Gentle rain and soft piano for focused study', tracks: { rain: 0.65, 'soft-piano': 0.4 } },
  { id: 'coffee-shop', name: 'Coffee Shop', description: 'Cafe room murmur paired with warm lo-fi beats', tracks: { 'coffee-shop': 0.55, 'lofi-beats': 0.45 } },
  { id: 'forest-focus', name: 'Forest Focus', description: 'Woodland canopy breeze and distant birdsong', tracks: { forest: 0.6, birds: 0.35 } },
  { id: 'night-coding', name: 'Night Coding', description: 'Brown noise, rain on window, and minimal synth', tracks: { brown: 0.5, 'rain-window': 0.4, 'minimal-electronic': 0.3 } },
  { id: 'calm-reading', name: 'Calm Reading', description: 'Fireplace crackling with gentle acoustic guitar', tracks: { fireplace: 0.55, 'calm-guitar': 0.4 } },
  { id: 'creative-flow', name: 'Creative Flow', description: 'Slow instrumental jazz over soft rain', tracks: { 'slow-jazz': 0.5, rain: 0.35 } },
  { id: 'meditation', name: 'Meditation', description: 'Tibetan singing bowl and breathing ambience', tracks: { 'singing-bowl': 0.45, 'breathing-ambience': 0.4 } },
  { id: 'relaxation', name: 'Relaxation', description: 'Ocean waves and gentle sleep ambience', tracks: { waves: 0.55, 'sleep-ambience': 0.4 } },
];

const PREFS_KEY = 'focusflow_audio_prefs';
const CUSTOM_MIXES_KEY = 'focusflow_custom_mixes';
const FAVORITES_KEY = 'focusflow_audio_favorites';
const HISTORY_KEY = 'focusflow_audio_history';
const TIMER_PREFS_KEY = 'focusflow_audio_timer_prefs';

interface ActiveTrackInstance {
  gainNode: GainNode;
  cleanup: () => void;
}

class MultiTrackAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;

  private activeTracks: Map<SoundTrackId, ActiveTrackInstance> = new Map();
  private trackStates: Record<SoundTrackId, TrackState>;
  private masterVolume = 0.7;
  private isMuted = false;
  private isPaused = false;
  private looping = true;
  private activePresetId: string | null = null;
  private customMixes: MixPreset[] = [];
  private favorites: Set<SoundTrackId> = new Set();
  private recentTracks: SoundTrackId[] = [];
  private playCounts: Partial<Record<SoundTrackId, number>> = {};
  private timerPrefs: AudioTimerPrefs = {
    autoStartWithFocus: false,
    playDuringBreaks: false,
    stopWhenSessionEnds: true,
    preferredPresetId: 'deep-work',
  };
  private listeners: (() => void)[] = [];

  constructor() {
    const initialStates = {} as Record<SoundTrackId, TrackState>;
    for (const t of SOUND_TRACKS) {
      initialStates[t.id] = { enabled: false, volume: t.defaultVolume, muted: false };
    }
    this.trackStates = initialStates;
    this.restoreCustomMixes();
    this.restoreMasterPrefs();
    this.restoreFavorites();
    this.restoreHistory();
    this.restoreTimerPrefs();
  }

  private restoreMasterPrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { masterVolume?: number; isMuted?: boolean; looping?: boolean };
      if (typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)) {
        this.masterVolume = Math.max(0, Math.min(1, parsed.masterVolume));
      }
      if (typeof parsed.isMuted === 'boolean') this.isMuted = parsed.isMuted;
      if (typeof parsed.looping === 'boolean') this.looping = parsed.looping;
    } catch {
      /* noop */
    }
  }

  private persistMasterPrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ masterVolume: this.masterVolume, isMuted: this.isMuted, looping: this.looping }),
      );
    } catch {
      /* noop */
    }
  }

  private restoreFavorites() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.favorites = new Set(parsed.filter((id) => Boolean(this.trackStates[id as SoundTrackId])));
      }
    } catch {
      /* noop */
    }
  }

  private persistFavorites() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(this.favorites)));
    } catch {
      /* noop */
    }
  }

  private restoreHistory() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { recent?: SoundTrackId[]; counts?: Partial<Record<SoundTrackId, number>> };
      if (Array.isArray(parsed.recent)) this.recentTracks = parsed.recent.slice(0, 12);
      if (parsed.counts && typeof parsed.counts === 'object') this.playCounts = parsed.counts;
    } catch {
      /* noop */
    }
  }

  private recordPlay(id: SoundTrackId) {
    this.recentTracks = [id, ...this.recentTracks.filter((x) => x !== id)].slice(0, 12);
    this.playCounts[id] = (this.playCounts[id] || 0) + 1;
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({ recent: this.recentTracks, counts: this.playCounts }),
      );
    } catch {
      /* noop */
    }
  }

  private restoreTimerPrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(TIMER_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AudioTimerPrefs>;
      this.timerPrefs = { ...this.timerPrefs, ...parsed };
    } catch {
      /* noop */
    }
  }

  getTimerPrefs(): AudioTimerPrefs {
    return { ...this.timerPrefs };
  }

  updateTimerPrefs(patch: Partial<AudioTimerPrefs>) {
    this.timerPrefs = { ...this.timerPrefs, ...patch };
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(TIMER_PREFS_KEY, JSON.stringify(this.timerPrefs));
      } catch {
        /* noop */
      }
    }
    this.notify();
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-4, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(8, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.isMuted || this.isPaused ? 0 : this.masterVolume,
        this.ctx.currentTime,
      );

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended' && !this.isPaused) {
      void this.ctx.resume().catch(() => {
        /* browser autoplay restriction */
      });
    }

    return this.ctx;
  }

  getAnalyser(): AnalyserNode | null {
    if (!this.isPlaying()) return null;
    return this.analyser;
  }

  isPlaying(): boolean {
    return this.activeTracks.size > 0 && !this.isMuted && !this.isPaused && this.masterVolume > 0;
  }

  isPlaybackPaused(): boolean {
    return this.isPaused && this.activeTracks.size > 0;
  }

  isLooping(): boolean {
    return this.looping;
  }

  toggleLooping() {
    this.looping = !this.looping;
    this.persistMasterPrefs();
    this.notify();
  }

  pauseAll() {
    if (this.activeTracks.size === 0) return;
    this.isPaused = true;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  resumeAll() {
    if (this.activeTracks.size === 0) return;
    this.isPaused = false;
    const ctx = this.initContext();
    if (this.masterGain && ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, ctx.currentTime, 0.05);
    }
    this.notify();
  }

  getActiveTracks(): SoundTrackId[] {
    return Array.from(this.activeTracks.keys());
  }

  getTrackStates(): Record<SoundTrackId, TrackState> {
    return { ...this.trackStates };
  }

  getMasterVolume(): number {
    return this.masterVolume;
  }

  isMasterMuted(): boolean {
    return this.isMuted;
  }

  getActivePresetId(): string | null {
    return this.activePresetId;
  }

  getFavorites(): SoundTrackId[] {
    return Array.from(this.favorites);
  }

  isFavorite(id: SoundTrackId): boolean {
    return this.favorites.has(id);
  }

  toggleFavorite(id: SoundTrackId) {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
    } else {
      this.favorites.add(id);
    }
    this.persistFavorites();
    this.notify();
  }

  getRecentTracks(): SoundTrackId[] {
    return [...this.recentTracks];
  }

  getMostUsedTracks(): SoundTrackId[] {
    return (Object.entries(this.playCounts) as [SoundTrackId, number][])
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, 8);
  }

  setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterVolume > 0 && this.isMuted) this.isMuted = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted || this.isPaused ? 0 : this.masterVolume,
        this.ctx.currentTime,
        0.05,
      );
    }
    this.persistMasterPrefs();
    this.notify();
  }

  toggleMasterMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted || this.isPaused ? 0 : this.masterVolume,
        this.ctx.currentTime,
        0.05,
      );
    }
    this.persistMasterPrefs();
    this.notify();
  }

  setTrackVolume(id: SoundTrackId, vol: number) {
    const state = this.trackStates[id];
    if (!state) return;
    state.volume = Math.max(0, Math.min(1, vol));
    const active = this.activeTracks.get(id);
    if (active && this.ctx) {
      active.gainNode.gain.setTargetAtTime(state.muted ? 0 : state.volume, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  toggleTrackMute(id: SoundTrackId) {
    const state = this.trackStates[id];
    if (!state) return;
    state.muted = !state.muted;
    const active = this.activeTracks.get(id);
    if (active && this.ctx) {
      active.gainNode.gain.setTargetAtTime(state.muted ? 0 : state.volume, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  toggleTrack(id: SoundTrackId) {
    if (this.activeTracks.has(id)) {
      this.stopTrack(id);
    } else {
      this.startTrack(id);
    }
    this.activePresetId = null;
    this.notify();
  }

  startTrack(id: SoundTrackId) {
    if (this.activeTracks.has(id)) return;
    this.isPaused = false;
    this.trackStates[id].enabled = true;
    this.recordPlay(id);

    const ctx = this.initContext();
    if (!ctx || !this.masterGain) {
      this.activeTracks.set(id, { gainNode: null as unknown as GainNode, cleanup: () => {} });
      this.notify();
      return;
    }

    const trackGain = ctx.createGain();
    const targetVol = this.trackStates[id].muted ? 0 : this.trackStates[id].volume;
    trackGain.gain.setValueAtTime(0, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 0.8);
    trackGain.connect(this.masterGain);

    const cleanup = this.createTrackSynth(id, ctx, trackGain);
    this.activeTracks.set(id, { gainNode: trackGain, cleanup });
    this.notify();
  }

  stopTrack(id: SoundTrackId) {
    this.trackStates[id].enabled = false;
    const inst = this.activeTracks.get(id);
    if (inst) {
      if (this.ctx && inst.gainNode) {
        try {
          inst.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        } catch {
          /* noop */
        }
        setTimeout(() => {
          inst.cleanup();
          try {
            inst.gainNode.disconnect();
          } catch {
            /* noop */
          }
        }, 180);
      } else {
        inst.cleanup();
      }
      this.activeTracks.delete(id);
    }
    if (this.activeTracks.size === 0) this.isPaused = false;
    this.notify();
  }

  stopAll() {
    this.isPaused = false;
    for (const id of Array.from(this.activeTracks.keys())) {
      this.stopTrack(id);
    }
    this.activePresetId = null;
    this.notify();
  }

  applyPreset(preset: MixPreset) {
    this.isPaused = false;
    for (const id of Array.from(this.activeTracks.keys())) {
      this.stopTrack(id);
    }
    for (const [trackId, vol] of Object.entries(preset.tracks)) {
      const id = trackId as SoundTrackId;
      if (typeof vol === 'number' && this.trackStates[id]) {
        this.trackStates[id].volume = vol;
        this.trackStates[id].muted = false;
        this.startTrack(id);
      }
    }
    this.activePresetId = preset.id;
    this.notify();
  }

  applyPresetById(id: string) {
    const found = [...MIX_PRESETS, ...this.customMixes].find((p) => p.id === id);
    if (found) this.applyPreset(found);
  }

  saveCustomMix(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const tracks: Partial<Record<SoundTrackId, number>> = {};
    for (const id of this.activeTracks.keys()) {
      tracks[id] = this.trackStates[id].volume;
    }
    const newPreset: MixPreset = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      description: `Custom ${Object.keys(tracks).length}-layer mix`,
      tracks,
      isCustom: true,
    };
    this.customMixes = [newPreset, ...this.customMixes].slice(0, 12);
    this.persistCustomMixes();
    this.activePresetId = newPreset.id;
    this.notify();
  }

  renameCustomMix(id: string, nextName: string) {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    this.customMixes = this.customMixes.map((m) => (m.id === id ? { ...m, name: trimmed } : m));
    this.persistCustomMixes();
    this.notify();
  }

  deleteCustomMix(id: string) {
    this.customMixes = this.customMixes.filter((m) => m.id !== id);
    if (this.activePresetId === id) this.activePresetId = null;
    this.persistCustomMixes();
    this.notify();
  }

  getCustomMixes(): MixPreset[] {
    return [...this.customMixes];
  }

  private persistCustomMixes() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(CUSTOM_MIXES_KEY, JSON.stringify(this.customMixes));
    } catch {
      /* noop */
    }
  }

  private restoreCustomMixes() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(CUSTOM_MIXES_KEY);
      if (raw) this.customMixes = JSON.parse(raw);
    } catch {
      /* noop */
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  // ==================== PROCEDURAL SYNTHESIS ENGINE ====================

  private createTrackSynth(id: SoundTrackId, ctx: AudioContext, dest: AudioNode): () => void {
    switch (id) {
      // Nature & Environment
      case 'rain':
        return this.synthNoiseLayer(ctx, dest, 'pink', 'bandpass', 950, 0.7, 0.32, 0.12);
      case 'heavy-rain':
        return this.synthNoiseLayer(ctx, dest, 'pink', 'lowpass', 1800, 0.5, 0.45, 0.18);
      case 'rain-window':
        return this.synthNoiseLayer(ctx, dest, 'brown', 'lowpass', 650, 0.8, 0.4, 0.08);
      case 'thunderstorm':
        return this.synthThunderstorm(ctx, dest);
      case 'waves':
        return this.synthSweptNoise(ctx, dest, 'pink', 480, 0.1, 0.45);
      case 'river':
        return this.synthNoiseLayer(ctx, dest, 'pink', 'bandpass', 1400, 0.9, 0.28, 0.25);
      case 'waterfall':
        return this.synthNoiseLayer(ctx, dest, 'white', 'lowpass', 2200, 0.4, 0.24, 0.1);
      case 'forest':
        return this.synthSweptNoise(ctx, dest, 'pink', 750, 0.07, 0.3);
      case 'birds':
        return this.synthBirds(ctx, dest);
      case 'wind':
        return this.synthSweptNoise(ctx, dest, 'pink', 520, 0.08, 0.35);
      case 'fireplace':
        return this.synthFireplace(ctx, dest);
      case 'crickets':
        return this.synthCrickets(ctx, dest);
      case 'morning-nature':
        return this.synthBirds(ctx, dest, 1800);
      case 'mountain':
        return this.synthSweptNoise(ctx, dest, 'brown', 380, 0.06, 0.38);

      // Focus & Instrumental Music
      case 'lofi-beats':
        return this.synthChordProgression(ctx, dest, [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 349.23],
        ], 3200, 'triangle', true);
      case 'soft-piano':
        return this.synthChordProgression(ctx, dest, [
          [261.63, 329.63, 392.0],
          [246.94, 293.66, 392.0],
          [220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63],
        ], 3600, 'sine', false);
      case 'classical-inst':
        return this.synthArpeggio(ctx, dest, [261.63, 329.63, 392.0, 523.25, 392.0, 329.63], 700, 'triangle');
      case 'ambient-piano':
        return this.synthArpeggio(ctx, dest, [293.66, 349.23, 440.0, 523.25, 440.0], 1400, 'sine');
      case 'cinematic-ambient':
        return this.synthHarmonicDrone(ctx, dest, [130.81, 196.0, 261.63], 'sawtooth', 420);
      case 'minimal-electronic':
        return this.synthArpeggio(ctx, dest, [220.0, 261.63, 329.63, 440.0], 550, 'sine');
      case 'deep-focus-synth':
        return this.synthHarmonicDrone(ctx, dest, [110.0, 164.81, 220.0], 'triangle', 500);
      case 'calm-guitar':
        return this.synthArpeggio(ctx, dest, [196.0, 246.94, 293.66, 392.0, 293.66], 850, 'triangle');
      case 'slow-jazz':
        return this.synthChordProgression(ctx, dest, [
          [293.66, 349.23, 440.0, 523.25],
          [196.0, 246.94, 293.66, 349.23],
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
        ], 3800, 'sine', false);
      case 'atmospheric-scapes':
        return this.synthHarmonicDrone(ctx, dest, [146.83, 220.0, 293.66, 440.0], 'sine', 900);
      case 'meditation-music':
        return this.synthHarmonicDrone(ctx, dest, [136.1, 204.15, 272.2], 'sine', 600);
      case 'space-ambient':
        return this.synthHarmonicDrone(ctx, dest, [82.41, 123.47, 164.81], 'sine', 350);

      // Noise & Productivity
      case 'white':
        return this.synthNoiseLayer(ctx, dest, 'white', 'lowpass', 6500, 0.5, 0.16, 0);
      case 'pink':
        return this.synthNoiseLayer(ctx, dest, 'pink', 'lowpass', 4500, 0.5, 0.25, 0);
      case 'brown':
        return this.synthNoiseLayer(ctx, dest, 'brown', 'lowpass', 380, 0.7, 0.45, 0);
      case 'fan':
        return this.synthHumAndAir(ctx, dest, 95, 420);
      case 'ac':
        return this.synthHumAndAir(ctx, dest, 120, 680);
      case 'library':
        return this.synthNoiseLayer(ctx, dest, 'brown', 'bandpass', 320, 0.6, 0.18, 0.04);
      case 'coffee-shop':
        return this.synthNoiseLayer(ctx, dest, 'pink', 'bandpass', 620, 0.8, 0.34, 0.16);
      case 'office':
        return this.synthHumAndAir(ctx, dest, 110, 520);
      case 'keyboard':
        return this.synthKeyboard(ctx, dest);
      case 'train':
        return this.synthTrain(ctx, dest);
      case 'airplane':
        return this.synthHumAndAir(ctx, dest, 78, 280);

      // Relaxation & Meditation
      case 'singing-bowl':
        return this.synthSingingBowl(ctx, dest, 256, 3800);
      case 'meditation-bells':
        return this.synthSingingBowl(ctx, dest, 528, 5200);
      case 'soft-chimes':
        return this.synthArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], 1900, 'sine');
      case 'bowl-soundscapes':
        return this.synthSingingBowl(ctx, dest, 192, 4200);
      case 'breathing-ambience':
        return this.synthSweptNoise(ctx, dest, 'pink', 360, 0.0625, 0.35);
      case 'relaxation-drones':
        return this.synthHarmonicDrone(ctx, dest, [64.0, 96.0, 128.0], 'sine', 300);
      case 'sleep-ambience':
        return this.synthHarmonicDrone(ctx, dest, [98.0, 146.83], 'sine', 240);
      case 'binaural':
        return this.synthBinaural(ctx, dest);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'white' | 'pink' | 'brown', seconds = 4): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    if (kind === 'white') {
      for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
    } else if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = out[i];
        out[i] *= 3.2;
      }
    }
    return buffer;
  }

  private synthNoiseLayer(
    ctx: AudioContext,
    dest: AudioNode,
    kind: 'white' | 'pink' | 'brown',
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    level: number,
    lfoDepth = 0,
  ): () => void {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, kind, 4);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = level;

    let lfo: OscillatorNode | null = null;
    if (lfoDepth > 0) {
      lfo = ctx.createOscillator();
      lfo.frequency.value = 0.15;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = freq * lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start();

    return () => {
      try {
        src.stop();
        src.disconnect();
        lfo?.stop();
        lfo?.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthSweptNoise(
    ctx: AudioContext,
    dest: AudioNode,
    kind: 'pink' | 'brown',
    baseFreq: number,
    rateHz: number,
    level: number,
  ): () => void {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, kind, 5);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = baseFreq;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = rateHz;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = baseFreq * 0.55;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = level;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start();
    lfo.start();

    return () => {
      try {
        src.stop();
        lfo.stop();
        src.disconnect();
        lfo.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthThunderstorm(ctx: AudioContext, dest: AudioNode): () => void {
    const stopRain = this.synthNoiseLayer(ctx, dest, 'pink', 'lowpass', 1400, 0.6, 0.35, 0.15);
    let alive = true;
    let timer: number | null = null;

    const rumble = () => {
      if (!alive || !this.ctx) return;
      const delay = 6000 + Math.random() * 8000;
      timer = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        try {
          const src = this.ctx.createBufferSource();
          src.buffer = this.createNoiseBuffer(this.ctx, 'brown', 3);
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 110;
          const g = this.ctx.createGain();
          const t = this.ctx.currentTime;
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.35, t + 0.6);
          g.gain.exponentialRampToValueAtTime(0.001, t + 3.0);
          src.connect(filter);
          filter.connect(g);
          g.connect(dest);
          src.start(t);
          src.stop(t + 3.1);
        } catch {
          /* noop */
        }
        rumble();
      }, delay);
    };
    rumble();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      stopRain();
    };
  }

  private synthFireplace(ctx: AudioContext, dest: AudioNode): () => void {
    const stopHearth = this.synthNoiseLayer(ctx, dest, 'brown', 'lowpass', 260, 0.7, 0.3, 0.1);
    let alive = true;
    let timer: number | null = null;

    const crackle = () => {
      if (!alive || !this.ctx) return;
      timer = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const t = this.ctx.currentTime;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(900 + Math.random() * 2400, t);
          g.gain.setValueAtTime(0.08, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.04);
        } catch {
          /* noop */
        }
        crackle();
      }, 120 + Math.random() * 480);
    };
    crackle();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      stopHearth();
    };
  }

  private synthCrickets(ctx: AudioContext, dest: AudioNode): () => void {
    const stopNight = this.synthNoiseLayer(ctx, dest, 'brown', 'lowpass', 220, 0.5, 0.15, 0);
    let alive = true;
    let timer: number | null = null;

    const chirp = () => {
      if (!alive || !this.ctx) return;
      timer = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        try {
          const t = this.ctx.currentTime;
          for (let i = 0; i < 3; i++) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 4150 + Math.random() * 120;
            g.gain.setValueAtTime(0.001, t + i * 0.07);
            g.gain.linearRampToValueAtTime(0.05, t + i * 0.07 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.055);
            osc.connect(g);
            g.connect(dest);
            osc.start(t + i * 0.07);
            osc.stop(t + i * 0.07 + 0.06);
          }
        } catch {
          /* noop */
        }
        chirp();
      }, 900 + Math.random() * 1400);
    };
    chirp();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      stopNight();
    };
  }

  private synthHumAndAir(ctx: AudioContext, dest: AudioNode, humHz: number, airCutoff: number): () => void {
    const stopAir = this.synthNoiseLayer(ctx, dest, 'pink', 'lowpass', airCutoff, 0.6, 0.25, 0.03);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = humHz;
    const g = ctx.createGain();
    g.gain.value = 0.07;
    osc.connect(g);
    g.connect(dest);
    osc.start();

    return () => {
      stopAir();
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthKeyboard(_ctx: AudioContext, dest: AudioNode): () => void {
    let alive = true;
    let timer: number | null = null;
    const tick = () => {
      if (!alive || !this.ctx) return;
      timer = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const t = this.ctx.currentTime;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(450 + Math.random() * 350, t);
          osc.frequency.exponentialRampToValueAtTime(160, t + 0.025);
          g.gain.setValueAtTime(0.09, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.035);
        } catch {
          /* noop */
        }
        tick();
      }, 90 + Math.random() * 220);
    };
    tick();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }

  private synthTrain(ctx: AudioContext, dest: AudioNode): () => void {
    const stopRumble = this.synthNoiseLayer(ctx, dest, 'brown', 'lowpass', 220, 0.8, 0.35, 0.05);
    let alive = true;
    let timer: number | null = null;
    const clack = () => {
      if (!alive || !this.ctx) return;
      timer = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        try {
          const t = this.ctx.currentTime;
          [0, 0.16].forEach((offset) => {
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(110, t + offset);
            osc.frequency.exponentialRampToValueAtTime(55, t + offset + 0.06);
            g.gain.setValueAtTime(0.1, t + offset);
            g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.07);
            osc.connect(g);
            g.connect(dest);
            osc.start(t + offset);
            osc.stop(t + offset + 0.08);
          });
        } catch {
          /* noop */
        }
        clack();
      }, 1400);
    };
    clack();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      stopRumble();
    };
  }

  private synthHarmonicDrone(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    wave: OscillatorType,
    cutoff: number,
  ): () => void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.connect(dest);

    const oscs: OscillatorNode[] = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = f;
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 4;
      const g = ctx.createGain();
      g.gain.value = 0.08 / freqs.length;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    return () => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          /* noop */
        }
      });
      try {
        filter.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthChordProgression(
    ctx: AudioContext,
    dest: AudioNode,
    chords: number[][],
    intervalMs: number,
    wave: OscillatorType,
    withLofiBeat: boolean,
  ): () => void {
    let alive = true;
    let step = 0;
    let timer: number | null = null;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    filter.connect(dest);

    const playStep = () => {
      if (!alive || !this.ctx) return;
      const chord = chords[step % chords.length];
      step++;
      const t = this.ctx.currentTime;
      const durSec = intervalMs / 1000;

      chord.forEach((freq) => {
        if (!this.ctx) return;
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = wave;
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.05, t + 0.12);
          g.gain.exponentialRampToValueAtTime(0.001, t + durSec - 0.05);
          osc.connect(g);
          g.connect(filter);
          osc.start(t);
          osc.stop(t + durSec);
        } catch {
          /* noop */
        }
      });

      if (withLofiBeat) {
        [0, 0.83, 1.66, 2.5].forEach((offset) => {
          if (!this.ctx || offset >= durSec) return;
          try {
            const kick = this.ctx.createOscillator();
            const kg = this.ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(100, t + offset);
            kick.frequency.exponentialRampToValueAtTime(42, t + offset + 0.12);
            kg.gain.setValueAtTime(0.12, t + offset);
            kg.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.15);
            kick.connect(kg);
            kg.connect(dest);
            kick.start(t + offset);
            kick.stop(t + offset + 0.16);
          } catch {
            /* noop */
          }
        });
      }

      timer = window.setTimeout(playStep, intervalMs);
    };

    playStep();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      try {
        filter.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthArpeggio(
    ctx: AudioContext,
    dest: AudioNode,
    notes: number[],
    stepMs: number,
    wave: OscillatorType,
  ): () => void {
    let alive = true;
    let idx = 0;
    let timer: number | null = null;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1500;
    filter.connect(dest);

    const playNote = () => {
      if (!alive || !this.ctx) return;
      const freq = notes[idx % notes.length];
      idx++;
      try {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = this.ctx.currentTime;
        const durSec = Math.max(0.8, (stepMs / 1000) * 1.6);
        osc.type = wave;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + durSec);
        osc.connect(g);
        g.connect(filter);
        osc.start(t);
        osc.stop(t + durSec + 0.05);
      } catch {
        /* noop */
      }
      timer = window.setTimeout(playNote, stepMs);
    };

    playNote();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      try {
        filter.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthSingingBowl(_ctx: AudioContext, dest: AudioNode, baseFreq: number, intervalMs: number): () => void {
    let alive = true;
    let timer: number | null = null;

    const strike = () => {
      if (!alive || !this.ctx) return;
      const t = this.ctx.currentTime;
      [1, 2.76, 5.4].forEach((mult, i) => {
        if (!this.ctx) return;
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = baseFreq * mult;
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.09 / (i + 1), t + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, t + 3.4);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 3.5);
        } catch {
          /* noop */
        }
      });
      timer = window.setTimeout(strike, intervalMs);
    };

    strike();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }

  private synthBinaural(ctx: AudioContext, dest: AudioNode): () => void {
    const merger = ctx.createChannelMerger(2);
    const oscLeft = ctx.createOscillator();
    const oscRight = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.value = 200;
    oscRight.type = 'sine';
    oscRight.frequency.value = 240;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    oscLeft.connect(merger, 0, 0);
    oscRight.connect(merger, 0, 1);
    merger.connect(gain);
    gain.connect(dest);

    oscLeft.start();
    oscRight.start();

    return () => {
      try {
        oscLeft.stop();
        oscRight.stop();
        oscLeft.disconnect();
        oscRight.disconnect();
        merger.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthBirds(ctx: AudioContext, dest: AudioNode, intervalBase = 2500): () => void {
    const stopBreeze = this.synthNoiseLayer(ctx, dest, 'pink', 'bandpass', 650, 0.7, 0.14, 0.1);
    let alive = true;
    let nextChirpTimeout: number | null = null;

    const scheduleChirp = () => {
      if (!alive || !this.ctx) return;
      const delay = intervalBase + Math.random() * 3500;
      nextChirpTimeout = window.setTimeout(() => {
        if (!alive || !this.ctx) return;
        this.triggerChirp(this.ctx, dest);
        scheduleChirp();
      }, delay);
    };

    scheduleChirp();

    return () => {
      alive = false;
      if (nextChirpTimeout) clearTimeout(nextChirpTimeout);
      stopBreeze();
    };
  }

  private triggerChirp(ctx: AudioContext, dest: AudioNode) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sine';
      const baseFreq = 2600 + Math.random() * 700;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 650, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      /* noop */
    }
  }

  playChime() {
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.001, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.16, now + i * 0.12 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 1.3);
      });
    } catch {
      /* noop */
    }
  }

  // Backwards compatibility helpers
  getStatus() {
    return {
      isPlaying: this.isPlaying(),
      preset: this.getActiveTracks()[0] ?? null,
      volume: this.masterVolume,
    };
  }

  toggle(_id?: string) {
    if (this.isPlaying()) {
      this.stopAll();
    } else {
      this.applyPreset(MIX_PRESETS[0]);
    }
  }
}

export const audioEngine = new MultiTrackAudioEngine();
