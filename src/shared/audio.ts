// Web Audio API ambient sound generator and focus chimes
export type AmbientSoundPreset = 'rain' | 'waves' | 'binaural' | 'whitenoise';

export interface SoundOption {
  id: AmbientSoundPreset;
  label: string;
  desc: string;
  icon: string;
}

export const SOUND_OPTIONS: SoundOption[] = [
  { id: 'rain', label: 'Gentle Rain', desc: 'Calming rainfall for steady focus', icon: '🌧️' },
  { id: 'waves', label: 'Ocean Waves', desc: 'Rhythmic ocean surf for deep flow', icon: '🌊' },
  { id: 'binaural', label: '40Hz Gamma', desc: 'Binaural beats for high cognition', icon: '🧠' },
  { id: 'whitenoise', label: 'Pink Noise', desc: 'Smooth masking for noisy rooms', icon: '📻' },
];

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private currentPreset: AmbientSoundPreset | null = null;
  private isPlaying = false;
  private volume = 0.45;
  private stopActiveSound: (() => void) | null = null;

  private getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  getStatus() {
    return {
      isPlaying: this.isPlaying,
      preset: this.currentPreset,
      volume: this.volume,
    };
  }

  play(preset: AmbientSoundPreset) {
    const ctx = this.getContext();
    this.stop();

    const master = ctx.createGain();
    master.gain.setValueAtTime(this.volume, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (preset === 'binaural') {
      this.stopActiveSound = this.createBinauralBeats(ctx, master);
    } else if (preset === 'rain') {
      this.stopActiveSound = this.createRain(ctx, master);
    } else if (preset === 'waves') {
      this.stopActiveSound = this.createWaves(ctx, master);
    } else if (preset === 'whitenoise') {
      this.stopActiveSound = this.createPinkNoise(ctx, master);
    }

    this.isPlaying = true;
    this.currentPreset = preset;
  }

  stop() {
    if (this.stopActiveSound) {
      try {
        this.stopActiveSound();
      } catch {
        /* noop */
      }
      this.stopActiveSound = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        /* noop */
      }
      this.masterGain = null;
    }
    this.isPlaying = false;
  }

  toggle(preset?: AmbientSoundPreset) {
    const target = preset || this.currentPreset || 'rain';
    if (this.isPlaying && (!preset || preset === this.currentPreset)) {
      this.stop();
    } else {
      this.play(target);
    }
  }

  // Generate 40Hz Gamma binaural beats: 200Hz in left ear, 240Hz in right ear
  private createBinauralBeats(ctx: AudioContext, dest: AudioNode): () => void {
    const merger = ctx.createChannelMerger(2);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(200, ctx.currentTime);

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(240, ctx.currentTime);

    const gainL = ctx.createGain();
    gainL.gain.setValueAtTime(0.3, ctx.currentTime);
    const gainR = ctx.createGain();
    gainR.gain.setValueAtTime(0.3, ctx.currentTime);

    oscLeft.connect(gainL).connect(merger, 0, 0);
    oscRight.connect(gainR).connect(merger, 0, 1);

    // subtle warm harmonic pad in background
    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(100, ctx.currentTime);
    const warmGain = ctx.createGain();
    warmGain.gain.setValueAtTime(0.08, ctx.currentTime);
    warmOsc.connect(warmGain).connect(dest);

    merger.connect(dest);

    oscLeft.start();
    oscRight.start();
    warmOsc.start();

    return () => {
      oscLeft.stop();
      oscRight.stop();
      warmOsc.stop();
      oscLeft.disconnect();
      oscRight.disconnect();
      warmOsc.disconnect();
      merger.disconnect();
    };
  }

  // Generates soothing rain with multi-stage filtered noise
  private createRain(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter1 = ctx.createBiquadFilter();
    filter1.type = 'lowpass';
    filter1.frequency.setValueAtTime(950, ctx.currentTime);

    const filter2 = ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(1200, ctx.currentTime);
    filter2.Q.setValueAtTime(0.8, ctx.currentTime);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.5, ctx.currentTime);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.2, ctx.currentTime);

    whiteNoise.connect(filter1).connect(gain1).connect(dest);
    whiteNoise.connect(filter2).connect(gain2).connect(dest);

    whiteNoise.start();

    return () => {
      whiteNoise.stop();
      whiteNoise.disconnect();
    };
  }

  // Generates ocean waves using LFO-modulated pink noise
  private createWaves(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      output[i] = (b0 + b1 + b2) * 0.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);

    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.2, ctx.currentTime);

    // LFO for surf rhythm (0.12 Hz = ~8.3 second wave cycle)
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.18, ctx.currentTime);

    lfo.connect(lfoGain).connect(waveGain.gain);
    noise.connect(filter).connect(waveGain).connect(dest);

    noise.start();
    lfo.start();

    return () => {
      noise.stop();
      lfo.stop();
      noise.disconnect();
      lfo.disconnect();
    };
  }

  // Generates soothing pink noise
  private createPinkNoise(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, ctx.currentTime);

    noise.connect(gain).connect(dest);
    noise.start();

    return () => {
      noise.stop();
      noise.disconnect();
    };
  }

  // Play a gentle meditation chime for session completion
  playChime() {
    try {
      const ctx = this.getContext();
      const chimeFrequencies = [528, 792, 1056]; // Harmonics of 528 Hz (solfeggio transformation tone)
      const now = ctx.currentTime;

      chimeFrequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const initialVol = 0.18 / (idx + 1);
        gain.gain.setValueAtTime(initialVol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 3.6);
      });
    } catch {
      /* ignore audio error if user hasn't interacted */
    }
  }
}

export const audioEngine = new FocusAudioEngine();
