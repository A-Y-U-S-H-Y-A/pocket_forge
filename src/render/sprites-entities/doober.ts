import type { DooberEntity } from '../../contracts/types';

const KIND_STYLE: Record<DooberEntity['kind'], { bg: string; fg: string; label: string }> = {
  coin: { bg: '#ffd94d', fg: '#7a4613', label: 'c' },
  xp: { bg: '#c9a0ff', fg: '#3d1a66', label: 'XP' },
  reputation: { bg: '#9cf0b3', fg: '#14532d', label: '★' },
  jade: { bg: '#69f0d2', fg: '#0b4f42', label: '◆' },
  herb: { bg: '#8ad9a4', fg: '#14532d', label: '❧' },
};

export function drawDoober(
  ctx: CanvasRenderingContext2D,
  doober: DooberEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): void {
  const style = KIND_STYLE[doober.kind];
  const bob = Math.sin(timeSec * 3.2 + cx * 0.05 + cy * 0.03) * 4 * z;
  const by = cy - 16 * z + bob;
  // Blink as expiry nears so players know to hurry.
  const remainMs = doober.expiresAt - Date.now();
  const urgent = remainMs > 0 && remainMs < 10000 && Math.sin(timeSec * 10) < 0;

  ctx.save();
  if (urgent) ctx.globalAlpha = 0.45;

  // Ground shadow
  ctx.fillStyle = 'rgba(38, 16, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5 * z, 13 * z, 5.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing glow halo
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4 + cx * 0.04);
  ctx.fillStyle = `rgba(255, 246, 176, ${0.22 + pulse * 0.18})`;
  ctx.beginPath();
  ctx.arc(cx, by, (17 + pulse * 2.5) * z, 0, Math.PI * 2);
  ctx.fill();

  // Badge
  ctx.fillStyle = style.bg;
  ctx.strokeStyle = '#4a2610';
  ctx.lineWidth = 1.8 * z;
  ctx.beginPath();
  ctx.arc(cx, by, 11.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = style.fg;
  ctx.font = `900 ${Math.max(10, Math.round((doober.kind === 'xp' ? 10 : 14) * z))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.label, cx, by + 0.5 * z);
  ctx.restore();
}
