import {
  MIX_GAME_ENABLED,
  MIX_GOOD_HALF_WIDTH,
  MIX_GOOD_MULTIPLIER,
  MIX_PERFECT_HALF_WIDTH,
  MIX_PERFECT_MULTIPLIER,
} from '../../contracts/constants';
import type { StationEntity } from '../../contracts/types';

export interface MixBarRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getMixBarRect(cx: number, cy: number, zoom: number): MixBarRect {
  const w = 124 * zoom;
  const h = 22 * zoom;
  return { x: cx - w * 0.5, y: cy - 86 * zoom, w, h };
}

export function isPointInMixBar(px: number, py: number, rect: MixBarRect): boolean {
  const pad = 12;
  return px >= rect.x - pad && px <= rect.x + rect.w + pad && py >= rect.y - pad - 14 && py <= rect.y + rect.h + pad;
}

export function drawMixBarOverlay(
  ctx: CanvasRenderingContext2D,
  station: StationEntity,
  cx: number,
  cy: number,
  zoom: number,
  timeSec: number,
): void {
  if (!MIX_GAME_ENABLED) return;

  const k = station.type === 'kettle' ? station.kettle : undefined;
  if (!k || !k.teaId || k.ready || k.mixAttempted) return;

  const r = getMixBarRect(cx, cy, zoom);
  ctx.save();

  const goodPct = Math.round((MIX_GOOD_MULTIPLIER - 1) * 100);
  const perfPct = Math.round((MIX_PERFECT_MULTIPLIER - 1) * 100);

  // Embossed gold serif label
  const pulse = 0.85 + Math.sin(timeSec * 8) * 0.15;
  ctx.globalAlpha = pulse;
  ctx.font = `900 ${Math.max(12, Math.round(13 * zoom))}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#3d1c0a';
  const titleText = `TAP TO STIR! (+${perfPct}%)`;
  ctx.strokeText(titleText, cx, r.y - 7 * zoom);
  ctx.fillStyle = '#ffe980';
  ctx.fillText(titleText, cx, r.y - 7 * zoom);
  ctx.globalAlpha = 1;

  // Mahogany outer bezel with brass stroke
  ctx.fillStyle = '#47220d';
  ctx.strokeStyle = '#e0a938';
  ctx.lineWidth = 2.8 * zoom;
  ctx.beginPath();
  ctx.roundRect(r.x - 3 * zoom, r.y - 3 * zoom, r.w + 6 * zoom, r.h + 6 * zoom, 12 * zoom);
  ctx.fill();
  ctx.stroke();

  // Clip inner gauge tube
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 8 * zoom);
  ctx.clip();

  // Outer ruby miss track
  const bg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  bg.addColorStop(0, '#cf5144');
  bg.addColorStop(1, '#7a2019');
  ctx.fillStyle = bg;
  ctx.fillRect(r.x, r.y, r.w, r.h);

  // Good amber/lime zone
  const goodLeft = Math.max(0, k.mixSweetCenter - MIX_GOOD_HALF_WIDTH);
  const goodRight = Math.min(1, k.mixSweetCenter + MIX_GOOD_HALF_WIDTH);
  ctx.fillStyle = '#f2c146';
  ctx.fillRect(r.x + goodLeft * r.w, r.y, (goodRight - goodLeft) * r.w, r.h);

  // Perfect emerald gem zone
  const perfLeft = Math.max(0, k.mixSweetCenter - MIX_PERFECT_HALF_WIDTH);
  const perfRight = Math.min(1, k.mixSweetCenter + MIX_PERFECT_HALF_WIDTH);
  const pg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  pg.addColorStop(0, '#96f26b');
  pg.addColorStop(1, '#26801c');
  ctx.fillStyle = pg;
  ctx.fillRect(r.x + perfLeft * r.w, r.y, (perfRight - perfLeft) * r.w, r.h);

  // Top glossy glass sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(r.x, r.y, r.w, r.h * 0.42);
  ctx.restore();

  // Gleaming golden diamond pointer
  const nx = r.x + Math.max(0, Math.min(1, k.mixNeedlePos)) * r.w;
  const ny = r.y + r.h * 0.5;
  ctx.fillStyle = '#fff9d6';
  ctx.strokeStyle = '#3d1c0a';
  ctx.lineWidth = 2.2 * zoom;
  ctx.beginPath();
  ctx.moveTo(nx, ny - r.h * 0.72);
  ctx.lineTo(nx + 7 * zoom, ny);
  ctx.lineTo(nx, ny + r.h * 0.72);
  ctx.lineTo(nx - 7 * zoom, ny);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle reward sub-caption underneath the bar
  const subText = `GOOD +${goodPct}% · PERFECT +${perfPct}%`;
  ctx.font = `800 ${Math.max(9, Math.round(10 * zoom))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3d1c0a';
  ctx.strokeText(subText, cx, r.y + r.h + 6 * zoom);
  ctx.fillStyle = '#fff5d1';
  ctx.fillText(subText, cx, r.y + r.h + 6 * zoom);

  ctx.restore();
}
