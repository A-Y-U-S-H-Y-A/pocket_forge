import type { CameraState, GameState, HitResult } from '../../contracts/types';
import { depthKey, gridToScreen, isInBounds, screenToGrid } from '../../core/iso-math';
import { getDecor } from '../../data/decor';
import { isWallDecorStation } from '../../systems/economy';
import { hitTestSurfaceTarget } from '../room/hit';

/**
 * Planter hit area follows the drawn sprite — pot body, growth-scaled herb
 * canopy, and the timer/ready badge — instead of the shared station rectangle.
 * The rectangle (84x86) is far wider than the pot's opaque pixels (~44 wide),
 * so clicks in the transparent corners around a pot landed on it and, in a
 * tight grid, front pots stole clicks meant for the pots behind them.
 * Coordinates are in unscaled units relative to the tile centre (p).
 */
function hitPlanter(
  sx: number,
  sy: number,
  p: { x: number; y: number },
  z: number,
  planter: GameState['stations'][number]['planter'],
): boolean {
  const dx = (sx - p.x) / z;
  const dy = (sy - p.y) / z;
  // Pot body: ellipse over the soil diamond + tapered faces (approx x±22, y -1..36).
  if ((dx / 25) ** 2 + ((dy - 16) / 23) ** 2 <= 1) return true;
  if (!planter?.ingredientId) return false;
  // Herb canopy: drawn size is 46 * (0.42 + ratio * 0.62), centred at cy - 14.
  // Two ellipses (upper bloom/top leaves + lower leaves) leave the transparent
  // corners beside the foliage — where a neighbour's pot shows through — alone.
  const ratio = Math.max(0, Math.min(1, planter.progressSec / Math.max(0.1, planter.growDurationSec)));
  const scale = 0.42 + ratio * 0.62;
  if ((dx / (14 * scale)) ** 2 + ((dy + 20) / (13 * scale)) ** 2 <= 1) return true;
  if ((dx / (18 * scale)) ** 2 + ((dy + 6) / (11 * scale)) ** 2 <= 1) return true;
  // Timer badge (r9.5 at cy - 50) / ready star (r9.5 at cy - 55, bobbing).
  if (Math.hypot(dx, dy + 52) <= 13) return true;
  return planter.ready && Math.hypot(dx - 12, dy + 46) <= 7;
}

export function hitTestScene(
  state: GameState,
  sx: number,
  sy: number,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
): HitResult {
  const z = camera.zoom;

  // 1. Trash (front-to-back) — never intercept clicks in Decorate Mode
  if (!state.decorateMode) {
    const sortedTrash = [...state.trash].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
    for (const t of sortedTrash) {
      const p = gridToScreen(t.gx, t.gy, viewWidth, viewHeight, camera);
      if (Math.hypot(sx - p.x, sy - (p.y - 2 * z)) <= 24 * z) {
        return { kind: 'trash', id: t.id, gx: t.gx, gy: t.gy };
      }
    }
  }

  // 1b. Doobers (floating bonus badges) — never intercept clicks in Decorate Mode
  if (!state.decorateMode) {
    const sortedDoobers = [...state.doobers].sort((a, b) => depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy));
    for (const d of sortedDoobers) {
      const p = gridToScreen(d.gx, d.gy, viewWidth, viewHeight, camera);
      if (Math.hypot(sx - p.x, sy - (p.y - 16 * z)) <= 26 * z) {
        return { kind: 'doober', id: d.id, gx: d.gx, gy: d.gy };
      }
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

  // 3. Customers — never intercept clicks in Decorate Mode so everything behind them is selectable
  if (!state.decorateMode) {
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
  }

  // 4. Stations (floor) — check solid items before walkable rugs so items on/beside rugs win
  const sortedStations = [...state.stations]
    .filter((st) => !isWallDecorStation(st))
    .sort((a, b) => {
      const aWalk = a.type === 'decor' && !!a.decorId && getDecor(a.decorId).walkable ? 1 : 0;
      const bWalk = b.type === 'decor' && !!b.decorId && getDecor(b.decorId).walkable ? 1 : 0;
      if (aWalk !== bWalk) return aWalk - bWalk;
      return depthKey(b.gx, b.gy) - depthKey(a.gx, a.gy);
    });
  for (const st of sortedStations) {
    const isWalkableDecor = st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
    if (isWalkableDecor && !state.decorateMode) continue;
    const p = gridToScreen(st.gx, st.gy, viewWidth, viewHeight, camera);
    const hitBox =
      st.type === 'planter'
        ? hitPlanter(sx, sy, p, z, st.planter)
        : Math.abs(sx - p.x) <= 42 * z && sy >= p.y - 66 * z && sy <= p.y + 20 * z;
    const g = screenToGrid(sx, sy, viewWidth, viewHeight, camera);
    const hitTile = state.decorateMode && g.gx === st.gx && g.gy === st.gy;
    if (hitBox || hitTile) {
      return { kind: 'station', id: st.id, gx: st.gx, gy: st.gy };
    }
  }

  // 4b. Wall decorations (hit-test the wall segment they are mounted on, or occupied floor tile below in Decorate Mode)
  const wallHit = hitTestSurfaceTarget('wall', sx, sy, viewWidth, viewHeight, camera, state.gridW, state.gridH);
  if (wallHit && wallHit.side && wallHit.index !== undefined) {
    const wd = state.stations.find((st) => st.wallSide === wallHit.side && st.wallIndex === wallHit.index);
    if (wd) {
      return { kind: 'station', id: wd.id, gx: wd.gx, gy: wd.gy };
    }
  }
  const g = screenToGrid(sx, sy, viewWidth, viewHeight, camera);
  if (state.decorateMode && isInBounds(g.gx, g.gy, state.gridW, state.gridH)) {
    const wd = state.stations.find((st) => isWallDecorStation(st) && st.gx === g.gx && st.gy === g.gy);
    if (wd) {
      return { kind: 'station', id: wd.id, gx: wd.gx, gy: wd.gy };
    }
  }

  // 5. Floor tile fallback
  if (isInBounds(g.gx, g.gy, state.gridW, state.gridH)) {
    return { kind: 'tile', id: null, gx: g.gx, gy: g.gy };
  }
  return { kind: 'none', id: null, gx: g.gx, gy: g.gy };
}
