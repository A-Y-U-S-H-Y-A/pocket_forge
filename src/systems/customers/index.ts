import {
  CUSTOMER_SPAWN_MAX_SEC,
  CUSTOMER_SPAWN_MIN_SEC,
  DOOR_GRID_X,
  DOOR_GRID_Y,
  GRID_H,
  MAX_CUSTOMERS_BASE,
  MAX_CUSTOMERS_CAP,
} from '../../contracts/constants';
import type { CustomerEntity, GameState, TeaCupItem } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { clamp, dist2D, nextId, pickRandom, randomRange } from '../../core/id-gen';
import { getCustomerDef, getEligibleCustomerDefs } from '../../data/customers';
import { getDecor } from '../../data/decor';
import { getIngredient } from '../../data/ingredients';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getTea, TEA_LIST } from '../../data/teas';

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

function grantXp(state: GameState, amount: number, bus: EventBus): void {
  state.xp += Math.max(0, Math.round(amount));
  const next = getLevelForXp(state.xp);
  while (state.level < next) {
    state.level += 1;
    const def = getLevelDef(state.level);
    state.coins += def.rewardCoins;
    state.jade += def.rewardJade;
    bus.emit({ type: 'sfx', sfx: 'levelUp' });
    bus.emit({ type: 'toast', text: `Level ${state.level}! +${def.rewardCoins}c +${def.rewardJade} Jade`, tone: 'level' });
    bus.emit({ type: 'quest_event', goalType: 'reach_level', amount: state.level });
  }
}

export function getMaxCustomers(state: GameState): number {
  return clamp(MAX_CUSTOMERS_BASE + Math.floor(state.reputation / 20), MAX_CUSTOMERS_BASE, MAX_CUSTOMERS_CAP);
}

export function spawnCustomer(state: GameState, bus: EventBus): boolean {
  if (state.customers.length >= getMaxCustomers(state)) return false;
  const def = pickRandom(getEligibleCustomerDefs(state.reputation));
  const unlockedTeas = TEA_LIST.filter((t) => t.unlockLevel <= state.level);
  const favUnlocked = def.favoriteTeas.filter((id) => unlockedTeas.some((t) => t.id === id));
  const desiredTeaId = favUnlocked.length > 0 && Math.random() < 0.7
    ? pickRandom(favUnlocked)
    : (unlockedTeas.length > 0 ? pickRandom(unlockedTeas).id : 'cozy_mint');
  const spot = pickWalkableTarget(state, 1.5, 5.8, 3.0, 6.2);
  state.customers.push({
    id: nextId(state, 'cust'),
    typeId: def.id,
    gx: DOOR_GRID_X,
    gy: DOOR_GRID_Y,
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
  const payout = Math.round(tea.sellPrice * cup.sellMultiplier * def.tipMultiplier * favBonus * bonusTip);
  state.coins += payout;
  grantXp(state, tea.xpReward, bus);
  customer.heldCup = cup;
  customer.reservedStationId = null;
  customer.activeEffect = tea.effectId;
  customer.effectTimer = 4.5;
  customer.phase = 'effect';
  customer.phaseTimer = 4.5;
  bus.emit({ type: 'sfx', sfx: bonusTip > 1 ? 'effect' : 'serve' });
  bus.emit({ type: 'sfx', sfx: 'coin' });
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
  const [cup] = state.teaInventory.splice(idx, 1);
  payAndStartEffect(state, customer, cup, 1.3, bus);
  bus.emit({ type: 'quest_event', goalType: 'apply_effect', targetId: cup.teaId, amount: 1 });
  return true;
}

export function updateCustomers(
  state: GameState,
  dtSec: number,
  bus: EventBus,
): { servedCount: number; leftPos: Array<{ gx: number; gy: number }> } {
  let servedCount = 0;
  const leftPos: Array<{ gx: number; gy: number }> = [];

  state.nextCustomerTimer -= dtSec;
  if (state.nextCustomerTimer <= 0) {
    spawnCustomer(state, bus);
    state.nextCustomerTimer = randomRange(CUSTOMER_SPAWN_MIN_SEC, CUSTOMER_SPAWN_MAX_SEC);
  }

  for (let i = state.customers.length - 1; i >= 0; i -= 1) {
    const c = state.customers[i];
    const def = getCustomerDef(c.typeId);
    const speed = def.walkSpeed * (c.activeEffect === 'dash_fast' ? 1.9 : 1);
    const d = dist2D(c.gx, c.gy, c.targetGx, c.targetGy);
    if (d > 0.04) {
      const step = Math.min(d, speed * dtSec);
      const dx = (c.targetGx - c.gx) / d;
      const dy = (c.targetGy - c.gy) / d;
      c.gx += dx * step;
      c.gy += dy * step;
      if (Math.abs(dx) > 0.05) c.facing = dx >= 0 ? 1 : -1;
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
        c.phase = 'leaving';
        c.targetGx = DOOR_GRID_X;
        c.targetGy = DOOR_GRID_Y;
        bus.emit({ type: 'float_text', gx: c.gx, gy: c.gy, text: 'Maybe later!', color: '#f5d2c4' });
      } else if (c.phaseTimer <= 0) {
        const preferred = state.stations.find(
          (s) => s.type === 'display_table' && s.display?.slots.some((cup) => cup.teaId === c.desiredTeaId),
        );
        const fallback = state.stations.find((s) => s.type === 'display_table' && (s.display?.slots.length ?? 0) > 0);
        const table = preferred ?? fallback;
        if (table) {
          c.reservedStationId = table.id;
          c.targetGx = table.gx;
          c.targetGy = Math.min(GRID_H - 1, table.gy + 0.9);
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
        c.reservedStationId = null;
        c.phase = 'leaving';
        c.targetGx = DOOR_GRID_X;
        c.targetGy = DOOR_GRID_Y;
      } else if (d <= 0.25 && c.reservedStationId) {
        const table = state.stations.find((s) => s.id === c.reservedStationId && s.display);
        if (table && table.display && table.display.slots.length > 0) {
          const wantIdx = table.display.slots.findIndex((cup) => cup.teaId === c.desiredTeaId);
          const [cup] = table.display.slots.splice(wantIdx >= 0 ? wantIdx : 0, 1);
          payAndStartEffect(state, c, cup, 1.0, bus);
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
        leftPos.push({ gx: c.gx, gy: c.gy });
        c.phase = 'leaving';
        c.targetGx = DOOR_GRID_X;
        c.targetGy = DOOR_GRID_Y;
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
