import { PALETTE, PLANTER_POT_HEIGHT, PLANTER_POT_WIDTH, WATERING_ENABLED } from '../../contracts/constants';
import type { PlanterData } from '../../contracts/types';
import { getIngredient } from '../../data/ingredients';
import { drawItemAnimation } from '../room/item-animation';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#5c3309';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.22, y - r * 0.22, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.22, y + r * 0.22, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.22, y + r * 0.22, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.22, y - r * 0.22, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawPlanterSprite(
  ctx: CanvasRenderingContext2D,
  planter: PlanterData | undefined,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): void {
  const isWatered = WATERING_ENABLED && !!planter?.watered;
  const potTex = getSurfaceTexture(
    isWatered ? './textures/plants/pot_wet.svg' : './textures/plants/pot_dry.svg',
    256,
  );
  if (potTex) {
    drawCenteredSprite(ctx, potTex, cx, cy + 14 * z, PLANTER_POT_WIDTH * z, PLANTER_POT_HEIGHT * z, 0.86);
  } else {
  // Ground AO shadow
  ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5 * z, 29 * z, 13 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Left terracotta box face
  ctx.fillStyle = '#cf7452';
  ctx.strokeStyle = '#4a2310';
  ctx.lineWidth = 1.8 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 24 * z, cy - 17 * z);
  ctx.lineTo(cx, cy - 5 * z);
  ctx.lineTo(cx, cy + 12 * z);
  ctx.lineTo(cx - 20 * z, cy + 2 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right shaded terracotta face
  ctx.fillStyle = '#a85336';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5 * z);
  ctx.lineTo(cx + 24 * z, cy - 17 * z);
  ctx.lineTo(cx + 20 * z, cy + 2 * z);
  ctx.lineTo(cx, cy + 12 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass decorative band across box
  ctx.strokeStyle = '#e6b145';
  ctx.lineWidth = 2.4 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 22 * z, cy - 6 * z);
  ctx.lineTo(cx, cy + 4 * z);
  ctx.lineTo(cx + 22 * z, cy - 6 * z);
  ctx.stroke();

  // Soil diamond top
  ctx.fillStyle = isWatered ? '#42281c' : '#634130';
  ctx.strokeStyle = '#4a2310';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 29 * z);
  ctx.lineTo(cx + 24 * z, cy - 17 * z);
  ctx.lineTo(cx, cy - 5 * z);
  ctx.lineTo(cx - 24 * z, cy - 17 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle rim highlight
  ctx.strokeStyle = '#f2a885';
  ctx.lineWidth = 1.6 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 22 * z, cy - 17 * z);
  ctx.lineTo(cx, cy - 27 * z);
  ctx.lineTo(cx + 22 * z, cy - 17 * z);
  ctx.stroke();
  }

  if (!planter || !planter.ingredientId) return;
  const ing = getIngredient(planter.ingredientId);
  const ratio = Math.max(0, Math.min(1, planter.progressSec / Math.max(0.1, planter.growDurationSec)));
  const sway = Math.sin(timeSec * 3 + cx * 0.05) * (planter.ready ? 3 : 1.2) * z;

  const herbTexUrl = planter.ready ? ing.textureUrl : (ing.textureUrlGrowing ?? ing.textureUrl);
  const herbTex = herbTexUrl ? getSurfaceTexture(herbTexUrl, 256) : null;
  const herbScale = 0.42 + ratio * 0.62;
  const drewHerbAnim = drawItemAnimation(ctx, {
    animation: ing.animation,
    happy: planter.ready,
    cx: cx + sway * 0.5,
    cy: cy - 14 * z,
    width: 46 * herbScale * z,
    height: 46 * herbScale * z,
    anchorY: 0.9,
    timeSec,
    phase: cx * 0.03,
  });
  if (drewHerbAnim) {
    // Flipbook plant drawn (growing clip until ready, ripe/happy clip when ready).
  } else if (herbTex) {
    drawCenteredSprite(ctx, herbTex, cx + sway * 0.5, cy - 14 * z, 46 * herbScale * z, 46 * herbScale * z, 0.9);
  } else {
  // Shaded stem
  ctx.strokeStyle = '#336136';
  ctx.lineWidth = 3.2 * z;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16 * z);
  ctx.quadraticCurveTo(cx + sway, cy - (25 + ratio * 14) * z, cx + sway * 1.2, cy - (23 + ratio * 22) * z);
  ctx.stroke();

  if (ratio >= 0.18) {
    const leafR = (6 + ratio * 6) * z;
    ctx.fillStyle = ing.color;
    ctx.strokeStyle = '#2d4224';
    ctx.lineWidth = 1.4 * z;
    ctx.beginPath();
    ctx.ellipse(cx - 9.5 * z + sway * 0.5, cy - (23 + ratio * 11) * z, leafR, leafR * 0.58, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 9.5 * z + sway * 0.5, cy - (23 + ratio * 11) * z, leafR, leafR * 0.58, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (ratio >= 0.52) {
    ctx.fillStyle = ing.color;
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 1.3 * z;
    ctx.beginPath();
    ctx.arc(cx - 8 * z + sway, cy - 35 * z, 5.5 * z, 0, Math.PI * 2);
    ctx.arc(cx + 8 * z + sway, cy - 35 * z, 5.5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ing.accentColor;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - (35 + ratio * 10) * z, (6.5 + (planter.ready ? 3 : 0)) * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(cx - 2 * z + sway, cy - (38 + ratio * 10) * z, 2.2 * z, 0, Math.PI * 2);
    ctx.fill();
  }
  }

  if (planter.ready) {
    const bob = Math.sin(timeSec * 4.5) * 4 * z;
    drawFourPointStar(ctx, cx, cy - 55 * z + bob, 9.5 * z, '#ffe66b');
    drawFourPointStar(ctx, cx + 12 * z, cy - 46 * z - bob * 0.5, 5.5 * z, '#fff9cc');
  } else {
    // Brass-rimmed circular timer badge
    const ax = cx;
    const ay = cy - 50 * z;
    ctx.beginPath();
    ctx.arc(ax, ay, 9.5 * z, 0, Math.PI * 2);
    ctx.fillStyle = '#4a2610';
    ctx.fill();
    ctx.strokeStyle = '#e0aa3e';
    ctx.lineWidth = 1.8 * z;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, 6.2 * z, -Math.PI * 0.5, -Math.PI * 0.5 + ratio * Math.PI * 2);
    ctx.strokeStyle = isWatered ? '#5ce1ff' : PALETTE.matcha;
    ctx.lineWidth = 3 * z;
    ctx.stroke();
  }
}
