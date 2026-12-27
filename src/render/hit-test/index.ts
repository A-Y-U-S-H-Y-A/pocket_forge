import type { CameraState, GameState, HitResult } from '../../contracts/types';
import { depthKey, gridToScreen, isInBounds, screenToGrid } from '../../core/iso-math';
import { getDecor } from '../../data/decor';

export function hitTestScene(
  state: GameState,
  sx: number,
  sy: number,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
): HitResult {
  const z = camera.zoom;

  // 1. Trash (front-to-back)
  const sortedTrash = [...state.trash].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const t of sortedTrash) {
    const p = gridToScreen(t.gx, t.gy, viewWidth, viewHeight, camera);
    if (Math.hypot(sx - p.x, sy - (p.y - 2 * z)) <= 24 * z) {
      return { kind: 'trash', id: t.id, gx: t.gx, gy: t.gy };
    }
  }

  // 2. Pets
  const sortedPets = [...state.pets].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const pet of sortedPets) {
    const p = gridToScreen(pet.gx, pet.gy, viewWidth, viewHeight, camera);
    if (Math.hypot(sx - p.x, sy - (p.y - 16 * z)) <= 28 * z) {
      return { kind: 'pet', id: pet.id, gx: Math.round(pet.gx), gy: Math.round(pet.gy) };
    }
  }

  // 3. Customers
  const sortedCust = [...state.customers].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const c of sortedCust) {
    const p = gridToScreen(c.gx, c.gy, viewWidth, viewHeight, camera);
    if (Math.hypot(sx - p.x, sy - (p.y - 28 * z)) <= 32 * z) {
      return { kind: 'customer', id: c.id, gx: Math.round(c.gx), gy: Math.round(c.gy) };
    }
  }

  // 4. Stations
  const sortedStations = [...state.stations].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const st of sortedStations) {
    const isWalkableDecor = st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
    if (isWalkableDecor && !state.decorateMode) continue;
    const p = gridToScreen(st.gx, st.gy, viewWidth, viewHeight, camera);
    if (Math.abs(sx - p.x) <= 36 * z && sy >= p.y - 58 * z && sy <= p.y + 16 * z) {
      return { kind: 'station', id: st.id, gx: st.gx, gy: st.gy };
    }
  }

  // 5. Floor tile fallback
  const g = screenToGrid(sx, sy, viewWidth, viewHeight, camera);
  if (isInBounds(g.gx, g.gy)) {
    return { kind: 'tile', id: null, gx: g.gx, gy: g.gy };
  }
  return { kind: 'none', id: null, gx: g.gx, gy: g.gy };
}
