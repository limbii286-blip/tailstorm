const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
const MELODY_NOTES = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 659.25, 523.25, 392.0,
  440.0, 523.25, 587.33, 659.25,
  783.99, 659.25, 587.33, 523.25,
];

export class SoundManager {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private step = 0;
  private isBoss = false;
  private isShop = false;

  public setPrefs(sfx: boolean, music: boolean): void {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    if (!music) {
      this.stopMusic();
    } else if (this.ctx) {
      this.startMusic();
    }
  }

  public setMusicMood(isBoss: boolean, isShop: boolean): void {
    this.isBoss = isBoss;
    this.isShop = isShop;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
  ): void {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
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
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playAttack(style: string): void {
    if (style === 'chain_lightning' || style === 'storm_zone') {
      this.playTone(620, 0.08, 'sawtooth', 0.04, 340);
    } else if (style === 'spin_slash' || style === 'boomerang') {
      this.playTone(320, 0.09, 'triangle', 0.05, 520);
    } else {
      this.playTone(480, 0.06, 'sine', 0.035, 320);
    }
  }

  public playHit(isCrit: boolean): void {
    if (isCrit) {
      this.playTone(760, 0.09, 'triangle', 0.06, 980);
    } else {
      this.playTone(240, 0.045, 'square', 0.02, 140);
    }
  }

  public playEnemyPop(isBoss: boolean): void {
    if (isBoss) {
      this.playTone(180, 0.45, 'sawtooth', 0.12, 55);
      this.playTone(523.25, 0.35, 'triangle', 0.1, 1046.5);
    } else {
      this.playTone(340, 0.1, 'triangle', 0.06, 160);
    }
  }

  public playHeroHurt(): void {
    this.playTone(170, 0.16, 'sawtooth', 0.09, 85);
  }

  public playBounce(): void {
    this.playTone(290, 0.08, 'sine', 0.06, 410);
  }

  public playDash(): void {
    this.playTone(380, 0.14, 'triangle', 0.07, 740);
  }

  public playCoin(combo: number): void {
    const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1))];
    this.playTone(note, 0.11, 'sine', 0.07, note * 1.15);
  }

  public playHeal(): void {
    this.playTone(523.25, 0.14, 'sine', 0.06, 783.99);
  }

  public playBuy(): void {
    this.playTone(440, 0.09, 'triangle', 0.08, 660);
  }

  public playMerge(tier: 2 | 3): void {
    const base = tier === 3 ? 659.25 : 523.25;
    this.playTone(base, 0.14, 'triangle', 0.1);
    setTimeout(() => this.playTone(base * 1.25, 0.16, 'triangle', 0.1), 80);
    setTimeout(() => this.playTone(base * 1.5, 0.24, 'triangle', 0.12), 160);
  }

  public playWaveStart(isBoss: boolean): void {
    if (isBoss) {
      this.playTone(220, 0.35, 'sawtooth', 0.09, 140);
    } else {
      this.playTone(440, 0.14, 'triangle', 0.07, 587.33);
    }
  }

  public playWaveClear(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.09);
    setTimeout(() => this.playTone(659.25, 0.12, 'triangle', 0.09), 90);
    setTimeout(() => this.playTone(783.99, 0.22, 'triangle', 0.11), 180);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.25, 'triangle', 0.1), i * 110);
    });
  }

  public playGameOver(): void {
    this.playTone(330, 0.22, 'sawtooth', 0.08, 220);
    setTimeout(() => this.playTone(220, 0.35, 'sawtooth', 0.08, 120), 180);
  }

  private startMusic(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const vol = this.isShop ? 0.018 : 0.03;
      const freq = MELODY_NOTES[this.step % MELODY_NOTES.length] * (this.isBoss ? 1.122 : 1);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);

      // Gentle bass pulse on even steps
      if (this.step % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(freq * 0.25, now);
        bGain.gain.setValueAtTime(vol * 0.9, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        bass.connect(bGain);
        bGain.connect(this.ctx.destination);
        bass.start(now);
        bass.stop(now + 0.25);
      }

      this.step++;
    }, 240);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
