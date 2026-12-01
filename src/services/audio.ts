// Professional Web Audio API Multi-Track Ambient Sound Mixer & Real Analyser

export type SoundTrackId = 'rain' | 'waves' | 'pink' | 'binaural' | 'brown' | 'birds';

export interface SoundTrackDef {
  id: SoundTrackId;
  label: string;
  category: 'masking' | 'nature' | 'neuro';
  description: string;
  defaultVolume: number;
}

export const SOUND_TRACKS: SoundTrackDef[] = [
  { id: 'rain', label: 'Rainfall', category: 'nature', description: 'Steady precipitation with organic droplets', defaultVolume: 0.6 },
  { id: 'waves', label: 'Ocean Waves', category: 'nature', description: 'Rhythmic surf cadence for deep flow', defaultVolume: 0.5 },
  { id: 'pink', label: 'Pink Noise', category: 'masking', description: 'Balanced acoustic masking curve', defaultVolume: 0.4 },
  { id: 'brown', label: 'Deep Brown Noise', category: 'masking', description: 'Low-frequency warm acoustic buffer', defaultVolume: 0.45 },
  { id: 'binaural', label: '40Hz Gamma Beats', category: 'neuro', description: '200Hz/240Hz binaural cognitive carrier', defaultVolume: 0.35 },
  { id: 'birds', label: 'Forest Birds', category: 'nature', description: 'Gentle distant chirps and foliage breeze', defaultVolume: 0.3 },
];

export interface TrackState {
  enabled: boolean;
  volume: number; // 0.0 to 1.0
  muted: boolean;
}

export interface MixPreset {
  id: string;
  name: string;
  description: string;
  tracks: Partial<Record<SoundTrackId, number>>; // volume per track
}

export const MIX_PRESETS: MixPreset[] = [
  {
    id: 'rainy-study',
    name: 'Rainy Study',
    description: 'Steady rain and deep brown noise for acoustic isolation',
    tracks: { rain: 0.7, brown: 0.4 },
  },
  {
    id: 'deep-focus',
    name: 'Deep Focus',
    description: '40Hz Gamma binaural beats grounded by pink noise',
    tracks: { binaural: 0.5, pink: 0.45 },
  },
  {
    id: 'ocean-calm',
    name: 'Ocean Calm',
    description: 'Rhythmic surf cadence with soft rainfall',
    tracks: { waves: 0.75, rain: 0.25 },
  },
  {
    id: 'night-coding',
    name: 'Night Coding',
    description: 'Deep brown noise and subtle rain for late sessions',
    tracks: { brown: 0.6, rain: 0.35 },
  },
  {
    id: 'quiet-library',
    name: 'Quiet Library',
    description: 'Minimal acoustic masking that disappears into the background',
    tracks: { pink: 0.3, binaural: 0.2 },
  },
  {
    id: 'minimal-noise',
    name: 'Minimal Noise',
    description: 'Pure single-track brown noise at low amplitude',
    tracks: { brown: 0.45 },
  },
];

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
  private trackStates: Record<SoundTrackId, TrackState> = {
    rain: { enabled: false, volume: 0.6, muted: false },
    waves: { enabled: false, volume: 0.5, muted: false },
    pink: { enabled: false, volume: 0.4, muted: false },
    brown: { enabled: false, volume: 0.45, muted: false },
    binaural: { enabled: false, volume: 0.35, muted: false },
    birds: { enabled: false, volume: 0.3, muted: false },
  };

  private masterVolume = 0.7;
  private isMuted = false;
  private activePresetId: string | null = null;
  private listeners: (() => void)[] = [];

  constructor() {
    this.restoreCustomMixes();
    this.restoreMasterPrefs();
  }

  private restoreMasterPrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('focusflow_audio_prefs');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { masterVolume?: number; isMuted?: boolean };
      if (typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)) {
        this.masterVolume = Math.max(0, Math.min(1, parsed.masterVolume));
      }
      if (typeof parsed.isMuted === 'boolean') {
        this.isMuted = parsed.isMuted;
      }
    } catch {
      /* ignore corrupted audio prefs */
    }
  }

  private persistMasterPrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(
        'focusflow_audio_prefs',
        JSON.stringify({ masterVolume: this.masterVolume, isMuted: this.isMuted }),
      );
    } catch {
      /* ignore quota errors */
    }
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master Limiter to prevent clipping
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-3, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      // Real Analyser Node
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.isMuted ? 0 : this.masterVolume,
        this.ctx.currentTime,
      );

      // Routing: Master -> Compressor -> Analyser -> Destination
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        /* browser autoplay restriction: user interaction will resume */
      });
    }

    return this.ctx;
  }

  getAnalyser(): AnalyserNode | null {
    if (!this.isPlaying()) return null;
    return this.analyser;
  }

  isPlaying(): boolean {
    return Array.from(this.activeTracks.keys()).length > 0 && !this.isMuted && this.masterVolume > 0;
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

  setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterVolume > 0 && this.isMuted) {
      this.isMuted = false;
    }
    if (this.masterGain && this.ctx) {
      const targetGain = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
    this.persistMasterPrefs();
    this.notify();
  }

  toggleMasterMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      const targetGain = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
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
      const target = state.muted ? 0 : state.volume;
      active.gainNode.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  toggleTrackMute(id: SoundTrackId) {
    const state = this.trackStates[id];
    if (!state) return;
    state.muted = !state.muted;
    const active = this.activeTracks.get(id);
    if (active && this.ctx) {
      const target = state.muted ? 0 : state.volume;
      active.gainNode.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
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
    this.trackStates[id].enabled = true;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) {
      this.activeTracks.set(id, { gainNode: null as any, cleanup: () => {} });
      return;
    }

    const trackGain = ctx.createGain();
    const targetVol = this.trackStates[id].muted ? 0 : this.trackStates[id].volume;
    // Fade in
    trackGain.gain.setValueAtTime(0, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 1.2);
    trackGain.connect(this.masterGain);

    let cleanup: () => void;
    switch (id) {
      case 'rain':
        cleanup = this.synthRain(ctx, trackGain);
        break;
      case 'waves':
        cleanup = this.synthWaves(ctx, trackGain);
        break;
      case 'pink':
        cleanup = this.synthPink(ctx, trackGain);
        break;
      case 'brown':
        cleanup = this.synthBrown(ctx, trackGain);
        break;
      case 'binaural':
        cleanup = this.synthBinaural(ctx, trackGain);
        break;
      case 'birds':
        cleanup = this.synthBirds(ctx, trackGain);
        break;
    }

    this.trackStates[id].enabled = true;
    this.activeTracks.set(id, { gainNode: trackGain, cleanup });
    this.notify();
  }

  stopTrack(id: SoundTrackId) {
    const active = this.activeTracks.get(id);
    if (!active) return;

    if (this.ctx && active.gainNode) {
      // Smooth Fade out
      active.gainNode.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
      setTimeout(() => {
        try {
          active.cleanup();
          active.gainNode.disconnect();
        } catch {
          /* noop */
        }
      }, 650);
    } else {
      active.cleanup();
    }

    this.trackStates[id].enabled = false;
    this.activeTracks.delete(id);
    this.notify();
  }

  stopAll() {
    for (const id of Array.from(this.activeTracks.keys())) {
      this.stopTrack(id);
    }
    this.activePresetId = null;
    this.notify();
  }

  applyPreset(preset: MixPreset) {
    this.stopAll();
    this.activePresetId = preset.id;

    for (const [trackIdStr, vol] of Object.entries(preset.tracks)) {
      const trackId = trackIdStr as SoundTrackId;
      if (this.trackStates[trackId]) {
        this.trackStates[trackId].volume = vol ?? 0.5;
        this.trackStates[trackId].muted = false;
        this.startTrack(trackId);
      }
    }
    this.notify();
  }

  saveCustomMix(name: string): MixPreset {
    const active: Partial<Record<SoundTrackId, number>> = {};
    for (const [id, state] of Object.entries(this.trackStates) as [SoundTrackId, TrackState][]) {
      if (state.enabled) {
        active[id] = state.volume;
      }
    }
    const preset: MixPreset = {
      id: `custom-${Date.now()}`,
      name: name.trim() || 'Custom Focus Mix',
      description: 'Saved custom ambient blend',
      tracks: active,
    };

    const saved = this.getCustomMixes();
    saved.push(preset);
    try {
      localStorage.setItem('focusflow_custom_mixes', JSON.stringify(saved));
    } catch {
      /* noop */
    }
    this.notify();
    return preset;
  }

  getCustomMixes(): MixPreset[] {
    try {
      const raw = localStorage.getItem('focusflow_custom_mixes');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private restoreCustomMixes() {
    // Verified on instantiation
  }

  subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    for (const l of this.listeners) l();
  }

  // --- Real Offline Procedural Web Audio Generators ---

  private synthPink(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, ctx.currentTime);

    noise.connect(filter);
    filter.connect(dest);
    noise.start();

    return () => {
      try {
        noise.stop();
        noise.disconnect();
        filter.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthBrown(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.5; // Gain compensation
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);

    noise.connect(filter);
    filter.connect(dest);
    noise.start();

    return () => {
      try {
        noise.stop();
        noise.disconnect();
        filter.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthRain(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.0990460;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1400, ctx.currentTime);
    bandpass.Q.setValueAtTime(0.7, ctx.currentTime);

    noise.connect(bandpass);
    bandpass.connect(dest);
    noise.start();

    return () => {
      try {
        noise.stop();
        noise.disconnect();
        bandpass.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthWaves(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, ctx.currentTime);

    // LFO modulator to simulate wave ebb and flow (period: 7s)
    const waveGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.14, ctx.currentTime); // ~7 seconds per cycle
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.4, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);

    noise.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(dest);

    noise.start();
    lfo.start();

    return () => {
      try {
        noise.stop();
        lfo.stop();
        noise.disconnect();
        lfo.disconnect();
        filter.disconnect();
        waveGain.disconnect();
      } catch {
        /* noop */
      }
    };
  }

  private synthBinaural(ctx: AudioContext, dest: AudioNode): () => void {
    const merger = ctx.createChannelMerger(2);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(200, ctx.currentTime); // 200 Hz Left

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(240, ctx.currentTime); // 240 Hz Right (40Hz Gamma beat)

    const gainL = ctx.createGain();
    gainL.gain.setValueAtTime(0.3, ctx.currentTime);

    const gainR = ctx.createGain();
    gainR.gain.setValueAtTime(0.3, ctx.currentTime);

    oscLeft.connect(gainL);
    gainL.connect(merger, 0, 0);

    oscRight.connect(gainR);
    gainR.connect(merger, 0, 1);

    merger.connect(dest);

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

  private synthBirds(_ctx: AudioContext, dest: AudioNode): () => void {
    let alive = true;
    let nextChirpTimeout: number | null = null;

    const scheduleChirp = () => {
      if (!alive || !this.ctx) return;
      const delay = 2500 + Math.random() * 4500;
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
    };
  }

  private triggerChirp(ctx: AudioContext, dest: AudioNode) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sine';
      const baseFreq = 2800 + Math.random() * 600;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 700, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.16);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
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

      const freqs = [523.25, 659.25, 783.99, 1046.5]; // C Major arpeggio
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);

        gain.gain.setValueAtTime(0.001, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.18, now + i * 0.12 + 0.04);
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
