import {
  GRID_H,
  GRID_W,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
  TILE_H,
  TILE_W,
} from '../../contracts/constants';
import type { CameraState, GridPos, ScreenPos } from '../../contracts/types';

export function getRoomOrigin(viewWidth: number, viewHeight: number, camera: CameraState): ScreenPos {
  return {
    x: viewWidth * 0.5 + camera.offsetX,
    y: viewHeight * 0.5 - (GRID_W + GRID_H) * TILE_H * 0.25 * camera.zoom + 30 + camera.offsetY,
  };
}

export function gridToScreen(
  gx: number,
  gy: number,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
): ScreenPos {
  const origin = getRoomOrigin(viewWidth, viewHeight, camera);
  return {
    x: origin.x + (gx - gy) * (TILE_W * 0.5) * camera.zoom,
    y: origin.y + (gx + gy + 1) * (TILE_H * 0.5) * camera.zoom,
  };
}

export function screenToGrid(
  sx: number,
  sy: number,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
): GridPos {
  const origin = getRoomOrigin(viewWidth, viewHeight, camera);
  const dx = (sx - origin.x) / (TILE_W * 0.5 * camera.zoom);
  const dy = (sy - origin.y) / (TILE_H * 0.5 * camera.zoom) - 1;
  return {
    gx: Math.round((dx + dy) * 0.5),
    gy: Math.round((dy - dx) * 0.5),
  };
}

export function isInBounds(gx: number, gy: number, w = GRID_W, h = GRID_H): boolean {
  return Number.isInteger(gx) && Number.isInteger(gy) && gx >= 0 && gx < w && gy >= 0 && gy < h;
}

export function getTileDiamond(cx: number, cy: number, zoom = 1): [ScreenPos, ScreenPos, ScreenPos, ScreenPos] {
  const hw = TILE_W * 0.5 * zoom;
  const hh = TILE_H * 0.5 * zoom;
  return [
    { x: cx, y: cy - hh },
    { x: cx + hw, y: cy },
    { x: cx, y: cy + hh },
    { x: cx - hw, y: cy },
  ];
}

export function depthKey(gx: number, gy: number, layerOffset = 0): number {
  return (gx + gy) * 100 + gx * 0.01 + layerOffset;
}

export function clampZoom(zoom: number): number {
  return Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
}
