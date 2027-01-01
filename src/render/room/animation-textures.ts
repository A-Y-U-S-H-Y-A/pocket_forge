interface AnimationTexture {
  image: HTMLImageElement;
  lastUsed: number;
}

const textureCache = new Map<string, AnimationTexture>();
const MAX_CACHED_FRAMES = 96;
let usageCounter = 0;

/** Load animation frames on demand and keep a small working set in memory. */
export function getAnimationTexture(url: string): HTMLImageElement | null {
  const cached = textureCache.get(url);
  if (cached) {
    cached.lastUsed = ++usageCounter;
    return cached.image.complete && cached.image.naturalWidth > 0 ? cached.image : null;
  }

  const image = new Image();
  image.decoding = 'async';
  textureCache.set(url, { image, lastUsed: ++usageCounter });
  image.src = url;

  if (textureCache.size > MAX_CACHED_FRAMES) {
    let oldestUrl = '';
    let oldestUse = Number.POSITIVE_INFINITY;
    for (const [candidate, entry] of textureCache) {
      if (candidate !== url && entry.lastUsed < oldestUse) {
        oldestUrl = candidate;
        oldestUse = entry.lastUsed;
      }
    }
    if (oldestUrl) textureCache.delete(oldestUrl);
  }
  return null;
}
