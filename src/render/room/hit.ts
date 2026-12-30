import { FLOOR_SLAB_HEIGHT, GRID_H, GRID_W, TILE_H, TILE_W } from '../../contracts/constants';
import type { RoomSurfaceSlot } from '../../contracts/ids';
import type { CameraState, ScreenPos, SurfaceTarget } from '../../contracts/types';
import { getTileDiamond, gridToScreen, isInBounds, screenToGrid } from '../../core/iso-math';

/**
 * Inverse-affine test: returns true if (px, py) lies inside the parallelogram
 * defined by origin p0, U-axis (p1 - p0), and V-axis (p3 - p0).
 */
function pointInParallelogram(
  px: number,
  py: number,
  p0: ScreenPos,
  p1: ScreenPos,
  p3: ScreenPos,
): boolean {
  const ux = p1.x - p0.x;
  const uy = p1.y - p0.y;
  const vx = p3.x - p0.x;
  const vy = p3.y - p0.y;
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-6) return false;
  const dx = px - p0.x;
  const dy = py - p0.y;
  const u = (dx * vy - dy * vx) / det;
  const v = (ux * dy - uy * dx) / det;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}

export function hitTestSurfaceTarget(
  slot: RoomSurfaceSlot,
  sx: number,
  sy: number,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
  gridW = GRID_W,
  gridH = GRID_H,
): SurfaceTarget | null {
  const z = camera.zoom;

  if (slot === 'floor') {
    const g = screenToGrid(sx, sy, viewWidth, viewHeight, camera);
    if (!isInBounds(g.gx, g.gy, gridW, gridH)) return null;
    return { slot: 'floor', key: `${g.gx},${g.gy}`, gx: g.gx, gy: g.gy };
  }

  const hw = TILE_W * 0.5 * z;
  const hh = TILE_H * 0.5 * z;

  if (slot === 'wall') {
    const wallH = 142 * z;
    // Back-left wall: gridH segments aligned with tiles (0, gy) for gy = 0..gridH-1
    for (let gy = 0; gy < gridH; gy += 1) {
      const c = gridToScreen(0, gy, viewWidth, viewHeight, camera);
      const pts = getTileDiamond(c.x, c.y, z);
      // Base edge runs from left vertex pts[3] to top vertex pts[0]
      const a = pts[3];
      const b = pts[0];
      const p0 = { x: a.x, y: a.y - wallH };
      const p1 = { x: b.x, y: b.y - wallH };
      const p3 = a;
      if (pointInParallelogram(sx, sy, p0, p1, p3)) {
        return { slot: 'wall', key: `L:${gy}`, gx: 0, gy, side: 'left', index: gy };
      }
    }
    // Back-right wall: gridW segments aligned with tiles (gx, 0) for gx = 0..gridW-1
    for (let gx = 0; gx < gridW; gx += 1) {
      const c = gridToScreen(gx, 0, viewWidth, viewHeight, camera);
      const pts = getTileDiamond(c.x, c.y, z);
      // Base edge runs from top vertex pts[0] to right vertex pts[1]
      const a = pts[0];
      const b = pts[1];
      const p0 = { x: a.x, y: a.y - wallH };
      const p1 = { x: b.x, y: b.y - wallH };
      const p3 = a;
      if (pointInParallelogram(sx, sy, p0, p1, p3)) {
        return { slot: 'wall', key: `R:${gx}`, gx, gy: 0, side: 'right', index: gx };
      }
    }
    return null;
  }

  // Edge segments along front-left (gy = gridH - 1) and front-right (gx = gridW - 1)
  const thick = FLOOR_SLAB_HEIGHT * Math.hypot(1, TILE_H / TILE_W) * z;
  const hitPad = 6 * z; // slight extra vertical leeway for easier clicking
  for (let gx = 0; gx < gridW; gx += 1) {
    const c = gridToScreen(gx, gridH - 1, viewWidth, viewHeight, camera);
    const p0 = { x: c.x - hw, y: c.y - hitPad };
    const p1 = { x: c.x, y: c.y + hh - hitPad };
    const p3 = { x: c.x - hw, y: c.y + thick + hitPad };
    if (pointInParallelogram(sx, sy, p0, p1, p3)) {
      return { slot: 'edge', key: `L:${gx}`, gx, gy: gridH - 1, side: 'left', index: gx };
    }
  }
  for (let gy = 0; gy < gridH; gy += 1) {
    const c = gridToScreen(gridW - 1, gy, viewWidth, viewHeight, camera);
    const p0 = { x: c.x, y: c.y + hh - hitPad };
    const p1 = { x: c.x + hw, y: c.y - hitPad };
    const p3 = { x: c.x, y: c.y + hh + thick + hitPad };
    if (pointInParallelogram(sx, sy, p0, p1, p3)) {
      return { slot: 'edge', key: `R:${gy}`, gx: gridW - 1, gy, side: 'right', index: gy };
    }
  }
  return null;
}
