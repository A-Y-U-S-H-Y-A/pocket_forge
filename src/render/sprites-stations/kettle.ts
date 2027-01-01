import { SPOIL_DURATION_SEC, SPOIL_ENABLED, SPOIL_WARN_SEC } from '../../contracts/constants';
import type { KettleData } from '../../contracts/types';
import { getStationVariant } from '../../data/stations';
import { getTea } from '../../data/teas';
import { drawItemAnimation } from '../room/item-animation';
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
  const spoiled = !!(kettle && kettle.teaId && kettle.spoiled);
  const ready = !!(kettle && kettle.teaId && kettle.ready && !spoiled);
  const brewing = !!(kettle && kettle.teaId && !kettle.ready && !spoiled);
  const tea = kettle?.teaId ? getTea(kettle.teaId) : null;
  const wobble = brewing ? Math.sin(timeSec * 12) * 1.8 * z : 0;

  const varDef = getStationVariant('kettle', variant);
  const tex = getSurfaceTexture(varDef.textureUrl, 256);
  const drewAnim = drawItemAnimation(ctx, {
    animation: varDef.animation,
    happy: brewing,
    cx: cx + wobble,
    cy: cy + 12 * z,
    width: 72 * z,
    height: 72 * z,
    anchorY: 0.88,
    timeSec,
    phase: cx * 0.01,
  });
  if (drewAnim) {
    // Flipbook frames drawn; brewing/ready overlays below still apply.
  } else if (tex) {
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

  if (spoiled) {
    ctx.save();
    // Murky green-purple bubbling vapor puffs drifting up from the kettle
    for (let i = 0; i < 4; i += 1) {
      const p = (timeSec * 0.7 + i * 0.25) % 1;
      const sx = cx + (12 + Math.sin(timeSec * 3.4 + i * 1.9) * 12) * z;
      const sy = cy - (36 + p * 30) * z;
      const r = (4.5 + p * 6) * z;
      const alpha = (1 - p) * 0.74;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(112, 146, 56, ${alpha})`
          : `rgba(116, 72, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny murky bubble highlight
      ctx.strokeStyle = `rgba(196, 224, 128, ${alpha * 0.65})`;
      ctx.lineWidth = Math.max(1, 1.1 * z);
      ctx.beginPath();
      ctx.arc(sx - r * 0.25, sy - r * 0.25, r * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pulsing dark-olive / crimson warning badge (!) floating above the kettle
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 7.5);
    const bob = Math.sin(timeSec * 5) * 3 * z;
    const by = cy - 58 * z + bob;
    const badgeR = (11.5 + pulse * 1.8) * z;

    ctx.fillStyle = `rgba(214, 58, 52, ${0.26 + pulse * 0.24})`;
    ctx.beginPath();
    ctx.arc(cx, by, badgeR + 4.5 * z, 0, Math.PI * 2);
    ctx.fill();

    const bg = ctx.createRadialGradient(
      cx - 3 * z, by - 4 * z, 1 * z,
      cx, by, badgeR,
    );
    bg.addColorStop(0, '#c8423a');
    bg.addColorStop(0.65, '#6e2320');
    bg.addColorStop(1, '#3b421c');
    ctx.fillStyle = bg;
    ctx.strokeStyle = pulse > 0.5 ? '#ff9180' : '#a9b35b';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.arc(cx, by, badgeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff3d6';
    ctx.font = `900 ${Math.max(11, Math.round(15 * z))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, by + 0.5 * z);
    ctx.restore();
  }

  if (ready && tea) {
    // Painted floating porcelain teacup badge (no OS emoji)
    const bob = Math.sin(timeSec * 4.5) * 4 * z;
    const by = cy - 56 * z + bob;
    const warnPulse = 0.5 + 0.5 * Math.sin(timeSec * 10);

    let showSpoilArc = false;
    let remainRatio = 1;
    let arcColor = '#7fe07a';
    let isWarn = false;
    if (SPOIL_ENABLED) {
      showSpoilArc = true;
      const spoilDur = kettle!.spoilDurationSec ?? SPOIL_DURATION_SEC;
      const spoilProg = kettle!.spoilProgressSec ?? 0;
      const remain = Math.max(0, spoilDur - spoilProg);
      remainRatio = remain / Math.max(1, spoilDur);
      isWarn = remain <= SPOIL_WARN_SEC;
      arcColor = isWarn ? '#ff5f56' : remainRatio > 0.5 ? '#7fe07a' : '#f7c948';
    }

    ctx.save();
    ctx.fillStyle = isWarn
      ? `rgba(255, 95, 86, ${0.28 + warnPulse * 0.25})`
      : 'rgba(255, 232, 130, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, by, 14 * z, 0, Math.PI * 2);
    ctx.fill();

    if (showSpoilArc) {
      const ringR = 15.8 * z;
      // Dark backing track for crisp arc readability
      ctx.strokeStyle = 'rgba(42, 22, 10, 0.65)';
      ctx.lineWidth = 3.6 * z;
      ctx.beginPath();
      ctx.arc(cx, by, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Remaining-freshness radial countdown arc
      if (remainRatio > 0) {
        ctx.save();
        ctx.globalAlpha = isWarn ? 0.55 + warnPulse * 0.45 : 1;
        ctx.strokeStyle = arcColor;
        ctx.lineWidth = (isWarn ? 3.2 : 2.8) * z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(
          cx,
          by,
          ringR,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + remainRatio * Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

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
    ctx.restore();
  }
}
