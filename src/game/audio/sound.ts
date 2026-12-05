import type { BiomeId } from '../types';

// Authentic Japanese Pentatonic / Hirajoshi / In-Sen scales (Hz)
const BIOME_SCALES: Record<BiomeId, { koto: number[]; bass: number[]; bpmMs: number }> = {
  // Kiraz Tapınağı — D Yo Pentatonic (D4 E4 G4 A4 B4 D5 E5 G5)
  meadow: {
    koto: [
      293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0,
      392.0, 440.0, 587.33, 659.25, 587.33, 440.0, 392.0, 329.63,
    ],
    bass: [146.83, 146.83, 110.0, 110.0, 123.47, 123.47, 110.0, 146.83],
    bpmMs: 195,
  },
  // Fener Nehri — E Hirajoshi (E4 F#4 G4 B4 C5 E5)
  cove: {
    koto: [
      329.63, 369.99, 392.0, 493.88, 523.25, 493.88, 392.0, 369.99,
      329.63, 493.88, 659.25, 523.25, 493.88, 392.0, 369.99, 329.63,
    ],
    bass: [164.81, 164.81, 123.47, 123.47, 130.81, 130.81, 123.47, 164.81],
    bpmMs: 210,
  },
  // Kızıl Torii — A In-Sen (A3 Bb3 D4 E4 G4 A4 Bb4 D5)
  canyon: {
    koto: [
      220.0, 233.08, 293.66, 329.63, 440.0, 466.16, 329.63, 293.66,
      220.0, 293.66, 440.0, 587.33, 466.16, 440.0, 329.63, 233.08,
    ],
    bass: [110.0, 110.0, 116.54, 110.0, 146.83, 110.0, 116.54, 98.0],
    bpmMs: 175,
  },
  // Yıldız Kutsalı — C Hirajoshi Mystic High
  citadel: {
    koto: [
      261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 415.3, 392.0,
      311.13, 392.0, 523.25, 622.25, 523.25, 415.3, 392.0, 293.66,
    ],
    bass: [130.81, 130.81, 103.83, 103.83, 98.0, 98.0, 130.81, 146.83],
    bpmMs: 185,
  },
};

const COIN_PENTATONIC = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.5];

// 16-step Taiko festival groove (1 = big Don, 2 = rim Ka, 0 = rest)
const TAIKO_PATTERN = [1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 2, 1, 0, 2, 1];

export class SoundManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private step = 0;
  private isBoss = false;
  private isShop = true;
  private biome: BiomeId = 'meadow';
  private intensity = 0;
  private lastPlayTime = new Map<string, number>();

  public setPrefs(sfx: boolean, music: boolean): void {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    if (!music) {
      this.stopMusic();
    } else if (this.ctx) {
      this.startMusic();
    }
  }

  public setMusicMood(isBoss: boolean, isShop: boolean, biome?: BiomeId): void {
    const biomeChanged = biome && biome !== this.biome;
    this.isBoss = isBoss;
    this.isShop = isShop;
    if (biome) this.biome = biome;
    this.updateMusicFilter();
    if (biomeChanged && this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public setIntensity(combo: number): void {
    this.intensity = Math.min(1, Math.max(0, combo / 15));
  }

  private updateMusicFilter(): void {
    if (!this.ctx || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    const targetFreq = this.isShop ? 1150 : this.isBoss ? 7200 : 4800 + this.intensity * 1800;
    this.musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.22);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.ctx.destination);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.85;
      this.sfxBus.connect(this.compressor);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1200;
      this.musicFilter.Q.value = 0.9;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.82;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.compressor);

      const len = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.updateMusicFilter();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private canPlay(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayTime.get(key) ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.lastPlayTime.set(key, now);
    return true;
  }

  /** Plucked Koto / Shamisen string synthesis (fast metallic pluck + harmonic overtone) */
  private playKotoPluck(freq: number, volume: number, duration = 0.42): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    // Subtle pitch bend characteristic of shamisen/koto pluck
    osc1.frequency.exponentialRampToValueAtTime(freq * 0.996, now + duration);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + duration * 0.7);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.28;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  /** Deep resonant Taiko drum hit ("DON") */
  private playTaikoDon(volume: number, pitch = 115): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.19);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.26);

    // Drum skin slap transient
    this.playNoise(0.045, volume * 0.35, 950, 'music');
  }

  /** Crisp wooden Taiko rim / Hyoshigi clack ("KA") */
  private playWoodClack(volume: number, bus: 'sfx' | 'music' = 'music'): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = bus === 'sfx' ? this.sfxBus : this.musicBus;
    if (!dest) return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.032);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 3;

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Soft breathy Shakuhachi flute pad note */
  private playFlutePad(freq: number, volume: number, duration = 0.72): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    bus: 'sfx' | 'music' = 'sfx',
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    const dest = bus === 'sfx' ? this.sfxBus : this.musicBus;
    if (!dest) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  private playNoise(duration: number, volume: number, filterFreq: number, bus: 'sfx' | 'music' = 'sfx'): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    const dest = bus === 'sfx' ? this.sfxBus : this.musicBus;
    if (!dest) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  /** Temple bell (Rin) chime */
  private playTempleBell(freq: number, volume = 0.09, duration = 0.55): void {
    this.playTone(freq, duration, 'sine', volume);
    this.playTone(freq * 2.756, duration * 0.45, 'sine', volume * 0.35);
  }

  public playAttack(style: string): void {
    if (!this.canPlay('atk', 60)) return;
    if (style === 'chain_lightning' || style === 'storm_zone') {
      this.playTone(620, 0.075, 'sawtooth', 0.032, 340);
    } else if (style === 'spin_slash' || style === 'boomerang' || style === 'phantom_scythe') {
      this.playNoise(0.06, 0.04, 2400);
      this.playTone(340, 0.07, 'triangle', 0.038, 520);
    } else {
      this.playTone(520, 0.05, 'sine', 0.028, 340);
    }
  }

  public playHit(isCrit: boolean): void {
    if (!this.canPlay(isCrit ? 'crit' : 'hit', isCrit ? 45 : 55)) return;
    if (isCrit) {
      this.playTempleBell(1174.66, 0.06, 0.22);
    } else {
      this.playTone(220, 0.04, 'triangle', 0.022, 130);
    }
  }

  public playEnemyPop(isBoss: boolean): void {
    if (!isBoss && !this.canPlay('pop', 45)) return;
    if (isBoss) {
      this.playTone(135, 0.6, 'sawtooth', 0.14, 42);
      this.playTempleBell(587.33, 0.12, 0.9);
      this.playNoise(0.25, 0.11, 700);
    } else {
      this.playTone(310, 0.09, 'triangle', 0.05, 145);
    }
  }

  public playHeroHurt(): void {
    if (!this.canPlay('hurt', 110)) return;
    this.playTone(155, 0.16, 'sawtooth', 0.085, 78);
    this.playNoise(0.08, 0.05, 420);
  }

  public playBounce(): void {
    if (!this.canPlay('bounce', 80)) return;
    this.playWoodClack(0.07, 'sfx');
  }

  public playDash(): void {
    this.playNoise(0.11, 0.065, 2200);
    this.playTone(440, 0.12, 'triangle', 0.065, 880);
  }

  public playPerfectDash(): void {
    this.playTempleBell(880, 0.11, 0.45);
    setTimeout(() => this.playTempleBell(1174.66, 0.09, 0.4), 60);
  }

  public playUlt(): void {
    this.playTone(120, 0.5, 'sawtooth', 0.14, 45);
    this.playTempleBell(587.33, 0.12, 0.75);
    setTimeout(() => this.playTempleBell(880, 0.1, 0.65), 90);
    this.playNoise(0.22, 0.11, 1400);
  }

  public playCoin(combo: number): void {
    if (!this.canPlay('coin', 35)) return;
    const note = COIN_PENTATONIC[Math.min(COIN_PENTATONIC.length - 1, Math.max(0, combo - 1))];
    this.playTempleBell(note, 0.055, 0.18);
  }

  public playHeal(): void {
    if (!this.canPlay('heal', 90)) return;
    this.playTempleBell(659.25, 0.06, 0.3);
  }

  public playBuy(): void {
    this.playWoodClack(0.09, 'sfx');
    setTimeout(() => this.playTempleBell(783.99, 0.05, 0.18), 45);
  }

  public playMerge(tier: 2 | 3): void {
    const base = tier === 3 ? 783.99 : 587.33;
    this.playWoodClack(0.1, 'sfx');
    this.playTempleBell(base, 0.1, 0.4);
    setTimeout(() => this.playTempleBell(base * 1.25, 0.1, 0.45), 90);
    setTimeout(() => this.playTempleBell(base * 1.5, 0.12, 0.6), 180);
  }

  public playWaveStart(isBoss: boolean): void {
    if (isBoss) {
      this.playTone(130, 0.5, 'sawtooth', 0.11, 70);
      this.playTempleBell(293.66, 0.12, 0.8);
    } else {
      this.playWoodClack(0.09, 'sfx');
      setTimeout(() => this.playWoodClack(0.11, 'sfx'), 110);
    }
  }

  public playWaveClear(): void {
    this.playTempleBell(587.33, 0.09, 0.4);
    setTimeout(() => this.playTempleBell(783.99, 0.09, 0.45), 110);
    setTimeout(() => this.playTempleBell(880.0, 0.11, 0.65), 220);
  }

  public playVictory(): void {
    const notes = [587.33, 659.25, 783.99, 1174.66];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTempleBell(n, 0.11, 0.65), i * 130);
    });
  }

  public playGameOver(): void {
    this.playTempleBell(329.63, 0.1, 0.5);
    setTimeout(() => this.playTempleBell(220.0, 0.11, 0.75), 220);
  }

  private startMusic(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    const cfg = BIOME_SCALES[this.biome] ?? BIOME_SCALES.meadow;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const scale = BIOME_SCALES[this.biome] ?? BIOME_SCALES.meadow;
      const s = this.step % 16;
      const kotoFreq = scale.koto[s] * (this.isBoss ? 1.06 : 1);

      // 1. Plucked Koto / Shamisen lead (rhythmic rests for musical phrasing)
      if (!this.isShop || s % 2 === 0) {
        if (s % 4 !== 3 || this.isBoss || this.intensity > 0.35) {
          this.playKotoPluck(kotoFreq, this.isShop ? 0.042 : 0.065, this.isShop ? 0.55 : 0.36);
        }
      }

      // 2. Deep Bass Drone / Koto Low String on every 2 steps
      if (s % 2 === 0) {
        const bassFreq = scale.bass[Math.floor(s / 2) % scale.bass.length];
        this.playKotoPluck(bassFreq, this.isShop ? 0.035 : 0.055, 0.6);
      }

      // 3. Festival Taiko Drum Groove during Wave Combat
      if (!this.isShop) {
        const hit = TAIKO_PATTERN[s];
        if (hit === 1) {
          this.playTaikoDon(this.isBoss ? 0.13 : 0.095, this.isBoss ? 128 : 112);
        } else if (hit === 2 && (this.isBoss || this.intensity >= 0.25 || s === 2 || s === 10)) {
          this.playWoodClack(0.038, 'music');
        }
      }

      // 4. Breathy Shakuhachi Flute Pad on bar downbeats
      if (s === 0 || s === 8) {
        this.playFlutePad(kotoFreq * 0.5, this.isShop ? 0.025 : 0.032, 0.95);
      }

      // 5. High Octave Koto Harmony on high combo / Boss
      if (!this.isShop && (this.isBoss || this.intensity >= 0.5) && (s === 4 || s === 12)) {
        this.playKotoPluck(kotoFreq * 2, 0.035, 0.28);
      }

      this.step++;
    }, cfg.bpmMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
