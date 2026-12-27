import { PALETTE } from '../../contracts/constants';
import type { DecorId } from '../../contracts/ids';

export function drawMagicDecor(
  ctx: CanvasRenderingContext2D,
  decorId: DecorId,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): void {
  switch (decorId) {
    case 'velvet_cushion': {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 22 * z, 10 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b39bd9';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2 * z, 20 * z, 11 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f7e6ff';
      ctx.lineWidth = 2 * z;
      ctx.stroke();
      break;
    }
    case 'wind_chime': {
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2 * z);
      ctx.lineTo(cx, cy - 48 * z);
      ctx.lineTo(cx + 12 * z, cy - 48 * z);
      ctx.stroke();
      const sway = Math.sin(timeSec * 3.5) * 3 * z;
      ctx.fillStyle = '#84d4eb';
      ctx.beginPath();
      ctx.arc(cx + 12 * z + sway * 0.3, cy - 36 * z, 8 * z, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e0f8ff';
      ctx.fillRect(cx + 10 * z + sway, cy - 28 * z, 4 * z, 14 * z);
      break;
    }
    case 'crystal_lamp': {
      const floatY = Math.sin(timeSec * 2.8) * 4 * z;
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12 * z, 6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 157, 242, 0.32)';
      ctx.beginPath();
      ctx.arc(cx, cy - 30 * z + floatY, 18 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c89df2';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 46 * z + floatY);
      ctx.lineTo(cx + 10 * z, cy - 30 * z + floatY);
      ctx.lineTo(cx, cy - 14 * z + floatY);
      ctx.lineTo(cx - 10 * z, cy - 30 * z + floatY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffebf8';
      ctx.lineWidth = 2 * z;
      ctx.stroke();
      break;
    }
    case 'mini_bonsai': {
      ctx.fillStyle = '#9c6c4a';
      ctx.fillRect(cx - 14 * z, cy - 8 * z, 28 * z, 9 * z);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 5 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8 * z);
      ctx.quadraticCurveTo(cx - 6 * z, cy - 22 * z, cx + 4 * z, cy - 32 * z);
      ctx.stroke();
      ctx.fillStyle = '#5d9e60';
      ctx.beginPath();
      ctx.arc(cx - 8 * z, cy - 28 * z, 11 * z, 0, Math.PI * 2);
      ctx.arc(cx + 8 * z, cy - 32 * z, 12 * z, 0, Math.PI * 2);
      ctx.arc(cx, cy - 40 * z, 10 * z, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tea_banner': {
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3.5 * z;
      ctx.beginPath();
      ctx.moveTo(cx - 10 * z, cy + 4 * z);
      ctx.lineTo(cx - 10 * z, cy - 52 * z);
      ctx.stroke();
      const wave = Math.sin(timeSec * 3.2) * 3 * z;
      ctx.fillStyle = '#7ac4b2';
      ctx.beginPath();
      ctx.moveTo(cx - 9 * z, cy - 48 * z);
      ctx.lineTo(cx + 18 * z, cy - 44 * z + wave);
      ctx.lineTo(cx + 14 * z, cy - 28 * z + wave);
      ctx.lineTo(cx - 9 * z, cy - 24 * z);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fdf4d9';
      ctx.lineWidth = 2 * z;
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}
