import type { FloatingText, Particle, ParticleKind } from '../../contracts/types';

const MAX_PARTICLES = 220;

export class FxLayer {
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];

  spawnBurst(x: number, y: number, kind: ParticleKind, color: string, count = 8): void {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = kind === 'steam' || kind === 'zzz' ? 16 + Math.random() * 14 : 38 + Math.random() * 44;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: kind === 'steam' || kind === 'zzz' ? (Math.random() - 0.5) * 16 : Math.cos(angle) * speed,
        vy: kind === 'steam' || kind === 'zzz' || kind === 'bubble' ? -speed : Math.sin(angle) * speed - 22,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        size: 4 + Math.random() * 4,
        color,
        kind,
      });
    }
  }

  spawnText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.texts.push({ x, y, vy: -38, text, color, life: 1.2, maxLife: 1.2, scale });
  }

  update(dtSec: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if (p.kind === 'sparkle' || p.kind === 'coin' || p.kind === 'heart') {
        p.vy += 60 * dtSec;
      }
      p.life -= dtSec;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i -= 1) {
      const t = this.texts[i];
      t.y += t.vy * dtSec;
      t.life -= dtSec;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'zzz') {
        ctx.font = `900 ${Math.round(p.size * 2)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Z', p.x, p.y);
      } else if (p.kind === 'heart') {
        const r = p.size * 0.9;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + r * 0.7);
        ctx.bezierCurveTo(p.x - r * 1.2, p.y - r * 0.1, p.x - r * 0.8, p.y - r * 1.1, p.x, p.y - r * 0.35);
        ctx.bezierCurveTo(p.x + r * 0.8, p.y - r * 1.1, p.x + r * 1.2, p.y - r * 0.1, p.x, p.y + r * 0.7);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'sparkle') {
        const r = p.size * 1.05;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r);
        ctx.lineTo(p.x + r * 0.28, p.y - r * 0.28);
        ctx.lineTo(p.x + r, p.y);
        ctx.lineTo(p.x + r * 0.28, p.y + r * 0.28);
        ctx.lineTo(p.x, p.y + r);
        ctx.lineTo(p.x - r * 0.28, p.y + r * 0.28);
        ctx.lineTo(p.x - r, p.y);
        ctx.lineTo(p.x - r * 0.28, p.y - r * 0.28);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'petal' || p.kind === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.life * 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.max(0, Math.min(1, t.life / t.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(15.5 * t.scale)}px Georgia, serif`;
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = '#3b1c0a';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  clear(): void {
    this.particles = [];
    this.texts = [];
  }
}
