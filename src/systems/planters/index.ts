import { SPEEDUP_JADE_COST, WATER_SPEED_MULTIPLIER, WATERING_ENABLED } from '../../contracts/constants';
import type { IngredientId } from '../../contracts/ids';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getIngredient } from '../../data/ingredients';
import { addXp, spendCoins } from '../economy/currency';

// Buy 1 unit of an ingredient directly into stock (shop Ingredients tab).
export function buyIngredient(state: GameState, ingredientId: IngredientId, bus: EventBus): boolean {
  const ing = getIngredient(ingredientId);
  if (!ing) return false;
  if (state.level < ing.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${ing.unlockLevel}`, tone: 'warn' });
    return false;
  }
  if (!spendCoins(state, ing.seedCost)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Not enough coins!', tone: 'warn' });
    return false;
  }
  state.herbs[ingredientId] = (state.herbs[ingredientId] ?? 0) + 1;
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought 1× ${ing.name}!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function waterPlanter(state: GameState, stationId: string, bus: EventBus): boolean {
  if (!WATERING_ENABLED) return false;
  const st = state.stations.find((s) => s.id === stationId && s.type === 'planter' && s.planter);
  if (!st || !st.planter || !st.planter.ingredientId || st.planter.ready || st.planter.watered) return false;
  st.planter.watered = true;
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'bubble', color: '#8ad8f5', count: 8 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: '2x Speed!', color: '#78d5f5' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function harvestPlanter(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'planter' && s.planter);
  if (!st || !st.planter || !st.planter.ingredientId || !st.planter.ready) return false;
  const ing = getIngredient(st.planter.ingredientId);
  state.herbs[ing.id] = (state.herbs[ing.id] ?? 0) + ing.harvestYield;
  // Permanent plant: restart growth timer immediately after collection (resources do not stack)
  st.planter.progressSec = 0;
  st.planter.growDurationSec = ing.growSeconds;
  st.planter.watered = false;
  st.planter.ready = false;
  addXp(state, ing.xpReward, bus);
  bus.emit({ type: 'sfx', sfx: 'harvest' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: ing.accentColor, count: 10 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${ing.harvestYield} ${ing.name.split(' ').pop()}`, color: '#c4f7a8' });
  bus.emit({ type: 'quest_event', goalType: 'harvest', targetId: ing.id, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function speedUpPlanter(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'planter' && s.planter);
  if (!st || !st.planter || !st.planter.ingredientId || st.planter.ready) return false;
  if (state.jade < SPEEDUP_JADE_COST) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Need Jade Leaf!', tone: 'warn' });
    return false;
  }
  state.jade -= SPEEDUP_JADE_COST;
  st.planter.progressSec = st.planter.growDurationSec;
  st.planter.ready = true;
  bus.emit({ type: 'sfx', sfx: 'effect' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: '#ffe68a', count: 10 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function updatePlanters(state: GameState, dtSec: number, bus?: EventBus): number {
  let newlyReady = 0;
  for (const st of state.stations) {
    const p = st.type === 'planter' ? st.planter : undefined;
    if (!p || !p.ingredientId || p.ready) continue;
    const rate = WATERING_ENABLED && p.watered ? WATER_SPEED_MULTIPLIER : 1;
    p.progressSec = Math.min(p.growDurationSec, p.progressSec + dtSec * rate);
    if (p.progressSec >= p.growDurationSec) {
      p.ready = true;
      newlyReady += 1;
      bus?.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Ready!', color: '#fff3a1' });
      bus?.emit({ type: 'state_changed' });
    }
  }
  return newlyReady;
}
