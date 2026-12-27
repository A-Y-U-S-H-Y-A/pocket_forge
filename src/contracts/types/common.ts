import type { DecorId, StationBuyId } from '../ids';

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
  kind: 'buy_station' | 'buy_decor' | 'move_station';
  stationType?: StationBuyId;
  decorId?: DecorId;
  movingStationId?: string;
}

export interface HitResult {
  kind: 'none' | 'trash' | 'pet' | 'customer' | 'station' | 'tile';
  id: string | null;
  gx: number;
  gy: number;
}
