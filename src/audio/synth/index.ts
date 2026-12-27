import sfxConfig from '../sfx.json';
import type { SfxId } from '../../contracts/ids';

interface ToneSpec {
  freq: number;
  endFreq: number;
  durationSec: number;
  wave: OscillatorType;
  volume: number;
  delaySec: number;
}

const SFX_MAP = sfxConfig.sfx as Record<SfxId, ToneSpec[]>;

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

  private tone(spec: ToneSpec): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime + spec.delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = spec.wave;
      osc.frequency.setValueAtTime(spec.freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, spec.endFreq), now + spec.durationSec);
      gain.gain.setValueAtTime(spec.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.durationSec);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + spec.durationSec + 0.01);
    } catch {
      // ignore playback error
    }
  }

  play(id: SfxId): void {
    const tones = SFX_MAP[id];
    if (!tones) return;
    for (const spec of tones) {
      this.tone(spec);
    }
  }

  startAmbient(): void {
    if (this.ambientTimer !== null) return;
    const { intervalMs, durationSec, volume, wave, notes } = sfxConfig.ambient;
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = notes[Math.floor(Math.random() * notes.length)];
      this.tone({
        freq: note,
        endFreq: note,
        durationSec,
        wave: wave as OscillatorType,
        volume,
        delaySec: 0,
      });
    }, intervalMs);
  }

  stopAmbient(): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }
}
