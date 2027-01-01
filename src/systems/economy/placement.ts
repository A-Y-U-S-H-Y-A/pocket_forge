import {
  DOOR_GRID_X,
  DOOR_GRID_Y,
  EXPANSION_BASE_COST_COINS,
  EXPANSION_BASE_COST_JADE,
  EXPANSION_COST_MULTIPLIER,
  EXPANSION_HEIGHT_INCREMENT,
  EXPANSION_MAX_HEIGHT,
  EXPANSION_MAX_WIDTH,
  EXPANSION_UNLOCK_LEVEL,
  EXPANSION_WIDTH_INCREMENT,
  GRID_H,
  GRID_W,
  MAX_DISPLAY_SLOTS,
  SELL_REFUND_RATIO,
  STATION_PRICES,
} from '../../contracts/constants';
import type { DecorId, IngredientId, StationBuyId } from '../../contracts/ids';
import type { GameState, StationEntity } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { nextId } from '../../core/id-gen';
import { isInBounds } from '../../core/iso-math';
import { getDecor } from '../../data/decor';
import { getIngredient } from '../../data/ingredients';
import { getStationVariant } from '../../data/stations';
import { recomputeReputation, spendCoins, spendJade } from './currency';

// ----- Bag inventory for shop purchases that have been bought but not yet placed -----

export function stationInventoryKey(stationType: StationBuyId, variant?: string): string {
  const id =
    stationType === 'kettle' || stationType === 'display_table' ? getStationVariant(stationType, variant).id : '';
  return `${stationType}:${id}`;
}

export function getStationInventoryCount(state: GameState, stationType: StationBuyId, variant?: string): number {
  return state.stationInventory[stationInventoryKey(stationType, variant)] ?? 0;
}

export function getDecorInventoryCount(state: GameState, decorId: DecorId): number {
  return state.decorInventory[decorId] ?? 0;
}

export function getPlantInventoryCount(state: GameState, ingredientId: IngredientId): number {
  return state.plantInventory[ingredientId] ?? 0;
}

function takeOneFromInventory(map: Record<string, number>, key: string): boolean {
  const count = map[key] ?? 0;
  if (count <= 0) return false;
  map[key] = count - 1;
  return true;
}

export function buyStationUnit(
  state: GameState,
  stationType: StationBuyId,
  variant: string | undefined,
  bus: EventBus,
): boolean {
  const varDef =
    stationType === 'kettle' || stationType === 'display_table' ? getStationVariant(stationType, variant) : null;
  const unlockLevel = varDef ? varDef.unlockLevel : STATION_PRICES[stationType].unlockLevel;
  const cost = varDef ? varDef.cost : STATION_PRICES[stationType].coins;
  const currency = varDef ? varDef.currency : 'coins';
  if (state.level < unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = currency === 'coins' ? spendCoins(state, cost) : spendJade(state, cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Not enough ${currency}!`, tone: 'warn' });
    return false;
  }
  const key = stationInventoryKey(stationType, variant);
  state.stationInventory[key] = (state.stationInventory[key] ?? 0) + 1;
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought ${varDef?.name ?? stationType} — tap a tile to place it!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function buyDecorUnit(state: GameState, decorId: DecorId, bus: EventBus): boolean {
  const def = getDecor(decorId);
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = def.currency === 'coins' ? spendCoins(state, def.cost) : spendJade(state, def.cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Not enough ${def.currency}!`, tone: 'warn' });
    return false;
  }
  state.decorInventory[decorId] = (state.decorInventory[decorId] ?? 0) + 1;
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought ${def.name} — tap a tile to place it!`, tone: 'good' });
  bus.emit({ type: 'quest_event', goalType: 'buy_decor', targetId: decorId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function buyPlantUnit(state: GameState, ingredientId: IngredientId, bus: EventBus): boolean {
  const ing = getIngredient(ingredientId);
  if (state.level < ing.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${ing.unlockLevel}`, tone: 'warn' });
    return false;
  }
  if (!spendCoins(state, ing.plantCost)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Not enough coins!', tone: 'warn' });
    return false;
  }
  state.plantInventory[ingredientId] = (state.plantInventory[ingredientId] ?? 0) + 1;
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought ${ing.name} planter — tap a tile to place it!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function isWallDecorId(decorId: DecorId): boolean {
  return getDecor(decorId).mount === 'wall';
}

export function isDoorDecorId(decorId: DecorId): boolean {
  return !!getDecor(decorId).isDoor;
}

export function isDoorStation(st: StationEntity): boolean {
  return st.type === 'decor' && !!st.decorId && isDoorDecorId(st.decorId);
}

export function getShopDoor(state: GameState): StationEntity | undefined {
  return state.stations.find((st) => isDoorStation(st));
}

export function isShopDoorOpen(state: GameState): boolean {
  const door = getShopDoor(state);
  return !!door && door.doorOpen !== false;
}

export function toggleShopDoor(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && isDoorStation(s));
  if (!st) return false;
  st.doorOpen = st.doorOpen === false;
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({
    type: 'toast',
    text: st.doorOpen ? 'Door opened — customers welcome!' : 'Door closed — customers stopped entering.',
    tone: st.doorOpen ? 'good' : 'warn',
  });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function isWallDecorStation(st: StationEntity): boolean {
  return st.wallSide !== undefined && st.wallIndex !== undefined;
}

export function wallSegmentToGrid(side: 'left' | 'right', index: number): { gx: number; gy: number } {
  return side === 'left' ? { gx: 0, gy: index } : { gx: index, gy: 0 };
}

export function canPlaceWallAt(
  state: GameState,
  side: 'left' | 'right',
  index: number,
  ignoreStationId?: string,
): boolean {
  if (side === 'left' ? (index < 0 || index >= state.gridH) : (index < 0 || index >= state.gridW)) {
    return false;
  }
  if (state.stations.some((st) => st.id !== ignoreStationId && st.wallSide === side && st.wallIndex === index)) {
    return false;
  }
  const { gx, gy } = wallSegmentToGrid(side, index);
  return canPlaceAt(state, gx, gy, ignoreStationId, false);
}

export function placeBoughtWallDecor(
  state: GameState,
  decorId: DecorId,
  side: 'left' | 'right',
  index: number,
  bus: EventBus,
  fromInventory = false,
): boolean {
  const def = getDecor(decorId);
  if (def.mount !== 'wall') return false;
  const existingDoor = def.isDoor ? getShopDoor(state) : undefined;
  if (!canPlaceWallAt(state, side, index, existingDoor?.id)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Wall or floor tile below is occupied!', tone: 'warn' });
    return false;
  }
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = fromInventory
    ? takeOneFromInventory(state.decorInventory as Record<string, number>, decorId)
    : def.currency === 'coins'
      ? spendCoins(state, def.cost)
      : spendJade(state, def.cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: fromInventory ? 'None left in inventory!' : `Not enough ${def.currency}!`,
      tone: 'warn',
    });
    return false;
  }
  const { gx, gy } = wallSegmentToGrid(side, index);
  if (def.isDoor && existingDoor) {
    // Only one door allowed: replace/move the existing compulsory door in place
    existingDoor.decorId = decorId;
    existingDoor.wallSide = side;
    existingDoor.wallIndex = index;
    existingDoor.gx = gx;
    existingDoor.gy = gy;
    bus.emit({ type: 'toast', text: `Door updated to ${def.name}!`, tone: 'good' });
  } else {
    state.stations.push({
      id: nextId(state, def.isDoor ? 'dr' : 'wd'),
      type: 'decor',
      gx,
      gy,
      decorId,
      wallSide: side,
      wallIndex: index,
      ...(def.isDoor ? { doorOpen: true } : {}),
    });
  }
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'burst', gx, gy, kind: 'sparkle', color: def.accentColor, count: 10 });
  if (!fromInventory) bus.emit({ type: 'quest_event', goalType: 'buy_decor', targetId: decorId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function moveWallDecor(
  state: GameState,
  stationId: string,
  side: 'left' | 'right',
  index: number,
  bus: EventBus,
): boolean {
  const st = state.stations.find((s) => s.id === stationId);
  if (!st || !isWallDecorStation(st)) return false;
  if (!canPlaceWallAt(state, side, index, stationId)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Wall or floor tile below is occupied!', tone: 'warn' });
    return false;
  }
  const { gx, gy } = wallSegmentToGrid(side, index);
  st.wallSide = side;
  st.wallIndex = index;
  st.gx = gx;
  st.gy = gy;
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function isTileWalkable(state: GameState, gx: number, gy: number): boolean {
  if (!isInBounds(gx, gy, state.gridW, state.gridH)) return false;
  for (const st of state.stations) {
    if (st.gx !== gx || st.gy !== gy) continue;
    if (st.type === 'decor' && st.decorId && getDecor(st.decorId).walkable) continue;
    return false;
  }
  if (state.pets.some((p) => Math.round(p.gx) === gx && Math.round(p.gy) === gy)) {
    return false;
  }
  return true;
}

export function canPlaceAt(
  state: GameState,
  gx: number,
  gy: number,
  ignoreStationId?: string,
  _allowWalkableDecor = false,
  ignorePetId?: string,
): boolean {
  if (!isInBounds(gx, gy, state.gridW, state.gridH)) return false;
  if (state.stations.some((st) => st.id !== ignoreStationId && st.gx === gx && st.gy === gy)) {
    return false;
  }
  if (state.pets.some((p) => p.id !== ignorePetId && Math.round(p.gx) === gx && Math.round(p.gy) === gy)) {
    return false;
  }
  return true;
}

export function placeBoughtStation(
  state: GameState,
  stationType: StationBuyId,
  gx: number,
  gy: number,
  bus: EventBus,
  variant?: string,
  fromInventory = false,
): boolean {
  if (!canPlaceAt(state, gx, gy)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Cannot place there!', tone: 'warn' });
    return false;
  }
  const varDef =
    stationType === 'kettle' || stationType === 'display_table'
      ? getStationVariant(stationType, variant)
      : null;
  const unlockLevel = varDef ? varDef.unlockLevel : STATION_PRICES[stationType].unlockLevel;
  const cost = varDef ? varDef.cost : STATION_PRICES[stationType].coins;
  const currency = varDef ? varDef.currency : 'coins';

  if (state.level < unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = fromInventory
    ? takeOneFromInventory(state.stationInventory, stationInventoryKey(stationType, variant))
    : currency === 'coins'
      ? spendCoins(state, cost)
      : spendJade(state, cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: fromInventory ? 'None left in inventory!' : `Not enough ${currency}!`,
      tone: 'warn',
    });
    return false;
  }
  let entity: StationEntity;
  if (stationType === 'planter') {
    entity = {
      id: nextId(state, 'pl'), type: 'planter', gx, gy,
      planter: { ingredientId: null, progressSec: 0, growDurationSec: 0, watered: false, ready: false },
    };
  } else if (stationType === 'kettle') {
    entity = {
      id: nextId(state, 'kt'), type: 'kettle', gx, gy, variant: varDef?.id,
      kettle: {
        teaId: null, progressSec: 0, brewDurationSec: 0, ready: false,
        mixAttempted: false, mixQuality: 'normal', mixMultiplier: 1,
        mixNeedlePos: 0, mixNeedleDir: 1, mixSweetCenter: 0.5,
      },
    };
  } else {
    entity = {
      id: nextId(state, 'tb'), type: 'display_table', gx, gy, variant: varDef?.id,
      display: { maxSlots: MAX_DISPLAY_SLOTS, slots: [] },
    };
  }
  state.stations.push(entity);
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'burst', gx, gy, kind: 'sparkle', color: '#ffe68a', count: 10 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function placeBoughtPlant(
  state: GameState,
  ingredientId: IngredientId,
  gx: number,
  gy: number,
  bus: EventBus,
  fromInventory = false,
): boolean {
  const ing = getIngredient(ingredientId);
  if (!canPlaceAt(state, gx, gy)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Tile is occupied!', tone: 'warn' });
    return false;
  }
  if (state.level < ing.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${ing.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paidPlant = fromInventory
    ? takeOneFromInventory(state.plantInventory as Record<string, number>, ingredientId)
    : spendCoins(state, ing.plantCost);
  if (!paidPlant) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: fromInventory ? 'None left in inventory!' : 'Not enough coins!',
      tone: 'warn',
    });
    return false;
  }
  state.stations.push({
    id: nextId(state, 'pl'),
    type: 'planter',
    gx,
    gy,
    planter: {
      ingredientId,
      progressSec: 0,
      growDurationSec: ing.growSeconds,
      watered: false,
      ready: false,
    },
  });
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'sfx', sfx: 'plant' });
  bus.emit({ type: 'burst', gx, gy, kind: 'leaf', color: ing.color, count: 10 });
  bus.emit({ type: 'quest_event', goalType: 'plant', targetId: ingredientId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function placeBoughtDecor(
  state: GameState,
  decorId: DecorId,
  gx: number,
  gy: number,
  bus: EventBus,
  fromInventory = false,
): boolean {
  const def = getDecor(decorId);
  if (!canPlaceAt(state, gx, gy, undefined, def.walkable)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Tile is occupied!', tone: 'warn' });
    return false;
  }
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = fromInventory
    ? takeOneFromInventory(state.decorInventory as Record<string, number>, decorId)
    : def.currency === 'coins'
      ? spendCoins(state, def.cost)
      : spendJade(state, def.cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: fromInventory ? 'None left in inventory!' : `Not enough ${def.currency}!`,
      tone: 'warn',
    });
    return false;
  }
  state.stations.push({ id: nextId(state, 'dc'), type: 'decor', gx, gy, decorId });
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'burst', gx, gy, kind: 'sparkle', color: def.accentColor, count: 10 });
  if (!fromInventory) bus.emit({ type: 'quest_event', goalType: 'buy_decor', targetId: decorId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function moveStation(
  state: GameState,
  stationId: string,
  gx: number,
  gy: number,
  bus: EventBus,
): boolean {
  const st = state.stations.find((s) => s.id === stationId);
  if (!st) return false;
  const allowWalkable = st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
  if (!canPlaceAt(state, gx, gy, stationId, allowWalkable)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Cannot move there!', tone: 'warn' });
    return false;
  }
  st.gx = gx;
  st.gy = gy;
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'state_changed' });
  return true;
}

/**
 * Picks a placed station/decor/planter back up into the bag inventory
 * (the reverse of placing it from inventory). Unlike selling, the item is
 * kept — it can be placed again from the shop's Inventory tab. Fixtures that
 * must stay (the shop door, the register) and an occupied kettle can't be bagged.
 */
export function putStationInInventory(state: GameState, stationId: string, bus: EventBus): boolean {
  const idx = state.stations.findIndex((s) => s.id === stationId);
  if (idx < 0) return false;
  const st = state.stations[idx];
  if (st.type === 'register') {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'The register is a shop fixture — it stays put!', tone: 'warn' });
    return false;
  }
  if (isDoorStation(st)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Your shop must have a door!', tone: 'warn' });
    return false;
  }
  if (st.type === 'kettle' && st.kettle?.pendingCup) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Kettle is occupied — place its tea on a table first!', tone: 'warn' });
    return false;
  }
  let name: string = st.type;
  if (st.type === 'kettle' || st.type === 'display_table') {
    const varDef = getStationVariant(st.type, st.variant);
    name = varDef.name;
    const key = stationInventoryKey(st.type, st.variant);
    state.stationInventory[key] = (state.stationInventory[key] ?? 0) + 1;
  } else if (st.type === 'planter') {
    if (st.planter?.ingredientId) {
      name = `${getIngredient(st.planter.ingredientId).name} planter`;
      const key = st.planter.ingredientId;
      state.plantInventory[key] = (state.plantInventory[key] ?? 0) + 1;
    } else {
      name = 'Planter';
      const key = stationInventoryKey('planter');
      state.stationInventory[key] = (state.stationInventory[key] ?? 0) + 1;
    }
  } else if (st.type === 'decor' && st.decorId) {
    name = getDecor(st.decorId).name;
    state.decorInventory[st.decorId] = (state.decorInventory[st.decorId] ?? 0) + 1;
  }
  state.stations.splice(idx, 1);
  if (state.selected.kind === 'station' && state.selected.id === stationId) {
    state.selected = { kind: 'none', id: null };
  }
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'toast', text: `${name} put in Inventory`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function sellStation(state: GameState, stationId: string, bus: EventBus): boolean {
  const idx = state.stations.findIndex((s) => s.id === stationId);
  if (idx < 0) return false;
  const st = state.stations[idx];
  if (isDoorStation(st)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Your shop must have a door!', tone: 'warn' });
    return false;
  }
  if (st.type === 'register') {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Your register cannot be sold — tap it to collect your coins!', tone: 'warn' });
    return false;
  }
  if (st.type === 'kettle' && st.kettle?.pendingCup) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Kettle is occupied — place its tea on a table first!', tone: 'warn' });
    return false;
  }
  if (st.type !== 'decor') {
    const count = state.stations.filter((s) => s.type === st.type).length;
    if (count <= 1 && st.type !== 'planter') {
      bus.emit({ type: 'sfx', sfx: 'error' });
      bus.emit({ type: 'toast', text: 'Keep at least one of each station!', tone: 'warn' });
      return false;
    }
    if (st.type === 'kettle' || st.type === 'display_table') {
      const varDef = getStationVariant(st.type, st.variant);
      const refund = Math.max(1, Math.floor(varDef.cost * SELL_REFUND_RATIO));
      if (varDef.currency === 'coins') {
        state.coins += refund;
        bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${refund}c`, color: '#ffd966' });
      } else {
        state.jade += refund;
        bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${refund} Jade`, color: '#69f0d2' });
      }
    } else {
      const baseCost = st.type === 'planter' && st.planter?.ingredientId
        ? getIngredient(st.planter.ingredientId).plantCost
        : STATION_PRICES[st.type].coins;
      const refund = Math.max(1, Math.floor(baseCost * SELL_REFUND_RATIO));
      state.coins += refund;
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${refund}c`, color: '#ffd966' });
    }
  } else if (st.decorId) {
    const def = getDecor(st.decorId);
    const refund = Math.max(1, Math.floor(def.cost * SELL_REFUND_RATIO));
    if (def.currency === 'coins') {
      state.coins += refund;
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${refund}c`, color: '#ffd966' });
    } else {
      state.jade += refund;
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${refund} Jade`, color: '#69f0d2' });
    }
  }
  state.stations.splice(idx, 1);
  if (state.selected.kind === 'station' && state.selected.id === stationId) {
    state.selected = { kind: 'none', id: null };
  }
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'coin' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function expansionCost(state: GameState): { coins: number; jade: number } {
  const expansions = Math.floor((state.gridW - GRID_W) / EXPANSION_WIDTH_INCREMENT);
  const coins = Math.floor(EXPANSION_BASE_COST_COINS * Math.pow(EXPANSION_COST_MULTIPLIER, expansions));
  const jade = Math.floor(EXPANSION_BASE_COST_JADE * Math.pow(EXPANSION_COST_MULTIPLIER, expansions));
  return { coins, jade };
}

export function canExpandGrid(state: GameState): boolean {
  if (state.level < EXPANSION_UNLOCK_LEVEL) return false;
  if (state.gridW >= EXPANSION_MAX_WIDTH || state.gridH >= EXPANSION_MAX_HEIGHT) return false;
  const cost = expansionCost(state);
  return state.coins >= cost.coins && state.jade >= cost.jade;
}

export function expandGrid(state: GameState, bus: EventBus): boolean {
  if (!canExpandGrid(state)) return false;
  const cost = expansionCost(state);
  if (!spendCoins(state, cost.coins)) return false;
  if (!spendJade(state, cost.jade)) {
    // Refund coins if jade fails
    state.coins += cost.coins;
    return false;
  }
  state.gridW = Math.min(EXPANSION_MAX_WIDTH, state.gridW + EXPANSION_WIDTH_INCREMENT);
  state.gridH = Math.min(EXPANSION_MAX_HEIGHT, state.gridH + EXPANSION_HEIGHT_INCREMENT);
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Shop expanded to ${state.gridW}x${state.gridH}!`, tone: 'good' });
  bus.emit({ type: 'burst', gx: DOOR_GRID_X, gy: DOOR_GRID_Y, kind: 'sparkle', color: '#ffe68a', count: 12 });
  bus.emit({ type: 'state_changed' });
  return true;
}
