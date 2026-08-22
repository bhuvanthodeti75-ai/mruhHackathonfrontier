/**
 * SoundFX - Tactical Web Audio Synthesizer & Cyberpunk Music Engine for Neon Guardian
 * Generates responsive, high-impact audio for weapons, shields, hits, abilities, and background music.
 */
export class SoundFX {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  // State
  private sfxMuted: boolean = false;
  private sfxVolumeVal: number = 0.8;
  private musicMuted: boolean = false;
  private musicVolumeVal: number = 0.7;

  // Procedural Music Engine
  private musicIsRunning: boolean = false;
  private musicIntervalId: number | null = null;
  private musicBassOsc1: OscillatorNode | null = null;
  private musicBassOsc2: OscillatorNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicStep: number = 0;

  constructor() {
    // Initialized lazily on first user interaction
  }

  public initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // 1. SFX Channel
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVolumeVal;
        this.sfxGain.connect(this.ctx.destination);

        // 2. Music Channel
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicMuted ? 0 : this.musicVolumeVal * 0.45;
        this.musicGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // =========================================================================
  // SETTINGS CONTROLS
  // =========================================================================
  public setSFXVolume(volumePercent: number) {
    this.sfxVolumeVal = Math.max(0, Math.min(100, volumePercent)) / 100;
    if (this.sfxGain && this.ctx && !this.sfxMuted) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolumeVal, this.ctx.currentTime);
    }
  }

  public setSFXEnabled(enabled: boolean) {
    this.sfxMuted = !enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolumeVal, this.ctx.currentTime);
    }
  }

  public setMusicVolume(volumePercent: number) {
    this.musicVolumeVal = Math.max(0, Math.min(100, volumePercent)) / 100;
    if (this.musicGain && this.ctx && !this.musicMuted) {
      this.musicGain.gain.setValueAtTime(this.musicVolumeVal * 0.45, this.ctx.currentTime);
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicMuted = !enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolumeVal * 0.45, this.ctx.currentTime);
    }
    if (enabled && !this.musicIsRunning) {
      this.startMusic();
    } else if (!enabled && this.musicIsRunning) {
      this.stopMusic();
    }
  }

  // =========================================================================
  // CYBERPUNK SYNTH MUSIC ENGINE
  // =========================================================================
  public startMusic() {
    this.initContext();
    if (!this.ctx || !this.musicGain || this.musicIsRunning) return;
    if (this.musicMuted) return;

    this.musicIsRunning = true;
    const t = this.ctx.currentTime;

    // 1. Low-Pass Resonant Filter for Synth Atmosphere
    this.musicFilter = this.ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.setValueAtTime(650, t);
    this.musicFilter.Q.setValueAtTime(4.0, t);
    this.musicFilter.connect(this.musicGain);

    // 2. Sub-Bass Drone Layer (D minor: 73.42Hz / 110Hz)
    this.musicBassOsc1 = this.ctx.createOscillator();
    this.musicBassOsc1.type = 'sawtooth';
    this.musicBassOsc1.frequency.setValueAtTime(73.42, t); // D2

    this.musicBassOsc2 = this.ctx.createOscillator();
    this.musicBassOsc2.type = 'sine';
    this.musicBassOsc2.frequency.setValueAtTime(36.71, t); // D1 Sub

    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(0.25, t);

    this.musicBassOsc1.connect(bassGain);
    this.musicBassOsc2.connect(bassGain);
    bassGain.connect(this.musicFilter);

    this.musicBassOsc1.start(t);
    this.musicBassOsc2.start(t);

    // 3. Cyberpunk Arpeggio Sequence (D minor pentatonic: D3, F3, G3, A3, C4, D4)
    const arpScale = [146.83, 174.61, 196.00, 220.00, 261.63, 293.66, 220.00, 174.61];
    this.musicStep = 0;

    this.musicIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.musicFilter || !this.musicIsRunning || this.musicMuted) return;

      const now = this.ctx.currentTime;
      const freq = arpScale[this.musicStep % arpScale.length];
      this.musicStep++;

      // Synth Pluck
      const arpOsc = this.ctx.createOscillator();
      const arpGain = this.ctx.createGain();

      arpOsc.type = (this.musicStep % 4 === 0) ? 'triangle' : 'sawtooth';
      arpOsc.frequency.setValueAtTime(freq, now);

      arpGain.gain.setValueAtTime(0.18, now);
      arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      arpOsc.connect(arpGain);
      arpGain.connect(this.musicFilter);

      arpOsc.start(now);
      arpOsc.stop(now + 0.23);

      // Subtle LFO Filter Sweep
      if (this.musicStep % 8 === 0) {
        const sweepFreq = 400 + Math.sin(this.musicStep * 0.3) * 350;
        this.musicFilter.frequency.exponentialRampToValueAtTime(Math.max(250, sweepFreq), now + 0.8);
      }
    }, 180);
  }

  public stopMusic() {
    if (this.musicIntervalId !== null) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    if (this.musicBassOsc1) {
      try { this.musicBassOsc1.stop(); this.musicBassOsc1.disconnect(); } catch (e) { /* ignore */ }
      this.musicBassOsc1 = null;
    }
    if (this.musicBassOsc2) {
      try { this.musicBassOsc2.stop(); this.musicBassOsc2.disconnect(); } catch (e) { /* ignore */ }
      this.musicBassOsc2 = null;
    }
    this.musicIsRunning = false;
  }

  // =========================================================================
  // SFX SOUND GENERATION
  // =========================================================================
  public playGunshot() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;

    // 1. Initial High-energy Transient Crack (Noise burst)
    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.015));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(3200, t);
    noiseFilter.frequency.exponentialRampToValueAtTime(400, t + 0.08);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.9, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noise.start(t);

    // 2. Punchy Sub-Bass Body
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);

    oscGain.gain.setValueAtTime(1.0, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.23);

    // 3. Sci-fi Plasma Laser Resonance
    const laser = this.ctx.createOscillator();
    const laserGain = this.ctx.createGain();
    laser.type = 'sawtooth';
    laser.frequency.setValueAtTime(1800, t);
    laser.frequency.exponentialRampToValueAtTime(120, t + 0.12);

    laserGain.gain.setValueAtTime(0.4, t);
    laserGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    laser.connect(laserGain);
    laserGain.connect(this.sfxGain);
    laser.start(t);
    laser.stop(t + 0.15);
  }

  public playHitmarker(isHeadshot: boolean = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isHeadshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isHeadshot ? 1760 : 1200, t);
    if (isHeadshot) {
      osc.frequency.setValueAtTime(2349, t + 0.04);
    }

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isHeadshot ? 0.12 : 0.06));

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + (isHeadshot ? 0.13 : 0.07));
  }

  public playShieldActivate() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.25);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playShieldDeflect() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(950, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.15);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playFireballLaunch() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.3);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playExplosion() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.48);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
  }

  public playReload() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.frequency.setValueAtTime(900, t);
    osc1.frequency.exponentialRampToValueAtTime(300, t + 0.05);
    gain1.gain.setValueAtTime(0.3, t);
    gain1.gain.exponentialRampToValueAtTime(0.01, t + 0.07);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(t);
    osc1.stop(t + 0.08);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.frequency.setValueAtTime(400, t + 0.25);
    osc2.frequency.exponentialRampToValueAtTime(1100, t + 0.32);
    gain2.gain.setValueAtTime(0.35, t + 0.25);
    gain2.gain.exponentialRampToValueAtTime(0.01, t + 0.34);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(t + 0.25);
    osc2.stop(t + 0.35);
  }

  public playDryFire() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.03);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playEnemyLaser() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1100, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.1);
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }
}
