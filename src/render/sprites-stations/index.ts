import { PALETTE } from '../../contracts/constants';
import type { StationEntity } from '../../contracts/types';
import { drawBasicDecor } from './decor-basic';
import { drawMagicDecor } from './decor-magic';
import { drawKettleSprite } from './kettle';
import { drawPlanterSprite } from './planter';
import { drawDisplayTableSprite } from './table';

export function drawStation(
  ctx: CanvasRenderingContext2D,
  station: StationEntity,
  cx: number,
  cy: number,
  zoom: number,
  timeSec: number,
  isSelected: boolean,
): void {
  if (isSelected) {
    ctx.strokeStyle = PALETTE.highlightSelect;
    ctx.lineWidth = 3.5 * zoom;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * zoom, 36 * zoom, 17 * zoom, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  switch (station.type) {
    case 'planter':
      drawPlanterSprite(ctx, station.planter, cx, cy, zoom, timeSec);
      break;
    case 'kettle':
      drawKettleSprite(ctx, station.kettle, cx, cy, zoom, timeSec);
      break;
    case 'display_table':
      drawDisplayTableSprite(ctx, station.display, cx, cy, zoom, timeSec);
      break;
    case 'decor':
      if (station.decorId && !drawBasicDecor(ctx, station.decorId, cx, cy, zoom, timeSec)) {
        drawMagicDecor(ctx, station.decorId, cx, cy, zoom, timeSec);
      }
      break;
  }
}
