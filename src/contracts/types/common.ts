import type { DecorId, RoomSurfaceSlot, StationBuyId } from '../ids';

export interface GridPos {
  gx: number;
  gy: number;
}

export interface ScreenPos {
  x: number;
  y: number;
}

export interface CameraState {
  offsetX: number;
  offsetY: number;
  zoom: number;
}

export interface OfflineSummary {
  elapsedSec: number;
  plantersReady: number;
  kettlesReady: number;
  petsReady: number;
}

export interface SelectionState {
  kind: 'none' | 'station' | 'customer' | 'pet' | 'trash';
  id: string | null;
}

export interface PendingPlacement {
  kind: 'buy_station' | 'buy_decor' | 'move_station' | 'paint_surface';
  stationType?: StationBuyId;
  decorId?: DecorId;
  movingStationId?: string;
  surfaceSlot?: RoomSurfaceSlot;
  surfaceStyleId?: string;
}

export interface SurfaceTarget {
  slot: RoomSurfaceSlot;
  key: string;
  gx: number;
  gy: number;
  side?: 'left' | 'right';
  index?: number;
}

export interface HitResult {
  kind: 'none' | 'trash' | 'pet' | 'customer' | 'station' | 'tile';
  id: string | null;
  gx: number;
  gy: number;
}
