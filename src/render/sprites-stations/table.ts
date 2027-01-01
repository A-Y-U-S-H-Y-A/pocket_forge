import type { DisplayData } from '../../contracts/types';
import { getStationVariant } from '../../data/stations';
import { getTea } from '../../data/teas';
import { drawItemAnimation } from '../room/item-animation';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

export function drawDisplayTableSprite(
  ctx: CanvasRenderingContext2D,
  display: DisplayData | undefined,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  variant?: string,
  showPlaceHint = false,
): void {
  const varDef = getStationVariant('display_table', variant);
  const tex = getSurfaceTexture(varDef.textureUrl, 256);
  const drewAnim = drawItemAnimation(ctx, {
    animation: varDef.animation,
    happy: showPlaceHint,
    cx,
    cy: cy + 16 * z,
    width: 78 * z,
    height: 68 * z,
    anchorY: 0.88,
    timeSec,
    phase: cx * 0.01,
  });
  if (drewAnim) {
    // Flipbook frames drawn instead of the static table texture.
  } else if (tex) {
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

  const visibleSlots = display ? display.slots.filter((cup) => (cup.quantity ?? 1) > 0) : [];
  if (!display || display.slots.length === 0 || visibleSlots.length === 0) {
    if (showPlaceHint) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2);
      const bob = Math.sin(timeSec * 3.4) * 3.5 * z;
      ctx.save();
      // Soft pulsing golden oval ring on the tabletop
      ctx.fillStyle = `rgba(255, 224, 112, ${0.14 + pulse * 0.14})`;
      ctx.strokeStyle = `rgba(255, 218, 96, ${0.52 + pulse * 0.36})`;
      ctx.lineWidth = Math.max(1.5, 2.2 * z);
      ctx.beginPath();
      ctx.ellipse(cx, cy - 18 * z, (20 + pulse * 2.5) * z, (10 + pulse * 1.3) * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle floating translucent circle/plus icon (+) above the table
      const iy = cy - 42 * z + bob;
      const ir = 10.5 * z;
      ctx.fillStyle = `rgba(255, 246, 214, ${0.62 + pulse * 0.2})`;
      ctx.strokeStyle = `rgba(118, 72, 22, ${0.62 + pulse * 0.22})`;
      ctx.lineWidth = Math.max(1.3, 1.8 * z);
      ctx.beginPath();
      ctx.arc(cx, iy, ir, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const arm = 4.8 * z;
      ctx.strokeStyle = `rgba(102, 54, 16, ${0.78 + pulse * 0.2})`;
      ctx.lineWidth = Math.max(1.8, 2.4 * z);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - arm, iy);
      ctx.lineTo(cx + arm, iy);
      ctx.moveTo(cx, iy - arm);
      ctx.lineTo(cx, iy + arm);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  const offsets =
    visibleSlots.length === 1
      ? [{ x: 0, y: -15 }]
      : [
          { x: -16, y: -14 },
          { x: 16, y: -14 },
          { x: 0, y: -23 },
        ];
  visibleSlots.forEach((cup, idx) => {
    const off = offsets[idx] ?? offsets[0];
    const tx = cx + off.x * z;
    const ty = cy + off.y * z;
    const tea = getTea(cup.teaId);
    // Stock-stage picture: full bottle >50% remaining, half 34-50%, low <34% (0 is filtered out above).
    const stockRatio = tea.brewQuantity > 0 ? (cup.quantity ?? 1) / tea.brewQuantity : 1;
    const stageUrl =
      stockRatio > 0.5
        ? tea.textureUrl
        : stockRatio >= 0.34
          ? (tea.textureUrlHalf ?? tea.textureUrl)
          : (tea.textureUrlLow ?? tea.textureUrlHalf ?? tea.textureUrl);
    const cupTex = stageUrl ? getSurfaceTexture(stageUrl, 256) : null;

    const cupSize = visibleSlots.length === 1 ? 48 * z : 34 * z;
    const drewCupAnim = drawItemAnimation(ctx, {
      animation: tea.animation,
      happy: cup.quality === 'perfect',
      cx: tx,
      cy: ty + 3 * z,
      width: cupSize,
      height: cupSize,
      anchorY: 0.82,
      timeSec,
      phase: idx * 0.7,
    });
    if (!drewCupAnim && cupTex) {
      // Crisp, large high-resolution custom tea cup SVG sitting squarely on the tabletop
      drawCenteredSprite(ctx, cupTex, tx, ty + 3 * z, cupSize, cupSize, 0.82);
    }

    // Soft rising steam curl above the cup rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = Math.max(1.2, 1.7 * z);
    ctx.lineCap = 'round';
    const sOff = Math.sin(timeSec * 3.5 + idx) * 2.5 * z;
    const rimY = ty - (visibleSlots.length === 1 ? 24 : 16) * z;
    ctx.beginPath();
    ctx.moveTo(tx + sOff, rimY);
    ctx.quadraticCurveTo(tx - 4 * z, rimY - 6 * z, tx + sOff * 0.5, rimY - 12 * z);
    ctx.stroke();

    // Clear brass-bordered stack quantity badge for multi-cup brews
    const qty = cup.quantity ?? 1;
    if (qty > 1) {
      const label = `×${qty}`;
      ctx.font = `900 ${Math.max(10, Math.round(11 * z))}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const bx = tx + 13 * z;
      const by = ty - 2 * z;
      ctx.fillStyle = '#4e2710';
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = Math.max(1.2, 1.5 * z);
      ctx.beginPath();
      ctx.roundRect(bx - tw * 0.5 - 4 * z, by - 7 * z, tw + 8 * z, 14 * z, 7 * z);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9de';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by + 0.5 * z);
    }

    if (cup.quality === 'perfect') {
      const r = (5.2 + Math.sin(timeSec * 6 + idx) * 1.1) * z;
      const sx = tx - 16 * z;
      const sy = ty - 24 * z;
      ctx.fillStyle = '#ffe66b';
      ctx.strokeStyle = '#754408';
      ctx.lineWidth = 1.1 * z;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });
}
