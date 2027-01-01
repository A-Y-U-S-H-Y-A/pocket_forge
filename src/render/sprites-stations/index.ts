import { PALETTE } from '../../contracts/constants';
import type { StationEntity } from '../../contracts/types';
import { getDecor } from '../../data/decor';
import { drawItemAnimation } from '../room/item-animation';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';
import { drawBasicDecor } from './decor-basic';
import { drawMagicDecor } from './decor-magic';
import { drawKettleSprite } from './kettle';
import { drawPlanterSprite } from './planter';
import { drawRegisterSprite } from './register';
import { drawDisplayTableSprite } from './table';

export function drawStation(
  ctx: CanvasRenderingContext2D,
  station: StationEntity,
  cx: number,
  cy: number,
  zoom: number,
  timeSec: number,
  isSelected: boolean,
  hasBottledTea = false,
  registerPendingCoins = 0,
): void {
  if (isSelected) {
    // Flashing selection ring
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 6);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = PALETTE.highlightSelect;
    ctx.lineWidth = 3.5 * zoom;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * zoom, 36 * zoom, 17 * zoom, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  switch (station.type) {
    case 'planter':
      drawPlanterSprite(ctx, station.planter, cx, cy, zoom, timeSec);
      break;
    case 'kettle':
      drawKettleSprite(ctx, station.kettle, cx, cy, zoom, timeSec, station.variant);
      break;
    case 'display_table':
      drawDisplayTableSprite(ctx, station.display, cx, cy, zoom, timeSec, station.variant, hasBottledTea);
      break;
    case 'register':
      drawRegisterSprite(ctx, station, cx, cy, zoom, timeSec, registerPendingCoins);
      break;
    case 'decor': {
      if (!station.decorId) break;
      const def = getDecor(station.decorId);

      // Subtle animated ambient halo for glowing lamps & lanterns
      if (def.lightEffect === 'glow') {
        const pulse = 0.24 + Math.sin(timeSec * 2.8 + cx * 0.03) * 0.07;
        const g = ctx.createRadialGradient(cx, cy - 32 * zoom, 2 * zoom, cx, cy - 32 * zoom, 30 * zoom);
        g.addColorStop(0, `rgba(255, 228, 145, ${pulse})`);
        g.addColorStop(1, 'rgba(255, 195, 95, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 32 * zoom, 30 * zoom, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = def.textureUrl ? getSurfaceTexture(def.textureUrl, 256) : null;
      if (def.animation || tex) {
        const isRug = station.decorId === 'pastel_rug' || station.decorId === 'jade_rug';
        const isCushion = station.decorId === 'velvet_cushion' || station.decorId === 'emerald_cushion';
        const isArch = station.decorId === 'flower_arch';
        const isShelf = station.decorId === 'tea_bookshelf';
        const isFloating = station.decorId === 'crystal_lamp' || station.decorId === 'moon_lamp';
        const floatOff = isFloating ? Math.sin(timeSec * 2.8 + cx * 0.02) * 3.5 * zoom : 0;

        let drawW = 58 * zoom;
        let drawH = 66 * zoom;
        let anchorY = 0.88;
        let drawY = cy + 8 * zoom + floatOff;
        if (isRug) {
          drawW = 86 * zoom; drawH = 48 * zoom; anchorY = 0.5; drawY = cy;
        } else if (isCushion) {
          drawW = 52 * zoom; drawH = 35 * zoom; anchorY = 0.65; drawY = cy + 4 * zoom;
        } else if (isArch) {
          drawW = 72 * zoom; drawH = 54 * zoom; anchorY = 0.88; drawY = cy + 6 * zoom;
        } else if (isShelf) {
          drawW = 68 * zoom; drawH = 75 * zoom; anchorY = 0.88; drawY = cy + 12 * zoom;
        }

        const drewAnim = drawItemAnimation(ctx, {
          animation: def.animation,
          cx,
          cy: drawY,
          width: drawW,
          height: drawH,
          anchorY,
          timeSec,
          phase: cx * 0.02,
        });
        if (drewAnim) break;
        if (tex) {
          drawCenteredSprite(ctx, tex, cx, drawY, drawW, drawH, anchorY);
          break;
        }
      }
      if (!drawBasicDecor(ctx, station.decorId, cx, cy, zoom, timeSec)) {
        drawMagicDecor(ctx, station.decorId, cx, cy, zoom, timeSec);
      }
      break;
    }
  }
}
