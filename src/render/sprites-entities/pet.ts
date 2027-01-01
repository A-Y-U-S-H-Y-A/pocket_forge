import { PALETTE } from '../../contracts/constants';
import type { PetEntity } from '../../contracts/types';
import { getPet } from '../../data/pets';
import { getAnimationTexture } from '../room/animation-textures';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';

interface ClipTransition {
  clipName: string;
  previousClipName: string;
  startedAt: number;
}

const clipTransitions = new Map<string, ClipTransition>();
let frameBlendCanvas: HTMLCanvasElement | null = null;
let frameBlendContext: CanvasRenderingContext2D | null = null;

function drawAnimationFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  cx: number,
  cy: number,
  size: number,
  alpha: number,
  flipX: boolean,
  scaleX: number,
  scaleY: number,
  rotation: number,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);
  ctx.drawImage(image, -size / 2, -size * 0.85, size, size);
  ctx.restore();
}

interface AnimationFrameBlend {
  current: HTMLImageElement;
  next: HTMLImageElement | null;
  blend: number;
}

function getClipFrame(
  frames: string[],
  frameDurationSec: number,
  timeSec: number,
  phase: number,
): AnimationFrameBlend | null {
  if (frames.length === 0) return null;
  const duration = Math.max(0.001, frameDurationSec);
  const framePosition = ((timeSec + phase) / duration) % frames.length;
  const frameIndex = Math.floor(framePosition);
  const nextIndex = (frameIndex + 1) % frames.length;
  const blend = framePosition - frameIndex;
  const current = getAnimationTexture(frames[frameIndex]);
  const next = nextIndex === frameIndex ? current : getAnimationTexture(frames[nextIndex]);
  return current ? { current, next, blend } : null;
}

function drawClipBlend(
  ctx: CanvasRenderingContext2D,
  clipFrame: AnimationFrameBlend,
  clipWeight: number,
  cx: number,
  cy: number,
  size: number,
  flipX: boolean,
  scaleX: number,
  scaleY: number,
  rotation: number,
): void {
  if (clipWeight <= 0) return;
  if (clipFrame.next && clipFrame.next !== clipFrame.current) {
    drawAnimationFrame(ctx, clipFrame.current, cx, cy, size, clipWeight * (1 - clipFrame.blend), flipX, scaleX, scaleY, rotation);
    drawAnimationFrame(ctx, clipFrame.next, cx, cy, size, clipWeight * clipFrame.blend, flipX, scaleX, scaleY, rotation);
  } else {
    drawAnimationFrame(ctx, clipFrame.current, cx, cy, size, clipWeight, flipX, scaleX, scaleY, rotation);
  }
}

function getFrameBlendContext(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; side: number } | null {
  const side = Math.max(1, Math.ceil(size * 2.2));
  if (!frameBlendCanvas || frameBlendCanvas.width !== side) {
    frameBlendCanvas = document.createElement('canvas');
    frameBlendCanvas.width = side;
    frameBlendCanvas.height = side;
    frameBlendContext = frameBlendCanvas.getContext('2d');
  }
  return frameBlendCanvas && frameBlendContext ? { canvas: frameBlendCanvas, ctx: frameBlendContext, side } : null;
}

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
  const animation = def.animation;
  const clips = animation?.clips;
  const idleName = animation?.idleClip;
  const happyName = animation?.happyClip ?? idleName;
  const activeClipName = pet.happyTimer > 0 ? happyName : idleName;
  const activeClip = activeClipName && clips ? clips[activeClipName] : undefined;
  if (activeClip && animation && clips) {
    let transition = clipTransitions.get(pet.id);
    if (!transition || transition.clipName !== activeClipName) {
      transition = {
        clipName: activeClipName ?? animation.idleClip,
        previousClipName: transition?.clipName ?? activeClipName ?? animation.idleClip,
        startedAt: timeSec,
      };
      clipTransitions.set(pet.id, transition);
    }
    const progress = Math.min(1, Math.max(0, (timeSec - transition.startedAt) / 0.22));
    const previousClip = clips[transition.previousClipName];
    const fadeFromStoreArt = transition.previousClipName === transition.clipName && progress < 1 && !!petTex;
    const b = pet.happyTimer > 0
      ? Math.abs(Math.sin(timeSec * 12 + pet.bobSeed))
      : (Math.sin(timeSec * 3.1 + pet.bobSeed) + 1) * 0.5;
    const squash = pet.happyTimer > 0 ? (b - 0.5) * 0.16 : (b - 0.5) * 0.06;
    const scaleX = 1 - squash * 0.8;
    const scaleY = 1 + squash;
    const rotation = pet.happyTimer > 0 ? Math.sin(timeSec * 12 + pet.bobSeed) * 0.08 : 0;
    const size = 52 * z;
    const phase = pet.bobSeed * 0.73;
    const blendSurface = getFrameBlendContext(size);
    let drewAnimatedPet = false;
    if (blendSurface) {
      const previousFrame = previousClip && progress < 1 && transition.previousClipName !== transition.clipName
        ? getClipFrame(previousClip.frames, previousClip.frameDurationSec, timeSec, phase)
        : null;
      const activeFrame = getClipFrame(activeClip.frames, activeClip.frameDurationSec, timeSec, phase);
      const crossfading = !!previousFrame && !!activeFrame && transition.previousClipName !== transition.clipName;
      const chosenPrevious = previousFrame && !activeFrame ? previousFrame : null;
      const chosenActive = activeFrame;
      const activeWeight = fadeFromStoreArt ? progress : 1;
      const blend = blendSurface.ctx;
      blend.clearRect(0, 0, blendSurface.side, blendSurface.side);
      blend.globalCompositeOperation = 'lighter';
      const frameCenter = blendSurface.side / 2;
      if (crossfading && previousFrame && activeFrame) {
        drawClipBlend(blend, previousFrame, 1 - progress, frameCenter, frameCenter, size, pet.facing < 0, scaleX, scaleY, rotation);
        drawClipBlend(blend, activeFrame, progress, frameCenter, frameCenter, size, pet.facing < 0, scaleX, scaleY, rotation);
      } else if (chosenPrevious) {
        drawClipBlend(blend, chosenPrevious, 1, frameCenter, frameCenter, size, pet.facing < 0, scaleX, scaleY, rotation);
      } else if (chosenActive) {
        drawClipBlend(blend, chosenActive, activeWeight, frameCenter, frameCenter, size, pet.facing < 0, scaleX, scaleY, rotation);
      }
      blend.globalCompositeOperation = 'source-over';
      drewAnimatedPet = !!chosenPrevious || !!chosenActive;
      if (drewAnimatedPet) {
        if (fadeFromStoreArt && petTex) {
          const ratio = petTex.width / Math.max(1, petTex.height);
          const artSize = size * 0.82;
          const drawW = ratio >= 1 ? artSize : artSize * ratio;
          const drawH = ratio >= 1 ? artSize / ratio : artSize;
          drawCenteredSprite(ctx, petTex, cx, py + 11 * z, drawW, drawH, 1, pet.facing < 0, { alpha: 1 - progress });
        }
        ctx.drawImage(blendSurface.canvas, cx - frameCenter, py + 11 * z - frameCenter);
      }
    }
    if (!drewAnimatedPet && petTex) {
      const ratio = petTex.width / Math.max(1, petTex.height);
      const artSize = 52 * z * 0.82;
      const drawW = ratio >= 1 ? artSize : artSize * ratio;
      const drawH = ratio >= 1 ? artSize / ratio : artSize;
      drawCenteredSprite(ctx, petTex, cx, py + 11 * z, drawW, drawH, 1, pet.facing < 0);
    }
    if (progress >= 1 && transition.previousClipName !== transition.clipName) {
      transition.previousClipName = transition.clipName;
    }
  } else if (petTex) {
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
