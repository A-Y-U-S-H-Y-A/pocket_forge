import type { ItemAnimationDef } from '../../contracts/types';
import { getAnimationTexture } from './animation-textures';

/**
 * Shared flipbook drawing for every animated item kind (stations, decor,
 * plants, teas, customers). Pets keep their own richer crossfade path in
 * sprites-entities/pet.ts; everything else draws through here: pick the
 * idle or happy clip, advance frames by time, and cross-blend the current
 * and next frame so motion looks smooth instead of steppy.
 *
 * Returns true when a frame was drawn; false when the animation is absent
 * or its frames have not loaded yet (caller falls back to its static art).
 */
export function drawItemAnimation(
  ctx: CanvasRenderingContext2D,
  opts: {
    animation?: ItemAnimationDef;
    happy?: boolean;
    cx: number;
    cy: number;
    width: number;
    height: number;
    anchorY?: number;
    flipX?: boolean;
    alpha?: number;
    scaleX?: number;
    scaleY?: number;
    rotation?: number;
    timeSec: number;
    /** Per-item phase offset so identical animations do not sync up. */
    phase?: number;
  },
): boolean {
  const { animation } = opts;
  if (!animation) return false;
  const clipName = opts.happy && animation.happyClip ? animation.happyClip : animation.idleClip;
  const clip = animation.clips[clipName] ?? animation.clips[animation.idleClip];
  if (!clip || clip.frames.length === 0) return false;

  const duration = Math.max(0.001, clip.frameDurationSec);
  const position = ((opts.timeSec + (opts.phase ?? 0)) / duration) % clip.frames.length;
  const index = Math.floor(position);
  const blend = position - index;
  const current = getAnimationTexture(clip.frames[index]);
  if (!current) return false;
  const nextIndex = (index + 1) % clip.frames.length;
  const next = nextIndex === index ? current : getAnimationTexture(clip.frames[nextIndex]);

  const anchorY = opts.anchorY ?? 0.85;
  const draw = (image: HTMLImageElement, alpha: number): void => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(opts.cx, opts.cy);
    if (opts.rotation) ctx.rotate(opts.rotation);
    ctx.scale((opts.flipX ? -1 : 1) * (opts.scaleX ?? 1), opts.scaleY ?? 1);
    ctx.drawImage(image, -opts.width / 2, -opts.height * anchorY, opts.width, opts.height);
    ctx.restore();
  };

  const alpha = opts.alpha ?? 1;
  if (next && next !== current && blend > 0) {
    draw(current, alpha * (1 - blend));
    draw(next, alpha * blend);
  } else {
    draw(current, alpha);
  }
  return true;
}
