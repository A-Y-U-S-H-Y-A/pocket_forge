import type { TrashEntity } from '../../contracts/types';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

const TRASH_TEX: Record<TrashEntity['kind'], string> = {
  spill: './textures/trash/spill.svg',
  cup: './textures/trash/cup.svg',
  crumbs: './textures/trash/crumbs.svg',
};

export function drawTrash(
  ctx: CanvasRenderingContext2D,
  trash: TrashEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): void {
  const tex = getSurfaceTexture(TRASH_TEX[trash.kind], 160);
  if (tex) {
    const w = trash.kind === 'spill' ? 40 * z : 34 * z;
    const h = trash.kind === 'cup' ? 28 * z : 24 * z;
    drawCenteredSprite(ctx, tex, cx, cy + 4 * z, w, h, 0.55);
  } else if (trash.kind === 'spill') {
    ctx.fillStyle = 'rgba(72, 138, 102, 0.78)';
    ctx.strokeStyle = '#2c5942';
    ctx.lineWidth = 1.6 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * z, 16 * z, 8 * z, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 255, 232, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 4.5 * z, cy - 0.5 * z, 5 * z, 2.2 * z, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (trash.kind === 'cup') {
    ctx.fillStyle = 'rgba(38, 16, 6, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * z, 12 * z, 5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.72);
    // Tiny porcelain handle
    ctx.strokeStyle = '#5c3315';
    ctx.lineWidth = 2.6 * z;
    ctx.beginPath();
    ctx.arc(6 * z, 0, 3.2 * z, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = '#5c3315';
    ctx.lineWidth = 1.6 * z;
    ctx.beginPath();
    ctx.roundRect(-7 * z, -5 * z, 13 * z, 10 * z, [1.5 * z, 1.5 * z, 4 * z, 4 * z]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = '#c48652';
    ctx.strokeStyle = '#4a260f';
    ctx.lineWidth = 1.3 * z;
    const pts = [
      { x: -8, y: -1, r: 3.1 },
      { x: -1, y: 3, r: 2.6 },
      { x: 5, y: -2, r: 3.3 },
      { x: 9, y: 3, r: 2.4 },
    ];
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(cx + p.x * z, cy + p.y * z, p.r * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Crisp 4-point sparkle glint inviting cleanup
  const glint = 0.5 + Math.sin(timeSec * 6 + cx) * 0.4;
  const gx = cx + 9 * z;
  const gy = cy - 7 * z;
  const r = 4.5 * z * (0.75 + glint * 0.45);
  ctx.fillStyle = `rgba(255, 246, 176, ${glint})`;
  ctx.beginPath();
  ctx.moveTo(gx, gy - r);
  ctx.lineTo(gx + r * 0.3, gy - r * 0.3);
  ctx.lineTo(gx + r, gy);
  ctx.lineTo(gx + r * 0.3, gy + r * 0.3);
  ctx.lineTo(gx, gy + r);
  ctx.lineTo(gx - r * 0.3, gy + r * 0.3);
  ctx.lineTo(gx - r, gy);
  ctx.lineTo(gx - r * 0.3, gy - r * 0.3);
  ctx.closePath();
  ctx.fill();
}
