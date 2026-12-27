import type { TrashEntity } from '../../contracts/types';

export function drawTrash(
  ctx: CanvasRenderingContext2D,
  trash: TrashEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): void {
  if (trash.kind === 'spill') {
    ctx.fillStyle = 'rgba(138, 198, 165, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * z, 16 * z, 8 * z, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - 4 * z, cy, 5 * z, 2 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (trash.kind === 'cup') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.7);
    ctx.fillStyle = '#fff5eb';
    ctx.strokeStyle = '#9c7a62';
    ctx.lineWidth = 1.6 * z;
    ctx.fillRect(-7 * z, -5 * z, 12 * z, 9 * z);
    ctx.strokeRect(-7 * z, -5 * z, 12 * z, 9 * z);
    ctx.restore();
  } else {
    ctx.fillStyle = '#c99363';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + (i * 6 - 9) * z, cy + ((i % 2) * 4 - 2) * z, 2.8 * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const glint = 0.4 + Math.sin(timeSec * 6 + cx) * 0.4;
  ctx.fillStyle = `rgba(255, 250, 200, ${glint})`;
  ctx.beginPath();
  ctx.arc(cx + 8 * z, cy - 6 * z, 2.8 * z, 0, Math.PI * 2);
  ctx.fill();
}
