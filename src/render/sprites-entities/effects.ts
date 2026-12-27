import type { TeaEffectId } from '../../contracts/ids';

export function drawCustomerEffect(
  ctx: CanvasRenderingContext2D,
  effectId: TeaEffectId,
  cx: number,
  bodyY: number,
  z: number,
  timeSec: number,
): void {
  ctx.save();
  switch (effectId) {
    case 'sparkle': {
      ctx.fillStyle = '#ffe975';
      ctx.strokeStyle = '#6e4008';
      ctx.lineWidth = Math.max(0.8, 1 * z);
      for (let i = 0; i < 4; i += 1) {
        const a = timeSec * 3.5 + i * (Math.PI * 0.5);
        const sx = cx + Math.cos(a) * 20 * z;
        const sy = bodyY - 12 * z + Math.sin(a) * 8 * z;
        const r = 4.6 * z;
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r * 0.32, sy - r * 0.32);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx + r * 0.32, sy + r * 0.32);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
        ctx.lineTo(sx - r, sy);
        ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'sleepy_zzz': {
      ctx.fillStyle = '#8b79c9';
      ctx.font = `900 ${Math.max(10, 12 * z)}px Georgia, serif`;
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i += 1) {
        const p = (timeSec * 0.7 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - p;
        ctx.fillText('Z', cx + (12 + p * 12) * z, bodyY - (28 + p * 26) * z);
      }
      break;
    }
    case 'rose_glow': {
      ctx.strokeStyle = 'rgba(240, 120, 155, 0.55)';
      ctx.lineWidth = 4 * z;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 12 * z, (22 + Math.sin(timeSec * 5) * 3) * z, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'sakura_petals': {
      ctx.fillStyle = '#ffb3cc';
      for (let i = 0; i < 5; i += 1) {
        const a = timeSec * 3 + i * 1.25;
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(a) * 22 * z,
          bodyY - 14 * z + Math.sin(a * 1.3) * 14 * z,
          4.5 * z, 2.8 * z, a, 0, Math.PI * 2,
        );
        ctx.fill();
      }
      break;
    }
    case 'dash_fast': {
      ctx.strokeStyle = '#a8f078';
      ctx.lineWidth = 3 * z;
      for (let i = 0; i < 3; i += 1) {
        const y = bodyY - (6 + i * 10) * z;
        ctx.beginPath();
        ctx.moveTo(cx - 28 * z, y);
        ctx.lineTo(cx - 12 * z, y);
        ctx.stroke();
      }
      break;
    }
    case 'moon_halo': {
      ctx.strokeStyle = '#f2e8ff';
      ctx.lineWidth = 4 * z;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 46 * z, 9 * z, 0.25, Math.PI * 1.7);
      ctx.stroke();
      break;
    }
    case 'dragon_steam': {
      for (let i = 0; i < 3; i += 1) {
        const p = (timeSec * 1.4 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(255, 224, 178, ${1 - p})`;
        ctx.beginPath();
        ctx.arc(cx - (12 + p * 18) * z, bodyY - 22 * z - p * 8 * z, (4 + p * 5) * z, 0, Math.PI * 2);
        ctx.arc(cx + (12 + p * 18) * z, bodyY - 22 * z - p * 8 * z, (4 + p * 5) * z, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'levitate': {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(cx - 9 * z, bodyY + 14 * z, 9 * z, 0, Math.PI * 2);
      ctx.arc(cx + 9 * z, bodyY + 14 * z, 9 * z, 0, Math.PI * 2);
      ctx.arc(cx, bodyY + 10 * z, 11 * z, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'boba_bubble': {
      ctx.fillStyle = 'rgba(255, 228, 175, 0.34)';
      ctx.strokeStyle = 'rgba(217, 164, 115, 0.85)';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 12 * z, 28 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#573a2b';
      for (let i = 0; i < 4; i += 1) {
        const bx = cx + Math.sin(timeSec * 2 + i * 1.6) * 14 * z;
        const by = bodyY + (4 - (i % 2) * 18) * z;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'rainbow_aura': {
      const cols = ['#ffb3cc', '#ffe699', '#b3f0c2', '#b3d9ff', '#e0b3ff'];
      cols.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3 * z;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(cx, bodyY - 12 * z, (18 + i * 4 + Math.sin(timeSec * 4 + i) * 2) * z, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }
  }
  ctx.restore();
}
