import {
  DOOBERS_ENABLED,
  DOOBER_EXPIRE_SEC,
  DOOBER_MAX_ACTIVE,
  DOOBER_SPAWN_CHANCE_ON_LEAVE,
  DOOBER_SPAWN_INTERVAL_SEC,
} from '../../contracts/constants';
import type { DooberEntity, GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { clamp, nextId, pickRandom } from '../../core/id-gen';
import { getDooberTier } from '../../data/doobers';
import { getIngredient, INGREDIENT_LIST } from '../../data/ingredients';
import { addJade, addXp, recomputeReputation } from '../economy/currency';

function rollReward(state: GameState): Omit<DooberEntity, 'id' | 'gx' | 'gy' | 'spawnedAt' | 'expiresAt'> {
  const tier = getDooberTier(state.level);
  const pool = tier.rewards.filter((r) => r.weight > 0);
  const totalWeight = pool.reduce((sum, r) => sum + r.weight, 0);
  let roll = Math.random() * totalWeight;
  let chosen = pool[pool.length - 1];
  for (const reward of pool) {
    roll -= reward.weight;
    if (roll <= 0) {
      chosen = reward;
      break;
    }
  }
  if (chosen.kind === 'herb') {
    const items = chosen.items && chosen.items.length > 0 ? chosen.items : INGREDIENT_LIST.map((i) => i.id);
    const unlocked = items.filter((id) => state.level >= getIngredient(id).unlockLevel);
    const herbId = pickRandom(unlocked.length > 0 ? unlocked : [items[0]]);
    return { kind: 'herb', amount: Math.max(1, Math.round(chosen.amount ?? 1)), herbId };
  }
  const min = Math.max(0, Math.round(chosen.min ?? 1));
  const max = Math.max(min, Math.round(chosen.max ?? min));
  return { kind: chosen.kind, amount: min + Math.floor(Math.random() * (max - min + 1)) };
}

function tileBlocked(state: GameState, gx: number, gy: number): boolean {
  return (
    state.stations.some((s) => s.gx === gx && s.gy === gy) ||
    state.pets.some((p) => Math.round(p.gx) === gx && Math.round(p.gy) === gy) ||
    state.trash.some((t) => t.gx === gx && t.gy === gy) ||
    state.doobers.some((d) => d.gx === gx && d.gy === gy)
  );
}

function spawnAt(state: GameState, gx: number, gy: number): boolean {
  if (!DOOBERS_ENABLED) return false;
  if (state.doobers.length >= DOOBER_MAX_ACTIVE) return false;
  const tx = clamp(Math.round(gx), 1, state.gridW - 2);
  const ty = clamp(Math.round(gy), 2, state.gridH - 1);
  if (tileBlocked(state, tx, ty)) return false;
  const now = Date.now();
  state.doobers.push({
    id: nextId(state, 'doober'),
    gx: tx,
    gy: ty,
    ...rollReward(state),
    spawnedAt: now,
    expiresAt: now + DOOBER_EXPIRE_SEC * 1000,
  });
  return true;
}

/** Chance-based spawn where a customer left (same hook Pocket Potions uses). */
export function maybeSpawnDoober(state: GameState, gx: number, gy: number): boolean {
  if (!DOOBERS_ENABLED) return false;
  if (Math.random() >= DOOBER_SPAWN_CHANCE_ON_LEAVE) return false;
  return spawnAt(state, gx, gy);
}

/** Spawn on a random empty floor tile (timer trigger while customers are in). */
export function spawnDooberRandomly(state: GameState, bus: EventBus): boolean {
  if (!DOOBERS_ENABLED || state.customers.length === 0) return false;
  if (state.doobers.length >= DOOBER_MAX_ACTIVE) return false;
  const emptyTiles: Array<{ gx: number; gy: number }> = [];
  for (let gy = 2; gy < state.gridH - 1; gy += 1) {
    for (let gx = 1; gx < state.gridW - 1; gx += 1) {
      if (!tileBlocked(state, gx, gy)) emptyTiles.push({ gx, gy });
    }
  }
  if (emptyTiles.length === 0) return false;
  const pos = pickRandom(emptyTiles);
  if (!spawnAt(state, pos.gx, pos.gy)) return false;
  bus.emit({ type: 'sfx', sfx: 'doober' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function collectDoober(state: GameState, dooberId: string, bus: EventBus): boolean {
  const idx = state.doobers.findIndex((d) => d.id === dooberId);
  if (idx < 0) return false;
  const [item] = state.doobers.splice(idx, 1);
  let label = '';
  let color = '#ffe66b';
  let burstColor = '#ffd94d';
  switch (item.kind) {
    case 'coin':
      state.coins += item.amount;
      label = `+${item.amount}c`;
      break;
    case 'jade':
      addJade(state, item.amount);
      label = `+${item.amount} Jade`;
      color = '#69f0d2';
      burstColor = '#69f0d2';
      break;
    case 'xp':
      addXp(state, item.amount, bus);
      label = `+${item.amount} XP`;
      color = '#d9b3ff';
      burstColor = '#c9a0ff';
      break;
    case 'reputation':
      state.reputationDelta = clamp((state.reputationDelta ?? 0) + item.amount, -30, 25);
      recomputeReputation(state);
      label = `+${item.amount} Rep`;
      color = '#9cf0b3';
      burstColor = '#9cf0b3';
      break;
    case 'herb': {
      const herbId = item.herbId ?? 'mint';
      state.herbs[herbId] = (state.herbs[herbId] ?? 0) + item.amount;
      const ing = getIngredient(herbId);
      label = `+${item.amount} ${ing.name.split(' ').pop()}`;
      color = ing.accentColor;
      burstColor = ing.accentColor;
      break;
    }
  }
  bus.emit({ type: 'sfx', sfx: 'doober' });
  bus.emit({ type: 'burst', gx: item.gx, gy: item.gy, kind: 'sparkle', color: burstColor, count: 12 });
  bus.emit({ type: 'float_text', gx: item.gx, gy: item.gy, text: label, color, scale: 1.1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

/** Per-tick: expire stale doobers and run the timer spawn (0 interval disables it). */
export function updateDoobers(state: GameState, dtSec: number, bus: EventBus): void {
  if (!DOOBERS_ENABLED) {
    if (state.doobers.length > 0) {
      state.doobers = [];
      bus.emit({ type: 'state_changed' });
    }
    return;
  }
  const now = Date.now();
  const before = state.doobers.length;
  state.doobers = state.doobers.filter((d) => d.expiresAt > now);
  const expired = state.doobers.length < before;
  let spawned = false;
  if (DOOBER_SPAWN_INTERVAL_SEC > 0 && state.customers.length > 0) {
    state.nextDooberTimer += dtSec;
    if (state.nextDooberTimer >= DOOBER_SPAWN_INTERVAL_SEC) {
      state.nextDooberTimer = 0;
      spawned = spawnDooberRandomly(state, bus);
    }
  }
  if ((expired || spawned) && !spawned) bus.emit({ type: 'state_changed' });
}
