import type { DisplayData } from '../../contracts/types';
import { getStationVariant } from '../../data/stations';
import { getTea } from '../../data/teas';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

export function drawDisplayTableSprite(
  ctx: CanvasRenderingContext2D,
  display: DisplayData | undefined,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  variant?: string,
): void {
  const varDef = getStationVariant('display_table', variant);
  const tex = getSurfaceTexture(varDef.textureUrl, 256);
  if (tex) {
    drawCenteredSprite(ctx, tex, cx, cy + 16 * z, 78 * z, 68 * z, 0.88);
  } else {
  // Ground shadow
  ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8 * z, 36 * z, 15 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turned mahogany legs
  ctx.fillStyle = '#5c3014';
  ctx.strokeStyle = '#361a09';
  ctx.lineWidth = 1.4 * z;
  ctx.fillRect(cx - 25 * z, cy - 12 * z, 6 * z, 21 * z);
  ctx.strokeRect(cx - 25 * z, cy - 12 * z, 6 * z, 21 * z);
  ctx.fillRect(cx + 19 * z, cy - 12 * z, 6 * z, 21 * z);
  ctx.strokeRect(cx + 19 * z, cy - 12 * z, 6 * z, 21 * z);

  // Draped scalloped lace apron
  ctx.fillStyle = '#e5cfb3';
  ctx.strokeStyle = '#633719';
  ctx.lineWidth = 1.8 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 35 * z, cy - 18 * z);
  ctx.lineTo(cx, cy - 1 * z);
  ctx.lineTo(cx + 35 * z, cy - 18 * z);
  ctx.lineTo(cx + 35 * z, cy - 8 * z);
  ctx.lineTo(cx, cy + 9 * z);
  ctx.lineTo(cx - 35 * z, cy - 8 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold embroidered border stripe
  ctx.strokeStyle = '#d99e32';
  ctx.lineWidth = 1.8 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 34 * z, cy - 11 * z);
  ctx.lineTo(cx, cy + 6 * z);
  ctx.lineTo(cx + 34 * z, cy - 11 * z);
  ctx.stroke();

  // Cream linen tabletop diamond
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = '#75411f';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 35 * z);
  ctx.lineTo(cx + 35 * z, cy - 18 * z);
  ctx.lineTo(cx, cy - 1 * z);
  ctx.lineTo(cx - 35 * z, cy - 18 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft rose inner doily runner
  ctx.fillStyle = 'rgba(218, 118, 140, 0.28)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 29 * z);
  ctx.lineTo(cx + 23 * z, cy - 18 * z);
  ctx.lineTo(cx, cy - 7 * z);
  ctx.lineTo(cx - 23 * z, cy - 18 * z);
  ctx.closePath();
  ctx.fill();
  }

  if (!display) return;
  const offsets =
    display.slots.length === 1
      ? [{ x: 0, y: -20 }]
      : [
          { x: -13, y: -17 },
          { x: 12, y: -16 },
          { x: 0, y: -25 },
        ];
  display.slots.forEach((cup, idx) => {
    const off = offsets[idx] ?? offsets[0];
    const tx = cx + off.x * z;
    const ty = cy + off.y * z;
    const tea = getTea(cup.teaId);

    // Gold-rimmed porcelain saucer
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = '#c9932e';
    ctx.lineWidth = 1.6 * z;
    ctx.beginPath();
    ctx.ellipse(tx, ty + 3 * z, 9.5 * z, 4.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cup body
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = '#5c3315';
    ctx.lineWidth = 1.4 * z;
    ctx.beginPath();
    ctx.roundRect(tx - 6.5 * z, ty - 5 * z, 13 * z, 8.5 * z, [1.5 * z, 1.5 * z, 5 * z, 5 * z]);
    ctx.fill();
    ctx.stroke();

    // Tea surface inside cup
    ctx.fillStyle = tea.color;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 4.5 * z, 5.8 * z, 2.2 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny rising steam curl
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.3 * z;
    const sOff = Math.sin(timeSec * 3.5 + idx) * 2 * z;
    ctx.beginPath();
    ctx.moveTo(tx + sOff, ty - 7 * z);
    ctx.quadraticCurveTo(tx - 3 * z, ty - 11 * z, tx + sOff * 0.5, ty - 15 * z);
    ctx.stroke();

    // Stack quantity badge for multi-cup brews
    const qty = cup.quantity ?? 1;
    if (qty > 1) {
      const label = `×${qty}`;
      ctx.font = `800 ${Math.max(8, Math.round(9 * z))}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const bx = tx + 2 * z;
      const by = ty + 4 * z;
      ctx.fillStyle = '#4e2710';
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = 1.2 * z;
      ctx.beginPath();
      ctx.roundRect(bx - tw * 0.5 - 3 * z, by - 5.5 * z, tw + 6 * z, 11 * z, 5 * z);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9de';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by);
    }

    if (cup.quality === 'perfect') {
      const r = (4 + Math.sin(timeSec * 6 + idx) * 1) * z;
      ctx.fillStyle = '#ffe66b';
      ctx.strokeStyle = '#754408';
      ctx.lineWidth = 1 * z;
      ctx.beginPath();
      ctx.moveTo(tx + 7 * z, ty - 10 * z - r);
      ctx.lineTo(tx + 7 * z + r * 0.35, ty - 10 * z - r * 0.35);
      ctx.lineTo(tx + 7 * z + r, ty - 10 * z);
      ctx.lineTo(tx + 7 * z + r * 0.35, ty - 10 * z + r * 0.35);
      ctx.lineTo(tx + 7 * z, ty - 10 * z + r);
      ctx.lineTo(tx + 7 * z - r * 0.35, ty - 10 * z + r * 0.35);
      ctx.lineTo(tx + 7 * z - r, ty - 10 * z);
      ctx.lineTo(tx + 7 * z - r * 0.35, ty - 10 * z - r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });
}
