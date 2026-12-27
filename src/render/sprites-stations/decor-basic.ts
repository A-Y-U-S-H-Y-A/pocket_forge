import { PALETTE } from '../../contracts/constants';
import type { DecorId } from '../../contracts/ids';

export function drawBasicDecor(
  ctx: CanvasRenderingContext2D,
  decorId: DecorId,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): boolean {
  switch (decorId) {
    case 'pastel_rug': {
      ctx.fillStyle = '#f0b9c8';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 19 * z);
      ctx.lineTo(cx + 38 * z, cy);
      ctx.lineTo(cx, cy + 19 * z);
      ctx.lineTo(cx - 38 * z, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff2d6';
      ctx.lineWidth = 3 * z;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11 * z);
      ctx.lineTo(cx + 22 * z, cy);
      ctx.lineTo(cx, cy + 11 * z);
      ctx.lineTo(cx - 22 * z, cy);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2 * z;
      ctx.stroke();
      return true;
    }
    case 'paper_lantern': {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 14 * z, 6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2 * z);
      ctx.lineTo(cx, cy - 48 * z);
      ctx.lineTo(cx + 12 * z, cy - 48 * z);
      ctx.stroke();
      const glow = 0.25 + Math.sin(timeSec * 3) * 0.08;
      ctx.fillStyle = `rgba(255, 224, 130, ${glow})`;
      ctx.beginPath();
      ctx.arc(cx + 12 * z, cy - 35 * z, 20 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7d08a';
      ctx.beginPath();
      ctx.ellipse(cx + 12 * z, cy - 35 * z, 10 * z, 12 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d98f4a';
      ctx.lineWidth = 1.8 * z;
      ctx.stroke();
      return true;
    }
    case 'tea_bookshelf': {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5 * z, 28 * z, 11 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9d704f';
      ctx.fillRect(cx - 22 * z, cy - 52 * z, 44 * z, 54 * z);
      ctx.fillStyle = '#7d563b';
      ctx.fillRect(cx - 18 * z, cy - 46 * z, 36 * z, 12 * z);
      ctx.fillRect(cx - 18 * z, cy - 28 * z, 36 * z, 12 * z);
      const cols = ['#e88ea8', '#7ac4b2', '#f4d36a', '#a993d4'];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(cx - 15 * z + i * 8 * z, cy - 44 * z, 6 * z, 10 * z);
        ctx.fillRect(cx - 14 * z + i * 8 * z, cy - 26 * z, 6 * z, 10 * z);
      });
      return true;
    }
    case 'herb_barrel': {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 20 * z, 9 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b38259';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 12 * z, 16 * z, 18 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2.5 * z;
      ctx.stroke();
      ctx.fillStyle = '#74b078';
      ctx.beginPath();
      ctx.arc(cx - 5 * z, cy - 26 * z, 9 * z, 0, Math.PI * 2);
      ctx.arc(cx + 6 * z, cy - 27 * z, 8 * z, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }
    case 'flower_arch': {
      ctx.strokeStyle = '#7cb37d';
      ctx.lineWidth = 7 * z;
      ctx.beginPath();
      ctx.arc(cx, cy - 6 * z, 26 * z, Math.PI, 0);
      ctx.stroke();
      for (let i = 0; i <= 6; i += 1) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.fillStyle = i % 2 === 0 ? '#f5a6bf' : '#ffe1eb';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 26 * z, cy - 6 * z + Math.sin(a) * 26 * z, 5.5 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    default:
      return false;
  }
}
