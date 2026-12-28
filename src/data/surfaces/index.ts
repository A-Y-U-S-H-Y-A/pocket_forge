import surfacesJson from './surfaces.json';
import type { EdgeStyleId, FloorStyleId, RoomSurfaceSlot, WallStyleId } from '../../contracts/ids';
import type { EdgeStyleDef, FloorStyleDef, SurfaceStyleDef, WallStyleDef } from '../../contracts/types';

export const DEFAULT_FLOOR_STYLE: FloorStyleId = 'honey_oak';
export const DEFAULT_WALL_STYLE: WallStyleId = 'rose_stripe';
export const DEFAULT_EDGE_STYLE: EdgeStyleId = 'mahogany_trim';

export const FLOOR_STYLES = surfacesJson.floors as FloorStyleDef[];
export const WALL_STYLES = surfacesJson.walls as WallStyleDef[];
export const EDGE_STYLES = surfacesJson.edges as EdgeStyleDef[];

export const FLOOR_STYLE_MAP: Record<FloorStyleId, FloorStyleDef> = Object.fromEntries(
  FLOOR_STYLES.map((s) => [s.id, s]),
) as Record<FloorStyleId, FloorStyleDef>;

export const WALL_STYLE_MAP: Record<WallStyleId, WallStyleDef> = Object.fromEntries(
  WALL_STYLES.map((s) => [s.id, s]),
) as Record<WallStyleId, WallStyleDef>;

export const EDGE_STYLE_MAP: Record<EdgeStyleId, EdgeStyleDef> = Object.fromEntries(
  EDGE_STYLES.map((s) => [s.id, s]),
) as Record<EdgeStyleId, EdgeStyleDef>;

export function getFloorStyle(id: FloorStyleId): FloorStyleDef {
  return FLOOR_STYLE_MAP[id] ?? FLOOR_STYLES[0];
}

export function getWallStyle(id: WallStyleId): WallStyleDef {
  return WALL_STYLE_MAP[id] ?? WALL_STYLES[0];
}

export function getEdgeStyle(id: EdgeStyleId): EdgeStyleDef {
  return EDGE_STYLE_MAP[id] ?? EDGE_STYLES[0];
}

export function getSurfaceList(slot: RoomSurfaceSlot): SurfaceStyleDef[] {
  if (slot === 'floor') return FLOOR_STYLES;
  if (slot === 'wall') return WALL_STYLES;
  return EDGE_STYLES;
}

export function getSurfaceDef(slot: RoomSurfaceSlot, id: string): SurfaceStyleDef | undefined {
  return getSurfaceList(slot).find((s) => s.id === id);
}

export function getSurfacePreviewUrl(def: SurfaceStyleDef): string {
  if (def.slot === 'floor') return def.textures.tileA;
  if (def.slot === 'wall') return def.textures.wallpaper;
  return def.textures.trim;
}
