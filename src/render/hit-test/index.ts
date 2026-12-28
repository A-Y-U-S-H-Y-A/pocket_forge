import type { CameraState, GameState, HitResult } from '../../contracts/types';
import { depthKey, gridToScreen, isInBounds, screenToGrid } from '../../core/iso-math';
import { getDecor } from '../../data/decor';
import { isWallDecorStation } from '../../systems/economy';
import { hitTestSurfaceTarget } from '../room/hit';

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

  // 3. Customers (also match levitation lift & speech bubble above head)
  const sortedCust = [...state.customers].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const c of sortedCust) {
    const p = gridToScreen(c.gx, c.gy, viewWidth, viewHeight, camera);
    const lift = c.activeEffect === 'levitate' ? 22 * z : 0;
    const hitBody = Math.hypot(sx - p.x, sy - (p.y - 28 * z - lift)) <= 30 * z;
    const hasBubble = c.phase === 'browsing' || c.phase === 'waiting_order';
    const hitBubble = hasBubble && Math.hypot(sx - p.x, sy - (p.y - 66 * z - lift)) <= 18 * z;
    if (hitBody || hitBubble) {
      return { kind: 'customer', id: c.id, gx: Math.round(c.gx), gy: Math.round(c.gy) };
    }
  }

  // 4. Stations (floor)
  const sortedStations = [...state.stations].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
  for (const st of sortedStations) {
    if (isWallDecorStation(st)) continue;
    const isWalkableDecor = st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
    if (isWalkableDecor && !state.decorateMode) continue;
    const p = gridToScreen(st.gx, st.gy, viewWidth, viewHeight, camera);
    if (Math.abs(sx - p.x) <= 36 * z && sy >= p.y - 58 * z && sy <= p.y + 16 * z) {
      return { kind: 'station', id: st.id, gx: st.gx, gy: st.gy };
    }
  }

  // 4b. Wall decorations (hit-test the wall segment they are mounted on)
  const wallHit = hitTestSurfaceTarget('wall', sx, sy, viewWidth, viewHeight, camera, state.gridW, state.gridH);
  if (wallHit && wallHit.side && wallHit.index !== undefined) {
    const wd = state.stations.find((st) => st.wallSide === wallHit.side && st.wallIndex === wallHit.index);
    if (wd) {
      return { kind: 'station', id: wd.id, gx: wd.gx, gy: wd.gy };
    }
  }

  // 5. Floor tile fallback
  const g = screenToGrid(sx, sy, viewWidth, viewHeight, camera);
  if (isInBounds(g.gx, g.gy)) {
    return { kind: 'tile', id: null, gx: g.gx, gy: g.gy };
  }
  return { kind: 'none', id: null, gx: g.gx, gy: g.gy };
}
