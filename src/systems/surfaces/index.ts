import {
  EDGE_STYLE_IDS,
  FLOOR_STYLE_IDS,
  WALL_STYLE_IDS,
  type EdgeStyleId,
  type FloorStyleId,
  type RoomSurfaceSlot,
  type WallStyleId,
} from '../../contracts/ids';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import {
  DEFAULT_EDGE_STYLE,
  DEFAULT_FLOOR_STYLE,
  DEFAULT_WALL_STYLE,
  getSurfaceDef,
} from '../../data/surfaces';
import { spendCoins, spendJade } from '../economy/currency';

export function createEmptySurfaceInventories(): {
  floorInventory: Record<FloorStyleId, number>;
  wallInventory: Record<WallStyleId, number>;
  edgeInventory: Record<EdgeStyleId, number>;
} {
  const floorInventory = Object.fromEntries(FLOOR_STYLE_IDS.map((id) => [id, 0])) as Record<FloorStyleId, number>;
  const wallInventory = Object.fromEntries(WALL_STYLE_IDS.map((id) => [id, 0])) as Record<WallStyleId, number>;
  const edgeInventory = Object.fromEntries(EDGE_STYLE_IDS.map((id) => [id, 0])) as Record<EdgeStyleId, number>;
  return { floorInventory, wallInventory, edgeInventory };
}

export function getFloorAt(state: GameState, gx: number, gy: number): FloorStyleId {
  return state.floorTiles[`${gx},${gy}`] ?? DEFAULT_FLOOR_STYLE;
}

export function getWallAt(state: GameState, side: 'left' | 'right', index: number): WallStyleId {
  const key = `${side === 'left' ? 'L' : 'R'}:${index}`;
  return state.wallSegments[key] ?? DEFAULT_WALL_STYLE;
}

export function getEdgeAt(state: GameState, side: 'left' | 'right', index: number): EdgeStyleId {
  const key = `${side === 'left' ? 'L' : 'R'}:${index}`;
  return state.edgeSegments[key] ?? DEFAULT_EDGE_STYLE;
}

export function getSurfaceInventoryCount(state: GameState, slot: RoomSurfaceSlot, styleId: string): number {
  if (slot === 'floor') return state.floorInventory[styleId as FloorStyleId] ?? 0;
  if (slot === 'wall') return state.wallInventory[styleId as WallStyleId] ?? 0;
  return state.edgeInventory[styleId as EdgeStyleId] ?? 0;
}

function setSurfaceInventoryCount(state: GameState, slot: RoomSurfaceSlot, styleId: string, val: number): void {
  const clamped = Math.max(0, Math.floor(val));
  if (slot === 'floor') state.floorInventory[styleId as FloorStyleId] = clamped;
  else if (slot === 'wall') state.wallInventory[styleId as WallStyleId] = clamped;
  else state.edgeInventory[styleId as EdgeStyleId] = clamped;
}

function getPlacedAt(state: GameState, slot: RoomSurfaceSlot, key: string): string {
  if (slot === 'floor') return state.floorTiles[key] ?? DEFAULT_FLOOR_STYLE;
  if (slot === 'wall') return state.wallSegments[key] ?? DEFAULT_WALL_STYLE;
  return state.edgeSegments[key] ?? DEFAULT_EDGE_STYLE;
}

function setPlacedAt(state: GameState, slot: RoomSurfaceSlot, key: string, styleId: string): void {
  if (slot === 'floor') state.floorTiles[key] = styleId as FloorStyleId;
  else if (slot === 'wall') state.wallSegments[key] = styleId as WallStyleId;
  else state.edgeSegments[key] = styleId as EdgeStyleId;
}

export function buySurfaceUnit(
  state: GameState,
  slot: RoomSurfaceSlot,
  styleId: string,
  count: number,
  bus: EventBus,
): boolean {
  const def = getSurfaceDef(slot, styleId);
  if (!def || count <= 0) return false;

  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }

  const totalCost = def.cost * count;
  const paid = def.currency === 'coins' ? spendCoins(state, totalCost) : spendJade(state, totalCost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Need ${totalCost} ${def.currency}!`, tone: 'warn' });
    return false;
  }

  const cur = getSurfaceInventoryCount(state, slot, styleId);
  setSurfaceInventoryCount(state, slot, styleId, cur + count);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought ${count}× ${def.name} — tap a tile to paint it!`, tone: 'good' });
  return true;
}

/**
 * Replaces a single floor tile, wall line segment, or edge strip with `styleId`.
 * Uses 1 from inventory if available; otherwise buys 1 directly for `def.cost`.
 * Always returns the replaced old style (+1) back into inventory.
 */
export function paintSurfaceAt(
  state: GameState,
  slot: RoomSurfaceSlot,
  key: string,
  styleId: string,
  bus: EventBus,
): boolean {
  const def = getSurfaceDef(slot, styleId);
  if (!def) return false;

  const oldStyleId = getPlacedAt(state, slot, key);
  if (oldStyleId === styleId) {
    bus.emit({ type: 'toast', text: 'Already that style!', tone: 'warn' });
    return false;
  }

  const invCount = getSurfaceInventoryCount(state, slot, styleId);
  let usedFromInventory = false;

  if (invCount > 0) {
    setSurfaceInventoryCount(state, slot, styleId, invCount - 1);
    usedFromInventory = true;
  } else {
    if (state.level < def.unlockLevel) {
      bus.emit({ type: 'sfx', sfx: 'error' });
      bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
      return false;
    }
    const paid = def.currency === 'coins' ? spendCoins(state, def.cost) : spendJade(state, def.cost);
    if (!paid) {
      bus.emit({ type: 'sfx', sfx: 'error' });
      bus.emit({ type: 'toast', text: `Need ${def.cost} ${def.currency} (or stock in Inventory)!`, tone: 'warn' });
      return false;
    }
  }

  // Return replaced tile/segment back to inventory for future reuse
  const oldCount = getSurfaceInventoryCount(state, slot, oldStyleId);
  setSurfaceInventoryCount(state, slot, oldStyleId, oldCount + 1);
  setPlacedAt(state, slot, key, styleId);

  bus.emit({ type: 'sfx', sfx: usedFromInventory ? 'pop' : 'buy' });
  return true;
}
