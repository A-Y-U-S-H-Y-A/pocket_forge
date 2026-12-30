import { PALETTE } from '../../contracts/constants';
import type { PetEntity } from '../../contracts/types';
import { getPet } from '../../data/pets';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = '#f2577a';
  ctx.strokeStyle = '#5e172a';
  ctx.lineWidth = Math.max(1, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.7);
  ctx.bezierCurveTo(x - r * 1.2, y - r * 0.1, x - r * 0.8, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.1, x + r * 1.2, y - r * 0.1, x, y + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawPet(
  ctx: CanvasRenderingContext2D,
  pet: PetEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  isSelected: boolean,
): void {
  const def = getPet(pet.petId);
  const hop = pet.happyTimer > 0
    ? Math.abs(Math.sin(timeSec * 12)) * 8 * z
    : Math.abs(Math.sin(timeSec * 4 + pet.bobSeed)) * 2.5 * z;
  const py = cy - hop;

  ctx.fillStyle = 'rgba(38, 16, 6, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * z, 15 * z, 6.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected) {
    // Flashing selection ring
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 6);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = PALETTE.highlightSelect;
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3 * z, 20 * z, 9 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const petTex = def.textureUrl ? getSurfaceTexture(def.textureUrl, 256) : null;
  if (petTex) {
    const happy = pet.happyTimer > 0;
    const b = happy
      ? Math.abs(Math.sin(timeSec * 12 + pet.bobSeed))
      : (Math.sin(timeSec * 3.1 + pet.bobSeed) + 1) * 0.5;
    const squash = happy ? (b - 0.5) * 0.16 : (b - 0.5) * 0.06;
    drawCenteredSprite(ctx, petTex, cx, py + 11 * z, 52 * z, 52 * z, 0.85, pet.facing < 0, {
      scaleX: 1 - squash * 0.8,
      scaleY: 1 + squash,
      rotation: happy ? Math.sin(timeSec * 12 + pet.bobSeed) * 0.08 : 0,
    });
  } else {
  // Creature body with crisp storybook outline
  ctx.fillStyle = def.color;
  ctx.strokeStyle = '#3d200d';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.ellipse(cx, py - 11 * z, 12.5 * z, 11 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pet.petId === 'teacup_calico' || pet.petId === 'matcha_shiba') {
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * z, py - 18 * z);
    ctx.lineTo(cx - 6 * z, py - 29 * z);
    ctx.lineTo(cx - 2 * z, py - 20 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 2 * z, py - 20 * z);
    ctx.lineTo(cx + 6 * z, py - 29 * z);
    ctx.lineTo(cx + 10 * z, py - 18 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (pet.petId === 'matcha_shiba') {
      ctx.fillStyle = '#56a64c';
      ctx.fillRect(cx - 9.5 * z, py - 7 * z, 19 * z, 4.5 * z);
      ctx.strokeRect(cx - 9.5 * z, py - 7 * z, 19 * z, 4.5 * z);
    }
  } else if (pet.petId === 'jade_dragonet') {
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - 5 * z, py - 20 * z);
    ctx.lineTo(cx - 9 * z, py - 29 * z);
    ctx.lineTo(cx - 1 * z, py - 22 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 5 * z, py - 20 * z);
    ctx.lineTo(cx + 9 * z, py - 29 * z);
    ctx.lineTo(cx + 1 * z, py - 22 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.beginPath();
    ctx.arc(cx, py - 25 * z, 5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Expressive eyes + catchlights
  ctx.fillStyle = '#3d200d';
  ctx.beginPath();
  ctx.arc(cx - 4.2 * z, py - 12 * z, 2 * z, 0, Math.PI * 2);
  ctx.arc(cx + 4.2 * z, py - 12 * z, 2 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx - 4.8 * z, py - 12.6 * z, 0.7 * z, 0, Math.PI * 2);
  ctx.arc(cx + 3.6 * z, py - 12.6 * z, 0.7 * z, 0, Math.PI * 2);
  ctx.fill();
  }

  if (pet.petCooldownLeft <= 0) {
    drawHeart(ctx, cx, py - 35 * z + Math.sin(timeSec * 5) * 3 * z, 7.5 * z);
  }
}
