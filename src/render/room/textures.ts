import type { ScreenPos } from '../../contracts/types';

interface CachedTexture {
  source: HTMLCanvasElement | HTMLImageElement | null;
  width: number;
  height: number;
  failed: boolean;
}

const cache = new Map<string, CachedTexture>();

/**
 * Resolves a flat 2D texture URL (SVG/PNG/WebP) into a high-res rasterized
 * CanvasImageSource for crisp, fast affine-transformed drawing.
 * Returns null while still loading so the caller can render its procedural fallback.
 */
export function getSurfaceTexture(url: string, rasterSize = 512): CachedTexture | null {
  const existing = cache.get(url);
  if (existing) {
    return existing.failed ? null : existing.source ? existing : null;
  }

  const entry: CachedTexture = { source: null, width: 0, height: 0, failed: false };
  cache.set(url, entry);

  const img = new Image();
  img.decoding = 'async';
  if (/^https?:\/\//i.test(url)) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    const isSvg = /\.svg(\?|$)/i.test(url);
    const natW = img.naturalWidth || rasterSize;
    const natH = img.naturalHeight || rasterSize;

    if (isSvg) {
      // Pre-rasterize SVG once at high resolution so zooming & DPR stay razor-sharp
      const scale = Math.max(1, rasterSize / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (octx) {
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(img, 0, 0, w, h);
        entry.source = off;
        entry.width = w;
        entry.height = h;
        return;
      }
    }

    entry.source = img;
    entry.width = natW;
    entry.height = natH;
  };
  img.onerror = () => {
    entry.failed = true;
  };
  img.src = url;
  return null;
}

export type { CachedTexture };

/**
 * Eagerly kicks off loading & SVG pre-rasterization for a list of asset URLs
 * so sprites are already ready before entities appear on screen.
 */
export function preloadSurfaceTextures(urls: string[], rasterSize = 320): void {
  for (const url of urls) {
    if (url) getSurfaceTexture(url, rasterSize);
  }
}

/**
 * Draws a cached SVG/PNG sprite centered horizontally at (cx, cy) with
 * vertical anchor `anchorY` (1 = bottom-aligned to cy, 0.5 = centered),
 * plus optional walk/idle animation transforms (scale, rotation, alpha).
 */
export function drawCenteredSprite(
  ctx: CanvasRenderingContext2D,
  tex: CachedTexture,
  cx: number,
  cy: number,
  drawW: number,
  drawH: number,
  anchorY = 0.85,
  flipX = false,
  opts?: {
    scaleX?: number;
    scaleY?: number;
    rotation?: number;
    alpha?: number;
  },
): void {
  if (!tex.source || tex.width <= 0 || tex.height <= 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (opts?.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(cx, cy);
  if (opts?.rotation) ctx.rotate(opts.rotation);
  const sx = (flipX ? -1 : 1) * (opts?.scaleX ?? 1);
  const sy = opts?.scaleY ?? 1;
  ctx.scale(sx, sy);
  ctx.drawImage(tex.source, -drawW * 0.5, -drawH * anchorY, drawW, drawH);
  ctx.restore();
}

/**
 * Affine-wraps a flat 2D seamless texture onto an arbitrary parallelogram defined by:
 *   p0 = texture (0, 0) corner
 *   p1 = texture (uRepeat, 0) corner
 *   p3 = texture (0, vRepeat) corner
 *
 * Uses CanvasPattern inside the transformed local space so repeating tiles stay seamless.
 */
export function drawTexturedParallelogram(
  ctx: CanvasRenderingContext2D,
  tex: CachedTexture,
  p0: ScreenPos,
  p1: ScreenPos,
  p3: ScreenPos,
  uRepeat = 1,
  vRepeat = 1,
): void {
  if (!tex.source || tex.width <= 0 || tex.height <= 0) return;

  const spanW = tex.width * uRepeat;
  const spanH = tex.height * vRepeat;
  const a = (p1.x - p0.x) / spanW;
  const b = (p1.y - p0.y) / spanW;
  const c = (p3.x - p0.x) / spanH;
  const d = (p3.y - p0.y) / spanH;
  const e = p0.x;
  const f = p0.y;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.transform(a, b, c, d, e, f);

  if (uRepeat === 1 && vRepeat === 1) {
    ctx.drawImage(tex.source, 0, 0, tex.width, tex.height);
  } else {
    const pattern = ctx.createPattern(tex.source, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, spanW, spanH);
    } else {
      ctx.drawImage(tex.source, 0, 0, spanW, spanH);
    }
  }
  ctx.restore();
}
