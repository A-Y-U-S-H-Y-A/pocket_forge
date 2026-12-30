import type { TeaEffectId } from '../../contracts/ids';

export function drawCustomerEffect(
  ctx: CanvasRenderingContext2D,
  effectId: TeaEffectId,
  cx: number,
  bodyY: number,
  z: number,
  timeSec: number,
  layer: 'back' | 'front' = 'front',
  facing: 1 | -1 = 1,
): void {
  // Center vertically on the 64x80 chibi character (boots at bodyY, crown near bodyY - 68*z)
  const centerY = bodyY - 32 * z;
  const topY = bodyY - 70 * z;

  ctx.save();
  switch (effectId) {
    case 'sparkle': {
      if (layer === 'back') {
        const pulse = 0.24 + Math.sin(timeSec * 5) * 0.08;
        const g = ctx.createRadialGradient(cx, centerY, 4 * z, cx, centerY, 36 * z);
        g.addColorStop(0, `rgba(255, 244, 155, ${pulse})`);
        g.addColorStop(1, 'rgba(255, 224, 110, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, centerY, 36 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#ffe975';
      ctx.strokeStyle = '#6e4008';
      ctx.lineWidth = Math.max(0.8, 1.1 * z);
      for (let i = 0; i < 5; i += 1) {
        const a = timeSec * 3.6 + i * ((Math.PI * 2) / 5);
        const sx = cx + Math.cos(a) * 26 * z;
        const sy = centerY + Math.sin(a) * 16 * z;
        const r = (4.2 + Math.sin(timeSec * 8 + i) * 1.3) * z;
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
      if (layer === 'back') {
        const g = ctx.createRadialGradient(cx, centerY, 4 * z, cx, centerY, 32 * z);
        g.addColorStop(0, 'rgba(170, 152, 232, 0.22)');
        g.addColorStop(1, 'rgba(170, 152, 232, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, centerY, 32 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#6c58b8';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = Math.max(1.2, 2.2 * z);
      ctx.font = `900 ${Math.max(11, Math.round(13 * z))}px Georgia, serif`;
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i += 1) {
        const p = (timeSec * 0.65 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - p;
        const zx = cx + (14 + p * 14) * z;
        const zy = topY + 10 * z - p * 26 * z;
        ctx.strokeText('Z', zx, zy);
        ctx.fillText('Z', zx, zy);
      }
      break;
    }
    case 'rose_glow': {
      if (layer === 'back') {
        const r = (30 + Math.sin(timeSec * 5) * 4) * z;
        const g = ctx.createRadialGradient(cx, centerY, 4 * z, cx, centerY, r + 8 * z);
        g.addColorStop(0, 'rgba(255, 160, 192, 0.42)');
        g.addColorStop(1, 'rgba(255, 120, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, centerY, r + 8 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.strokeStyle = 'rgba(245, 118, 158, 0.68)';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath();
      ctx.arc(cx, centerY, (28 + Math.sin(timeSec * 5) * 3.5) * z, 0, Math.PI * 2);
      ctx.stroke();
      // Tiny drifting hearts above shoulders
      ctx.fillStyle = '#ff6b98';
      for (let i = 0; i < 2; i += 1) {
        const p = (timeSec * 0.8 + i * 0.5) % 1;
        const hx = cx + (i === 0 ? -18 : 18) * z;
        const hy = centerY - p * 26 * z;
        const hr = 3.5 * z;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(hx, hy + hr * 0.7);
        ctx.bezierCurveTo(hx - hr * 1.2, hy - hr * 0.1, hx - hr * 0.8, hy - hr * 1.1, hx, hy - hr * 0.35);
        ctx.bezierCurveTo(hx + hr * 0.8, hy - hr * 1.1, hx + hr * 1.2, hy - hr * 0.1, hx, hy + hr * 0.7);
        ctx.fill();
      }
      break;
    }
    case 'sakura_petals': {
      const count = 6;
      for (let i = 0; i < count; i += 1) {
        const a = timeSec * 3.1 + i * ((Math.PI * 2) / count);
        const inFront = Math.sin(a) >= 0;
        if ((layer === 'front') !== inFront) continue;
        ctx.fillStyle = i % 2 === 0 ? '#ffb3cc' : '#ffe1eb';
        ctx.strokeStyle = '#a85672';
        ctx.lineWidth = Math.max(0.7, 0.9 * z);
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(a) * 28 * z,
          centerY + Math.sin(a * 1.2) * 18 * z,
          5.2 * z,
          3.1 * z,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'dash_fast': {
      if (layer === 'front') break;
      const dir = facing >= 0 ? -1 : 1;
      ctx.strokeStyle = '#a8f078';
      ctx.lineWidth = 3 * z;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i += 1) {
        const p = (timeSec * 4 + i * 0.25) % 1;
        const y = bodyY - (10 + i * 13) * z;
        ctx.globalAlpha = 1 - p * 0.7;
        ctx.beginPath();
        ctx.moveTo(cx + dir * (16 + p * 10) * z, y);
        ctx.lineTo(cx + dir * (34 + p * 14) * z, y);
        ctx.stroke();
      }
      break;
    }
    case 'moon_halo': {
      if (layer === 'back') {
        const g = ctx.createRadialGradient(cx, topY - 4 * z, 2 * z, cx, topY - 4 * z, 24 * z);
        g.addColorStop(0, 'rgba(225, 210, 255, 0.45)');
        g.addColorStop(1, 'rgba(225, 210, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, topY - 4 * z, 24 * z, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      const hy = topY - 4 * z + Math.sin(timeSec * 3.2) * 2.5 * z;
      ctx.fillStyle = '#fff5cc';
      ctx.strokeStyle = '#9e7cc4';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.ellipse(cx, hy, 15 * z, 4.5 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 12 * z, hy - 3 * z, 5 * z, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dragon_steam': {
      if (layer === 'back') break;
      for (let i = 0; i < 3; i += 1) {
        const p = (timeSec * 1.5 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(255, 224, 178, ${(1 - p) * 0.9})`;
        ctx.strokeStyle = `rgba(180, 96, 48, ${(1 - p) * 0.45})`;
        ctx.lineWidth = Math.max(0.8, 1 * z);
        const sx = (16 + p * 20) * z;
        const sy = bodyY - 42 * z - p * 12 * z;
        const sr = (4.5 + p * 6) * z;
        ctx.beginPath();
        ctx.arc(cx - sx, sy, sr, 0, Math.PI * 2);
        ctx.arc(cx + sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'levitate': {
      if (layer === 'front') break;
      // Fluffy golden-lit cloud directly beneath boots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = 'rgba(130, 175, 214, 0.72)';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.arc(cx - 11 * z, bodyY + 4 * z, 9.5 * z, 0, Math.PI * 2);
      ctx.arc(cx + 11 * z, bodyY + 4 * z, 9.5 * z, 0, Math.PI * 2);
      ctx.arc(cx, bodyY + 1 * z, 11.5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'boba_bubble': {
      const r = 34 * z;
      if (layer === 'back') {
        ctx.fillStyle = 'rgba(255, 228, 175, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, centerY, r, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.strokeStyle = 'rgba(217, 164, 115, 0.88)';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath();
      ctx.arc(cx, centerY, r, 0, Math.PI * 2);
      ctx.stroke();
      // Glossy bubble highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, centerY, r - 4.5 * z, Math.PI * 1.12, Math.PI * 1.42);
      ctx.stroke();
      // Floating boba pearls orbiting inside bubble
      ctx.fillStyle = '#573a2b';
      for (let i = 0; i < 4; i += 1) {
        const bx = cx + Math.sin(timeSec * 2.2 + i * 1.6) * 20 * z;
        const by = centerY + (14 - (i % 2) * 24 + Math.cos(timeSec * 3 + i) * 4) * z;
        ctx.beginPath();
        ctx.arc(bx, by, 3.6 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'rainbow_aura': {
      if (layer === 'front') break;
      const cols = ['#ffb3cc', '#ffe699', '#b3f0c2', '#b3d9ff', '#e0b3ff'];
      cols.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.2 * z;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(cx, centerY, (22 + i * 4.5 + Math.sin(timeSec * 4.5 + i) * 2.5) * z, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }
  }
  ctx.restore();
}
