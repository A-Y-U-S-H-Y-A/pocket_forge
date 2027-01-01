import type { DecorId, IngredientId, PetId, RoomSurfaceSlot, StationBuyId } from '../ids';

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
  kettlesSpoiled: number;
  petsReady: number;
  cupsSold: number;
  coinsEarned: number;
  xpEarned: number;
  trashSpawned: number;
  repChange: number;
  levelsGained: number;
}

export interface SelectionState {
  kind: 'none' | 'station' | 'customer' | 'pet' | 'trash' | 'tea';
  id: string | null;
}

export interface PendingPlacement {
  kind: 'buy_station' | 'buy_decor' | 'buy_plant' | 'buy_pet' | 'move_station' | 'move_pet' | 'paint_surface';
  // True when placing a unit already paid for and held in inventory (no charge on placement).
  fromInventory?: boolean;
  stationType?: StationBuyId;
  stationVariant?: string;
  decorId?: DecorId;
  ingredientId?: IngredientId;
  petId?: PetId;
  movingStationId?: string;
  movingPetId?: string;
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
  kind: 'none' | 'trash' | 'doober' | 'pet' | 'customer' | 'station' | 'tile';
  id: string | null;
  gx: number;
  gy: number;
}
