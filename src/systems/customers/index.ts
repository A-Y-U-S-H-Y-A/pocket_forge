import {
  CUSTOMER_DEMANDS_ENABLED,
  CUSTOMER_SPAWN_MAX_SEC,
  CUSTOMER_SPAWN_MIN_SEC,
  DOOR_GRID_X,
  DOOR_GRID_Y,
  EMPTY_TABLE_REP_PENALTY,
  MAX_CUSTOMERS_BASE,
  MAX_CUSTOMERS_CAP,
  SALE_REP_GAIN,
} from '../../contracts/constants';
import type { CustomerEntity, GameState, GridPos, TeaCupItem } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import type { TeaId } from '../../contracts/ids';
import { clamp, dist2D, nextId, pickRandom, randomRange } from '../../core/id-gen';
import { getCustomerDef, getEligibleCustomerDefs } from '../../data/customers';
import { getDecor } from '../../data/decor';
import { getIngredient } from '../../data/ingredients';
import { getTea, TEA_LIST } from '../../data/teas';
import { addXp, recomputeReputation } from '../economy/currency';
import { creditSaleCoins } from '../register';
import { getShopDoor, isTileWalkable } from '../economy/placement';

function adjustReputationDelta(state: GameState, delta: number): void {
  state.reputationDelta = clamp((state.reputationDelta ?? 0) + delta, -30, 25);
  recomputeReputation(state);
}

function getDoorPos(state: GameState): { gx: number; gy: number } {
  const door = getShopDoor(state);
  if (door) return { gx: door.gx, gy: door.gy };
  return { gx: DOOR_GRID_X, gy: DOOR_GRID_Y };
}

function pickWalkableTarget(state: GameState, minX: number, maxX: number, minY: number, maxY: number): { gx: number; gy: number } {
  for (let tries = 0; tries < 14; tries += 1) {
    const gx = randomRange(minX, maxX);
    const gy = randomRange(minY, maxY);
    const rx = Math.round(gx);
    const ry = Math.round(gy);
    const blocked = state.stations.some((s) => {
      if (s.gx !== rx || s.gy !== ry) return false;
      if (s.type === 'decor' && s.decorId && getDecor(s.decorId).walkable) return false;
      return true;
    });
    if (!blocked) return { gx, gy };
  }
  return { gx: DOOR_GRID_X, gy: Math.max(2, DOOR_GRID_Y - 1) };
}

// BFS over grid tiles, treating placed stations/pets as obstacles (walkable decor is passable).
// Start and goal tiles are always allowed (door threshold, table-front spot, ...).
function findTilePath(state: GameState, from: GridPos, to: GridPos): GridPos[] | null {
  const key = (x: number, y: number) => `${x},${y}`;
  if (from.gx === to.gx && from.gy === to.gy) return [{ gx: to.gx, gy: to.gy }];
  const prev = new Map<string, GridPos>();
  const seen = new Set<string>([key(from.gx, from.gy)]);
  const queue: GridPos[] = [from];
  let found = false;
  while (queue.length > 0 && !found) {
    const cur = queue.shift()!;
    const neighbors: GridPos[] = [
      { gx: cur.gx + 1, gy: cur.gy },
      { gx: cur.gx - 1, gy: cur.gy },
      { gx: cur.gx, gy: cur.gy + 1 },
      { gx: cur.gx, gy: cur.gy - 1 },
    ];
    for (const n of neighbors) {
      if (n.gx < 0 || n.gy < 0 || n.gx >= state.gridW || n.gy >= state.gridH) continue;
      const k = key(n.gx, n.gy);
      if (seen.has(k)) continue;
      const isGoal = n.gx === to.gx && n.gy === to.gy;
      if (!isGoal && !isTileWalkable(state, n.gx, n.gy)) continue;
      seen.add(k);
      prev.set(k, cur);
      if (isGoal) {
        found = true;
        break;
      }
      queue.push(n);
    }
  }
  if (!found) return null;
  const path: GridPos[] = [];
  let cur: GridPos = to;
  while (!(cur.gx === from.gx && cur.gy === from.gy)) {
    path.unshift(cur);
    const p = prev.get(key(cur.gx, cur.gy));
    if (!p) return null;
    cur = p;
  }
  return path;
}

// Keep c.path routed to c's current target: recompute when the goal changed or the
// next waypoint became blocked by newly placed furniture. Returns false if no route exists.
function ensureCustomerPath(state: GameState, c: CustomerEntity): boolean {
  const goal: GridPos = {
    gx: Math.min(state.gridW - 1, Math.max(0, Math.round(c.targetGx))),
    gy: Math.min(state.gridH - 1, Math.max(0, Math.round(c.targetGy))),
  };
  const last = c.path && c.path.length > 0 ? c.path[c.path.length - 1] : null;
  const goalMatches = last !== null && Math.round(last.gx) === goal.gx && Math.round(last.gy) === goal.gy;
  const next = c.path && c.path.length > 0 ? c.path[0] : null;
  const nextBlocked =
    next !== null &&
    !(Math.round(next.gx) === goal.gx && Math.round(next.gy) === goal.gy) &&
    !isTileWalkable(state, Math.round(next.gx), Math.round(next.gy));
  if (goalMatches && !nextBlocked) return true;

  const from: GridPos = {
    gx: Math.min(state.gridW - 1, Math.max(0, Math.round(c.gx))),
    gy: Math.min(state.gridH - 1, Math.max(0, Math.round(c.gy))),
  };
  const route = findTilePath(state, from, goal);
  if (!route) {
    c.path = [];
    return false;
  }
  // Intermediate waypoints are tile centres; finish exactly on the fractional target.
  c.path = [...route.slice(0, -1), { gx: c.targetGx, gy: c.targetGy }];
  return true;
}

export function getMaxCustomers(state: GameState): number {
  return clamp(MAX_CUSTOMERS_BASE + Math.floor(state.reputation / 20), MAX_CUSTOMERS_BASE, MAX_CUSTOMERS_CAP);
}

export function spawnCustomer(state: GameState, bus: EventBus): boolean {
  const door = getShopDoor(state);
  // Customers can only enter through an open door
  if (!door || door.doorOpen === false) return false;
  if (state.customers.length >= getMaxCustomers(state)) return false;
  const def = pickRandom(getEligibleCustomerDefs(state.reputation));
  const unlockedTeas = TEA_LIST.filter((t) => t.unlockLevel <= state.level);
  let desiredTeaId: TeaId | null = null;
  if (CUSTOMER_DEMANDS_ENABLED) {
    const favUnlocked = def.favoriteTeas.filter((id) => unlockedTeas.some((t) => t.id === id));
    desiredTeaId =
      favUnlocked.length > 0 && Math.random() < 0.7
        ? pickRandom(favUnlocked)
        : unlockedTeas.length > 0
          ? pickRandom(unlockedTeas).id
          : 'cozy_mint';
  }
  const spot = pickWalkableTarget(state, 1.5, 5.8, 2.5, 6.2);
  state.customers.push({
    id: nextId(state, 'cust'),
    typeId: def.id,
    gx: door.gx,
    gy: door.gy,
    targetGx: spot.gx,
    targetGy: spot.gy,
    phase: 'entering',
    desiredTeaId,
    heldCup: null,
    reservedStationId: null,
    patienceLeft: def.patienceSec,
    maxPatience: def.patienceSec,
    phaseTimer: 0,
    activeEffect: null,
    effectTimer: 0,
    bobSeed: Math.random() * Math.PI * 2,
    facing: 1,
  });
  bus.emit({ type: 'state_changed' });
  return true;
}

function payAndStartEffect(
  state: GameState,
  customer: CustomerEntity,
  cup: TeaCupItem,
  bonusTip: number,
  bus: EventBus,
): void {
  const tea = getTea(cup.teaId);
  const def = getCustomerDef(customer.typeId);
  const favBonus = def.favoriteTeas.includes(cup.teaId) ? 1.25 : 1.0;
  const payout = Math.round((tea.sellPrice + (cup.bonusCoins ?? 0)) * cup.sellMultiplier * def.tipMultiplier * favBonus * bonusTip);
  // Pocket Potions: sale coins land in the register till, not the purse — tap the register to collect.
  creditSaleCoins(state, payout);
  addXp(state, tea.xpReward, bus);
  adjustReputationDelta(state, SALE_REP_GAIN);
  customer.heldCup = cup;
  customer.reservedStationId = null;
  customer.activeEffect = tea.effectId;
  customer.effectTimer = 4.5;
  customer.phase = 'effect';
  customer.phaseTimer = 4.5;
  bus.emit({ type: 'sfx', sfx: bonusTip > 1 ? 'effect' : 'serve' });
  bus.emit({ type: 'float_text', gx: customer.gx, gy: customer.gy, text: `+${payout}c`, color: '#ffe66b', scale: 1.1 });
  // Authentic Pocket Potions detail: delighted guests occasionally gift a bonus herb ingredient!
  if (Math.random() < (bonusTip > 1 ? 0.32 : 0.16) && tea.ingredients.length > 0) {
    const gift = pickRandom(tea.ingredients);
    state.herbs[gift.id] = (state.herbs[gift.id] ?? 0) + 1;
    const ing = getIngredient(gift.id);
    bus.emit({
      type: 'float_text',
      gx: customer.gx,
      gy: customer.gy - 0.35,
      text: `+1 ${ing.name.split(' ').pop()}`,
      color: ing.accentColor,
      scale: 0.95,
    });
  }
  bus.emit({ type: 'burst', gx: customer.gx, gy: customer.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
  bus.emit({ type: 'quest_event', goalType: 'serve', targetId: tea.id, amount: 1 });
  bus.emit({ type: 'quest_event', goalType: 'apply_effect', targetId: tea.id, amount: 1 });
  bus.emit({ type: 'state_changed' });
}

export function applyTeaToCustomer(
  state: GameState,
  customerId: string,
  cupUid: string,
  bus: EventBus,
): boolean {
  const customer = state.customers.find((c) => c.id === customerId);
  if (!customer || (customer.phase !== 'browsing' && customer.phase !== 'waiting_order')) return false;
  const idx = state.teaInventory.findIndex((c) => c.uid === cupUid);
  if (idx < 0) return false;
  const stack = state.teaInventory[idx];
  const qty = stack.quantity ?? 1;
  const servedCup: TeaCupItem = { ...stack, quantity: 1 };
  if (qty <= 1) {
    state.teaInventory.splice(idx, 1);
  } else {
    stack.quantity = qty - 1;
  }
  payAndStartEffect(state, customer, servedCup, 1.3, bus);
  return true;
}

export function updateCustomers(
  state: GameState,
  dtSec: number,
  bus: EventBus,
): { servedCount: number; leftPos: Array<{ gx: number; gy: number }> } {
  let servedCount = 0;
  const leftPos: Array<{ gx: number; gy: number }> = [];

  const door = getShopDoor(state);
  if (door && door.doorOpen !== false) {
    state.nextCustomerTimer -= dtSec;
    if (state.nextCustomerTimer <= 0) {
      spawnCustomer(state, bus);
      state.nextCustomerTimer = randomRange(CUSTOMER_SPAWN_MIN_SEC, CUSTOMER_SPAWN_MAX_SEC);
    }
  }

  for (let i = state.customers.length - 1; i >= 0; i -= 1) {
    const c = state.customers[i];
    const def = getCustomerDef(c.typeId);
    const speed = def.walkSpeed * (c.activeEffect === 'dash_fast' ? 1.9 : 1);
    const d = dist2D(c.gx, c.gy, c.targetGx, c.targetGy);
    if (d > 0.04) {
      // Walk the tile route around placed furniture instead of straight through it.
      // Entering/leaving fall back to a direct walk if fully boxed in, so they never get stuck.
      const hasRoute = ensureCustomerPath(state, c);
      const waypoint = hasRoute && c.path && c.path.length > 0 ? c.path[0] : null;
      const moveX = waypoint ? waypoint.gx : c.targetGx;
      const moveY = waypoint ? waypoint.gy : c.targetGy;
      const mayMoveDirect = !hasRoute && (c.phase === 'entering' || c.phase === 'leaving');
      if (waypoint || mayMoveDirect) {
        const dw = dist2D(c.gx, c.gy, moveX, moveY);
        if (dw > 0.001) {
          const step = Math.min(dw, speed * dtSec);
          const dx = (moveX - c.gx) / dw;
          const dy = (moveY - c.gy) / dw;
          c.gx += dx * step;
          c.gy += dy * step;
          if (Math.abs(dx) > 0.05) c.facing = dx >= 0 ? 1 : -1;
        }
        // Waypoint reached: advance along the route (final waypoint is the exact target).
        if (waypoint && dw <= 0.12 && c.path && c.path.length > 0) {
          c.path.shift();
        }
      }
    }

    if (c.phase === 'entering') {
      if (d <= 0.1) {
        c.phase = 'browsing';
        c.phaseTimer = 1.4;
      }
    } else if (c.phase === 'browsing') {
      c.patienceLeft -= dtSec;
      c.phaseTimer -= dtSec;
      if (c.patienceLeft <= 0) {
        const dp = getDoorPos(state);
        c.phase = 'leaving';
        c.targetGx = dp.gx;
        c.targetGy = dp.gy;
        const hasStock = state.stations.some(
          (s) => s.type === 'display_table' && (s.display?.slots.length ?? 0) > 0,
        );
        if (!hasStock) {
          adjustReputationDelta(state, -EMPTY_TABLE_REP_PENALTY);
          bus.emit({
            type: 'float_text',
            gx: c.gx,
            gy: c.gy,
            text: `No tea! -${EMPTY_TABLE_REP_PENALTY} Rep`,
            color: '#ff9c8a',
          });
          bus.emit({ type: 'state_changed' });
        } else {
          bus.emit({ type: 'float_text', gx: c.gx, gy: c.gy, text: 'Maybe later!', color: '#f5d2c4' });
        }
      } else if (c.phaseTimer <= 0) {
        let table;
        const stockedTables = state.stations.filter(
          (s) => s.type === 'display_table' && (s.display?.slots.length ?? 0) > 0,
        );
        if (CUSTOMER_DEMANDS_ENABLED) {
          const preferredTables = stockedTables.filter(
            (s) => s.display?.slots.some((cup) => cup.teaId === c.desiredTeaId),
          );
          const pool = preferredTables.length > 0 ? preferredTables : stockedTables;
          table = pool.length > 0 ? pickRandom(pool) : undefined;
        } else {
          table = stockedTables.length > 0 ? pickRandom(stockedTables) : undefined;
        }
        if (table) {
          c.reservedStationId = table.id;
          c.targetGx = table.gx;
          c.targetGy = Math.min(state.gridH - 1, table.gy + 0.9);
          c.phase = 'waiting_order';
        } else {
          const spot = pickWalkableTarget(state, 1.5, 5.8, 3.0, 6.2);
          c.targetGx = spot.gx;
          c.targetGy = spot.gy;
          c.phaseTimer = 2.6;
        }
      }
    } else if (c.phase === 'waiting_order') {
      c.patienceLeft -= dtSec;
      if (c.patienceLeft <= 0) {
        const dp = getDoorPos(state);
        const reservedId = c.reservedStationId;
        c.reservedStationId = null;
        c.phase = 'leaving';
        c.targetGx = dp.gx;
        c.targetGy = dp.gy;
        const hasStock = state.stations.some(
          (s) => s.type === 'display_table' && (s.display?.slots.length ?? 0) > 0,
        );
        const reservedTableEmpty =
          !reservedId ||
          !state.stations.some(
            (s) => s.id === reservedId && s.type === 'display_table' && (s.display?.slots.length ?? 0) > 0,
          );
        if (!hasStock || reservedTableEmpty) {
          adjustReputationDelta(state, -EMPTY_TABLE_REP_PENALTY);
          bus.emit({
            type: 'float_text',
            gx: c.gx,
            gy: c.gy,
            text: `No tea! -${EMPTY_TABLE_REP_PENALTY} Rep`,
            color: '#ff9c8a',
          });
          bus.emit({ type: 'state_changed' });
        } else {
          bus.emit({ type: 'float_text', gx: c.gx, gy: c.gy, text: 'Maybe later!', color: '#f5d2c4' });
        }
      } else if (d <= 0.25 && c.reservedStationId) {
        const table = state.stations.find((s) => s.id === c.reservedStationId && s.display);
        if (table && table.display && table.display.slots.length > 0) {
          let wantIdx = Math.floor(Math.random() * table.display.slots.length);
          if (CUSTOMER_DEMANDS_ENABLED && c.desiredTeaId) {
            const matchingIndices = table.display.slots
              .map((cup, idx) => (cup.teaId === c.desiredTeaId ? idx : -1))
              .filter((idx) => idx >= 0);
            if (matchingIndices.length > 0) wantIdx = pickRandom(matchingIndices);
          }
          const stack = table.display.slots[wantIdx];
          const qty = stack.quantity ?? 1;
          const servedCup: TeaCupItem = { ...stack, quantity: 1 };
          if (qty <= 1) {
            table.display.slots.splice(wantIdx, 1);
          } else {
            stack.quantity = qty - 1;
          }
          // Guarantee empty tables never retain zero-quantity slots
          table.display.slots = table.display.slots.filter((s) => (s.quantity ?? 1) > 0);
          payAndStartEffect(state, c, servedCup, 1.0, bus);
          servedCount += 1;
        } else {
          c.reservedStationId = null;
          c.phase = 'browsing';
          c.phaseTimer = 1.5;
        }
      }
    } else if (c.phase === 'effect') {
      c.effectTimer -= dtSec;
      if (c.effectTimer <= 0) {
        const dp = getDoorPos(state);
        leftPos.push({ gx: c.gx, gy: c.gy });
        c.phase = 'leaving';
        c.targetGx = dp.gx;
        c.targetGy = dp.gy;
      }
    } else if (c.phase === 'leaving') {
      if (d <= 0.15) {
        if (state.selected.kind === 'customer' && state.selected.id === c.id) {
          state.selected = { kind: 'none', id: null };
        }
        state.customers.splice(i, 1);
      }
    }
  }

  return { servedCount, leftPos };
}
