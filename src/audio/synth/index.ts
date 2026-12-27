import type { SfxId } from '../../contracts/ids';

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export class TeaAudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientTimer: number | null = null;

  unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // ignore audio unlock errors
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delaySec = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // ignore playback error
    }
  }

  play(id: SfxId): void {
    switch (id) {
      case 'pop': this.tone(520, 740, 0.07, 'sine', 0.07); break;
      case 'coin':
        this.tone(988, 988, 0.14, 'sine', 0.08, 0);
        this.tone(1318, 1318, 0.18, 'sine', 0.08, 0.06);
        break;
      case 'plant': this.tone(280, 390, 0.1, 'triangle', 0.09); break;
      case 'harvest':
        [523, 659, 784].forEach((f, i) => this.tone(f, f * 1.04, 0.12, 'triangle', 0.08, i * 0.05));
        break;
      case 'brewStart': this.tone(240, 320, 0.14, 'sine', 0.08); break;
      case 'mixGood': this.tone(587, 784, 0.14, 'sine', 0.09); break;
      case 'mixPerfect':
        [587, 784, 988, 1175].forEach((f, i) => this.tone(f, f, 0.18, 'sine', 0.09, i * 0.055));
        break;
      case 'mixMiss': this.tone(240, 170, 0.16, 'triangle', 0.08); break;
      case 'serve':
        this.tone(659, 659, 0.14, 'sine', 0.08, 0);
        this.tone(880, 880, 0.18, 'sine', 0.08, 0.06);
        break;
      case 'effect':
        [740, 988, 1480].forEach((f, i) => this.tone(f, f * 1.05, 0.22, 'sine', 0.07, i * 0.06));
        break;
      case 'levelUp':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.24, 'triangle', 0.1, i * 0.08));
        break;
      case 'clean': this.tone(460, 820, 0.09, 'sine', 0.07); break;
      case 'pet':
        this.tone(620, 920, 0.08, 'sine', 0.07, 0);
        this.tone(760, 1040, 0.09, 'sine', 0.07, 0.07);
        break;
      case 'buy':
        this.tone(440, 440, 0.1, 'triangle', 0.08, 0);
        this.tone(587, 587, 0.12, 'triangle', 0.08, 0.05);
        break;
      case 'error':
        this.tone(200, 180, 0.08, 'triangle', 0.08, 0);
        this.tone(160, 140, 0.1, 'triangle', 0.08, 0.07);
        break;
      case 'questDone':
        [523, 659, 784, 988, 1318].forEach((f, i) => this.tone(f, f, 0.24, 'sine', 0.09, i * 0.07));
        break;
    }
  }

  startAmbient(): void {
    if (this.ambientTimer !== null) return;
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      this.tone(note, note, 0.7, 'sine', 0.022, 0);
    }, 1800);
  }

  stopAmbient(): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }
}
