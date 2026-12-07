import type { BiomeId } from '../types';

interface CozyTrack {
  melody: number[];
  chords: number[][];
  bass: number[];
  bpmMs: number;
}

// Cozy, warm major7 / minor7 / pentatonic pond soundtracks (0 = rest)
const COZY_TRACKS: Record<BiomeId, CozyTrack> = {
  // Güneşli Gölet — Fmaj7 -> Dm7 -> Bbmaj7 -> C6/9
  meadow: {
    melody: [
      523.25, 0, 587.33, 659.25, 0, 523.25, 440.0, 0,
      349.23, 0, 440.0, 523.25, 0, 440.0, 392.0, 0,
      466.16, 0, 523.25, 587.33, 698.46, 0, 587.33, 0,
      523.25, 0, 440.0, 392.0, 440.0, 0, 0, 0,
    ],
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 261.63, 329.63, 440.0],  // C6/9
    ],
    bass: [174.61, 130.81, 146.83, 110.0, 116.54, 174.61, 130.81, 196.0],
    bpmMs: 255,
  },
  // Nilüfer Bahçesi — Gmaj7 -> Em7 -> Cmaj7 -> D6
  cove: {
    melody: [
      587.33, 0, 659.25, 739.99, 0, 587.33, 493.88, 0,
      392.0, 0, 493.88, 587.33, 0, 493.88, 440.0, 0,
      523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 0,
      587.33, 0, 493.88, 440.0, 493.88, 0, 0, 0,
    ],
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 246.94, 293.66, 392.0], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 293.66, 369.99, 493.88], // D6
    ],
    bass: [196.0, 146.83, 164.81, 123.47, 130.81, 196.0, 146.83, 220.0],
    bpmMs: 270,
  },
  // Kızıl Kanyon — Dmaj7 -> Bm7 -> Gmaj7 -> A6
  canyon: {
    melody: [
      440.0, 0, 493.88, 554.37, 0, 440.0, 369.99, 0,
      293.66, 0, 369.99, 440.0, 0, 369.99, 329.63, 0,
      392.0, 0, 440.0, 493.88, 587.33, 0, 493.88, 0,
      440.0, 0, 369.99, 329.63, 369.99, 0, 0, 0,
    ],
    chords: [
      [146.83, 220.0, 277.18, 369.99], // Dmaj7
      [123.47, 185.0, 220.0, 293.66],  // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 220.0, 277.18, 369.99], // A6
    ],
    bass: [146.83, 110.0, 123.47, 185.0, 196.0, 146.83, 110.0, 164.81],
    bpmMs: 245,
  },
  // Yıldız Göleti — Cmaj7 -> Am7 -> Fmaj7 -> G6
  citadel: {
    melody: [
      523.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 0,
      440.0, 0, 523.25, 587.33, 0, 523.25, 440.0, 0,
      440.0, 0, 523.25, 659.25, 698.46, 0, 659.25, 0,
      587.33, 0, 523.25, 440.0, 392.0, 0, 0, 0,
    ],
    chords: [
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 196.0, 261.63],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 329.63], // G6
    ],
    bass: [130.81, 196.0, 110.0, 164.81, 174.61, 130.81, 196.0, 146.83],
    bpmMs: 260,
  },
};

const COIN_PENTATONIC = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.5];

// Gentle 16-step cozy percussion (0 = rest, 1 = soft bongo tap, 2 = soft brushed shaker)
const COZY_PERC_PATTERN = [1, 0, 2, 0, 0, 2, 1, 0, 1, 0, 2, 0, 1, 2, 0, 2];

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
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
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
    const targetFreq = this.isShop ? 1450 : this.isBoss ? 4200 : 3000 + this.intensity * 700;
    this.musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.28);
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
      this.musicFilter.frequency.value = 1400;
      this.musicFilter.Q.value = 0.6;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.9;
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

  /** Warm wooden kalimba / marimba tone */
  private playKalimba(freq: number, volume: number, duration = 0.52): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.value = 0.16;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.3), now + duration * 0.75);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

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

  /** Lush warm Rhodes / pad chord floating underneath */
  private playCozyChord(freqs: number[], volume: number, duration = 1.65): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }
  }

  /** Warm muted upright / ukulele bass */
  private playSoftBass(freq: number, volume: number, duration = 0.45): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq, now);
    g2.gain.value = 0.25;

    filter.type = 'lowpass';
    filter.frequency.value = 420;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  /** Cozy muted wooden bongo tap */
  private playSoftBongo(volume: number, pitch = 165): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.56, now + 0.085);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Very gentle brushed shaker */
  private playSoftShaker(volume: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) {
      return;
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 4800;
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.032);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(now);
    src.stop(now + 0.04);
  }

  /** Sweet music-box celesta sparkle */
  private playCelesta(freq: number, volume: number, duration = 0.6): void {
    if (!this.ctx || !this.musicBus || this.ctx.state !== 'running' || !this.musicEnabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.value = 0.15;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.musicBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  /** Soft wooden clack for UI / bounce */
  private playWoodClack(volume: number, bus: 'sfx' | 'music' = 'music'): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = bus === 'sfx' ? this.sfxBus : this.musicBus;
    if (!dest) return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.032);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 2.4;

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Gentle, cute duckling quack / peep formant synthesizer */
  private playDuckQuack(
    baseFreq: number,
    peakFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    delaySec = 0,
  ): void {
    if (!this.ctx || !this.sfxBus || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const start = this.ctx.currentTime + delaySec;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const formant = this.ctx.createBiquadFilter();
    const warmth = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, start);
    osc1.frequency.linearRampToValueAtTime(peakFreq, start + duration * 0.28);
    osc1.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq), start + duration);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(baseFreq, start);
    osc2.frequency.linearRampToValueAtTime(peakFreq, start + duration * 0.28);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq), start + duration);
    g2.gain.value = 0.22;

    formant.type = 'bandpass';
    formant.Q.value = 4.2;
    formant.frequency.setValueAtTime(baseFreq * 2.4, start);
    formant.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, start + duration);

    warmth.type = 'lowpass';
    warmth.frequency.value = 2800;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc1.connect(formant);
    osc2.connect(g2);
    g2.connect(formant);
    formant.connect(warmth);
    warmth.connect(gain);
    gain.connect(this.sfxBus);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + duration + 0.02);
    osc2.stop(start + duration + 0.02);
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

  /** Soft chime bell */
  private playTempleBell(freq: number, volume = 0.08, duration = 0.5): void {
    this.playTone(freq, duration, 'sine', volume);
    this.playTone(freq * 2.0, duration * 0.45, 'sine', volume * 0.25);
  }

  public playAttack(style: string): void {
    if (!this.canPlay('atk', 60)) return;
    if (style === 'chain_lightning' || style === 'storm_zone') {
      this.playTone(620, 0.075, 'sawtooth', 0.028, 340);
    } else if (style === 'spin_slash' || style === 'boomerang' || style === 'phantom_scythe') {
      this.playNoise(0.06, 0.036, 2400);
      this.playTone(340, 0.07, 'triangle', 0.034, 520);
    } else {
      this.playTone(520, 0.05, 'sine', 0.026, 340);
    }
  }

  public playHit(isCrit: boolean): void {
    if (!this.canPlay(isCrit ? 'crit' : 'hit', isCrit ? 45 : 55)) return;
    if (isCrit) {
      this.playTempleBell(1174.66, 0.055, 0.22);
    } else {
      this.playTone(220, 0.04, 'triangle', 0.02, 130);
    }
  }

  public playEnemyPop(isBoss: boolean): void {
    if (!isBoss && !this.canPlay('pop', 45)) return;
    if (isBoss) {
      this.playTone(135, 0.55, 'triangle', 0.12, 46);
      this.playTempleBell(587.33, 0.1, 0.85);
      this.playNoise(0.22, 0.09, 700);
    } else {
      this.playTone(310, 0.09, 'triangle', 0.046, 145);
    }
  }

  public playHeroHurt(): void {
    if (!this.canPlay('hurt', 170)) return;
    const jitter = 0.95 + Math.random() * 0.1;
    const variant = Math.floor(Math.random() * 3);
    if (variant === 0) {
      // Soft single "vak!"
      this.playDuckQuack(520 * jitter, 650 * jitter, 410 * jitter, 0.13, 0.058);
    } else if (variant === 1) {
      // Cute quick double "vik-vak!"
      this.playDuckQuack(590 * jitter, 710 * jitter, 480 * jitter, 0.085, 0.052, 0);
      this.playDuckQuack(500 * jitter, 610 * jitter, 390 * jitter, 0.11, 0.044, 0.075);
    } else {
      // Sweet high duckling "ciyk-vak!"
      this.playDuckQuack(640 * jitter, 790 * jitter, 500 * jitter, 0.12, 0.052);
    }
  }

  public playBounce(): void {
    if (!this.canPlay('bounce', 80)) return;
    this.playWoodClack(0.06, 'sfx');
  }

  public playDash(): void {
    this.playNoise(0.11, 0.06, 2200);
    this.playTone(440, 0.12, 'triangle', 0.06, 880);
  }

  public playPerfectDash(): void {
    this.playTempleBell(880, 0.095, 0.42);
    setTimeout(() => this.playTempleBell(1174.66, 0.08, 0.38), 60);
  }

  public playUlt(): void {
    this.playTone(120, 0.45, 'triangle', 0.12, 48);
    this.playTempleBell(587.33, 0.11, 0.72);
    setTimeout(() => this.playTempleBell(880, 0.09, 0.62), 90);
    this.playNoise(0.2, 0.09, 1400);
  }

  public playCoin(combo: number): void {
    if (!this.canPlay('coin', 35)) return;
    const note = COIN_PENTATONIC[Math.min(COIN_PENTATONIC.length - 1, Math.max(0, combo - 1))];
    this.playTempleBell(note, 0.05, 0.18);
  }

  public playHeal(): void {
    if (!this.canPlay('heal', 90)) return;
    this.playTempleBell(659.25, 0.055, 0.3);
  }

  public playBuy(): void {
    this.playWoodClack(0.08, 'sfx');
    setTimeout(() => this.playTempleBell(783.99, 0.05, 0.18), 45);
  }

  public playMerge(tier: 2 | 3): void {
    const base = tier === 3 ? 783.99 : 587.33;
    this.playWoodClack(0.08, 'sfx');
    this.playTempleBell(base, 0.09, 0.4);
    setTimeout(() => this.playTempleBell(base * 1.25, 0.09, 0.45), 90);
    setTimeout(() => this.playTempleBell(base * 1.5, 0.1, 0.6), 180);
  }

  public playWaveStart(isBoss: boolean): void {
    if (isBoss) {
      this.playTone(146.83, 0.45, 'triangle', 0.1, 82);
      this.playTempleBell(293.66, 0.1, 0.75);
    } else {
      this.playWoodClack(0.075, 'sfx');
      setTimeout(() => this.playWoodClack(0.09, 'sfx'), 110);
    }
  }

  public playWaveClear(): void {
    this.playTempleBell(587.33, 0.085, 0.4);
    setTimeout(() => this.playTempleBell(783.99, 0.085, 0.45), 110);
    setTimeout(() => this.playTempleBell(880.0, 0.1, 0.65), 220);
  }

  public playVictory(): void {
    const notes = [587.33, 659.25, 783.99, 1174.66];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTempleBell(n, 0.1, 0.65), i * 130);
    });
  }

  public playGameOver(): void {
    this.playTempleBell(329.63, 0.09, 0.5);
    setTimeout(() => this.playTempleBell(220.0, 0.1, 0.75), 220);
  }

  private startMusic(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    const cfg = COZY_TRACKS[this.biome] ?? COZY_TRACKS.meadow;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const track = COZY_TRACKS[this.biome] ?? COZY_TRACKS.meadow;
      const s = this.step % 32;

      // 1. Lush floating Rhodes/pad chords every 8 steps
      if (s % 8 === 0) {
        const chord = track.chords[Math.floor(s / 8) % track.chords.length];
        this.playCozyChord(chord, this.isShop ? 0.032 : 0.042, 1.85);
      }

      // 2. Warm kalimba melody
      const melodyNote = track.melody[s];
      if (melodyNote > 0) {
        const playInShop = !this.isShop || s % 2 === 0 || s % 8 === 3;
        if (playInShop) {
          const pitchMult = this.isBoss ? 1.059 : 1;
          this.playKalimba(
            melodyNote * pitchMult,
            this.isShop ? 0.085 : 0.115,
            this.isShop ? 0.62 : 0.46,
          );
        }
      }

      // 3. Warm soft upright/ukulele bass
      if (s % 4 === 0) {
        const bassFreq = track.bass[Math.floor(s / 4) % track.bass.length];
        this.playSoftBass(bassFreq, this.isShop ? 0.07 : 0.095, 0.52);
      } else if (!this.isShop && s % 4 === 2) {
        const bassFreq = track.bass[Math.floor(s / 4) % track.bass.length];
        this.playSoftBass(bassFreq * 1.5, 0.05, 0.34);
      }

      // 4. Gentle bongo & brushed shaker rhythm during Wave Combat (never in Shop)
      if (!this.isShop) {
        const hit = COZY_PERC_PATTERN[s % 16];
        if (hit === 1) {
          this.playSoftBongo(this.isBoss ? 0.09 : 0.075, s % 8 === 0 ? 155 : 185);
        } else if (hit === 2 && (this.isBoss || this.intensity >= 0.15 || s % 4 === 2)) {
          this.playSoftShaker(0.024);
        }
      }

      // 5. Sweet music-box celesta sparkle
      if (!this.isShop && (s === 12 || s === 28 || (this.intensity >= 0.4 && s === 20))) {
        const sparkleNote = melodyNote > 0 ? melodyNote : track.melody[0];
        if (sparkleNote > 0) {
          this.playCelesta(sparkleNote * 2, 0.045, 0.55);
        }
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

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && (this.musicEnabled || this.sfxEnabled)) {
      void this.ctx.resume();
    }
  }
}
