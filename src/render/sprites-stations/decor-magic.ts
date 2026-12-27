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
      ctx.fillStyle = 'rgba(38, 16, 6, 0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 23 * z, 10.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      const cGrad = ctx.createRadialGradient(cx - 5 * z, cy - 6 * z, 3 * z, cx, cy - 2 * z, 22 * z);
      cGrad.addColorStop(0, '#d8c3f5');
      cGrad.addColorStop(1, '#7a59a8');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#3f2259';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2 * z, 20.5 * z, 11.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gold tuft button & piping
      ctx.strokeStyle = '#f2c85b';
      ctx.lineWidth = 1.6 * z;
      ctx.stroke();
      ctx.fillStyle = '#f2c85b';
      ctx.beginPath();
      ctx.arc(cx, cy - 3 * z, 3 * z, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wind_chime': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 13 * z, 5.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4f2810';
      ctx.lineWidth = 3.8 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2 * z);
      ctx.lineTo(cx, cy - 50 * z);
      ctx.lineTo(cx + 13 * z, cy - 50 * z);
      ctx.stroke();

      const sway = Math.sin(timeSec * 3.5) * 3.2 * z;
      ctx.fillStyle = '#7ad4ed';
      ctx.strokeStyle = '#255c70';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.arc(cx + 13 * z + sway * 0.25, cy - 36 * z, 8.5 * z, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0faff';
      ctx.strokeStyle = '#2f6d82';
      ctx.lineWidth = 1.4 * z;
      ctx.fillRect(cx + 10.5 * z + sway, cy - 29 * z, 5 * z, 15 * z);
      ctx.strokeRect(cx + 10.5 * z + sway, cy - 29 * z, 5 * z, 15 * z);
      break;
    }
    case 'crystal_lamp': {
      const floatY = Math.sin(timeSec * 2.8) * 4 * z;
      ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 15 * z, 6.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass pedestal
      ctx.fillStyle = '#d99e32';
      ctx.strokeStyle = '#4a260c';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12.5 * z, 6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Floating aura
      const aura = ctx.createRadialGradient(cx, cy - 30 * z + floatY, 2 * z, cx, cy - 30 * z + floatY, 22 * z);
      aura.addColorStop(0, 'rgba(218, 175, 255, 0.58)');
      aura.addColorStop(1, 'rgba(180, 120, 235, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy - 30 * z + floatY, 22 * z, 0, Math.PI * 2);
      ctx.fill();

      // Faceted crystal diamond
      ctx.fillStyle = '#b983f0';
      ctx.strokeStyle = '#421e66';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 48 * z + floatY);
      ctx.lineTo(cx + 11 * z, cy - 30 * z + floatY);
      ctx.lineTo(cx, cy - 12 * z + floatY);
      ctx.lineTo(cx - 11 * z, cy - 30 * z + floatY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 240, 255, 0.55)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 46 * z + floatY);
      ctx.lineTo(cx + 5 * z, cy - 30 * z + floatY);
      ctx.lineTo(cx, cy - 24 * z + floatY);
      ctx.lineTo(cx - 5 * z, cy - 30 * z + floatY);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'mini_bonsai': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * z, 18 * z, 7.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ceramic dish
      ctx.fillStyle = '#8c4c32';
      ctx.strokeStyle = '#3d1c0c';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.roundRect(cx - 15 * z, cy - 9 * z, 30 * z, 10 * z, [2 * z, 2 * z, 5 * z, 5 * z]);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#4f2a14';
      ctx.lineWidth = 6 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9 * z);
      ctx.quadraticCurveTo(cx - 6 * z, cy - 23 * z, cx + 4 * z, cy - 33 * z);
      ctx.stroke();

      ctx.strokeStyle = '#244726';
      ctx.lineWidth = 1.8 * z;
      const puffs = [
        { x: -9, y: -28, r: 10.5, c: '#4e9150' },
        { x: 9, y: -32, r: 11.5, c: '#5aa65c' },
        { x: 0, y: -40, r: 10, c: '#74bd6c' },
      ];
      for (const p of puffs) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(cx + p.x * z, cy + p.y * z, p.r * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'tea_banner': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.3)';
      ctx.beginPath();
      ctx.ellipse(cx - 10 * z, cy + 5 * z, 9 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4f2810';
      ctx.lineWidth = 4 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 10 * z, cy + 4 * z);
      ctx.lineTo(cx - 10 * z, cy - 54 * z);
      ctx.stroke();

      const wave = Math.sin(timeSec * 3.2) * 3 * z;
      ctx.fillStyle = '#4aa896';
      ctx.strokeStyle = '#204f47';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(cx - 9 * z, cy - 50 * z);
      ctx.lineTo(cx + 19 * z, cy - 45 * z + wave);
      ctx.lineTo(cx + 14 * z, cy - 28 * z + wave);
      ctx.lineTo(cx - 9 * z, cy - 23 * z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffe99c';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.arc(cx + 3 * z, cy - 37 * z + wave * 0.45, 5.5 * z, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}
