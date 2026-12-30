import type { KettleData } from '../../contracts/types';
import { getStationVariant } from '../../data/stations';
import { getTea } from '../../data/teas';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

export function drawKettleSprite(
  ctx: CanvasRenderingContext2D,
  kettle: KettleData | undefined,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  variant?: string,
): void {
  const brewing = !!(kettle && kettle.teaId && !kettle.ready);
  const ready = !!(kettle && kettle.teaId && kettle.ready);
  const tea = kettle?.teaId ? getTea(kettle.teaId) : null;
  const wobble = brewing ? Math.sin(timeSec * 12) * 1.8 * z : 0;

  const varDef = getStationVariant('kettle', variant);
  const tex = getSurfaceTexture(varDef.textureUrl, 256);
  if (tex) {
    drawCenteredSprite(ctx, tex, cx + wobble, cy + 12 * z, 72 * z, 72 * z, 0.88);
  } else {
  // Ground AO shadow
  ctx.fillStyle = 'rgba(38, 16, 6, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6 * z, 30 * z, 13 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Enchanted stone & brick hearth base
  ctx.fillStyle = '#6c4d41';
  ctx.strokeStyle = '#381e12';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 1 * z, 24 * z, 10.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 24 * z, cy - 13 * z, 48 * z, 12 * z);
  ctx.stroke();

  // Glowing hearth embers when brewing
  const emberGlow = brewing ? 0.65 + Math.sin(timeSec * 10) * 0.25 : 0.35;
  ctx.fillStyle = `rgba(255, 148, 48, ${emberGlow})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 3 * z, 10 * z, 4.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hearth brass rim top
  ctx.fillStyle = '#b8823c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 13 * z, 24 * z, 10.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kettle arched handle
  ctx.strokeStyle = '#3b1e0d';
  ctx.lineWidth = 5 * z;
  ctx.beginPath();
  ctx.arc(cx + wobble, cy - 31 * z, 19 * z, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  ctx.strokeStyle = '#a86b32';
  ctx.lineWidth = 2.4 * z;
  ctx.stroke();

  // Curved brass spout
  ctx.strokeStyle = '#47240f';
  ctx.lineWidth = 9 * z;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 14 * z + wobble, cy - 25 * z);
  ctx.quadraticCurveTo(cx + 26 * z + wobble, cy - 26 * z, cx + 27 * z + wobble, cy - 38 * z);
  ctx.stroke();
  ctx.strokeStyle = '#e0a943';
  ctx.lineWidth = 5 * z;
  ctx.stroke();

  // Shaded 3D kettle body
  const bGrad = ctx.createRadialGradient(
    cx - 7 * z + wobble, cy - 31 * z, 3 * z,
    cx + wobble, cy - 24 * z, 22 * z,
  );
  bGrad.addColorStop(0, '#fff3cf');
  bGrad.addColorStop(0.32, tea ? tea.color : '#f0be55');
  bGrad.addColorStop(1, '#7a4613');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = '#3d1d0b';
  ctx.lineWidth = 2.2 * z;
  ctx.beginPath();
  ctx.ellipse(cx + wobble, cy - 25 * z, 20 * z, 16.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Specular highlight arc
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - 8 * z + wobble, cy - 30 * z, 6.5 * z, 3.6 * z, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Brass lid & knob
  ctx.fillStyle = '#e8b44c';
  ctx.beginPath();
  ctx.ellipse(cx + wobble, cy - 38 * z, 10 * z, 4.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + wobble, cy - 43 * z, 4.2 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  }

  if (brewing) {
    // Swirling steam puffs from spout
    for (let i = 0; i < 3; i += 1) {
      const p = (timeSec * 0.9 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 250, 238, ${(1 - p) * 0.72})`;
      ctx.beginPath();
      ctx.arc(cx + (27 + Math.sin(timeSec * 4 + i) * 5) * z, cy - (42 + p * 26) * z, (4 + p * 5) * z, 0, Math.PI * 2);
      ctx.fill();
    }
    const ratio = kettle!.progressSec / Math.max(0.1, kettle!.brewDurationSec);
    ctx.beginPath();
    ctx.arc(cx, cy - 58 * z, 9.5 * z, 0, Math.PI * 2);
    ctx.fillStyle = '#4a2610';
    ctx.fill();
    ctx.strokeStyle = '#e0aa3e';
    ctx.lineWidth = 1.8 * z;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 58 * z, 6.2 * z, -Math.PI * 0.5, -Math.PI * 0.5 + ratio * Math.PI * 2);
    ctx.strokeStyle = tea?.color ?? '#ffd266';
    ctx.lineWidth = 3 * z;
    ctx.stroke();
  }

  if (ready && tea) {
    // Painted floating porcelain teacup badge (no OS emoji)
    const bob = Math.sin(timeSec * 4.5) * 4 * z;
    const by = cy - 56 * z + bob;
    ctx.fillStyle = 'rgba(255, 232, 130, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, by, 14 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e8';
    ctx.strokeStyle = '#4a2610';
    ctx.lineWidth = 1.8 * z;
    ctx.beginPath();
    ctx.ellipse(cx, by + 6 * z, 11 * z, 3.8 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 8 * z, by - 5 * z, 16 * z, 10 * z, [2 * z, 2 * z, 7 * z, 7 * z]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tea.color;
    ctx.beginPath();
    ctx.ellipse(cx, by - 4 * z, 7 * z, 2.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
