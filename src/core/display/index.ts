/**
 * Mobile display helpers: fullscreen + forced landscape.
 *
 * Browsers only allow these from a user gesture, and the orientation lock
 * is Android-Chrome-only (iOS Safari exposes neither fullscreen on iPhone
 * nor an orientation lock), so every call is best-effort and never throws.
 * The portrait rotate overlay (tokens.css) covers the cases the APIs
 * cannot handle.
 */

export function isCoarsePointer(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(pointer: coarse)').matches;
}

export function isFullscreen(): boolean {
  return !!document.fullscreenElement;
}

/** Enter fullscreen on the app shell and lock to landscape where supported. */
export async function enterFullscreenLandscape(): Promise<boolean> {
  const el = document.getElementById('game-shell') ?? document.documentElement;
  try {
    if (!document.fullscreenElement) {
      await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
    }
  } catch {
    try {
      await el.requestFullscreen();
    } catch {
      // iPhone Safari: element fullscreen unsupported — overlay prompts rotation.
      return false;
    }
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (type: string) => Promise<void>;
    };
    await orientation.lock?.('landscape');
  } catch {
    // Orientation lock needs fullscreen / Android Chrome; ignore otherwise.
  }
  return true;
}

export async function exitFullscreen(): Promise<void> {
  try {
    if (screen.orientation && 'unlock' in screen.orientation) {
      screen.orientation.unlock();
    }
  } catch { /* ignore */ }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch { /* ignore */ }
}

export async function toggleFullscreenLandscape(): Promise<boolean> {
  if (isFullscreen()) {
    await exitFullscreen();
    return false;
  }
  return enterFullscreenLandscape();
}
