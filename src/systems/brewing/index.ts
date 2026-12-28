import {
  MIX_GAME_ENABLED,
  MIX_GOOD_HALF_WIDTH,
  MIX_GOOD_MULTIPLIER,
  MIX_NEEDLE_SPEED,
  MIX_PERFECT_HALF_WIDTH,
  MIX_PERFECT_MULTIPLIER,
  SPEEDUP_JADE_COST,
} from '../../contracts/constants';
import type { BrewQuality, TeaId } from '../../contracts/ids';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { nextId } from '../../core/id-gen';
import { getTea } from '../../data/teas';
import { getDisplayMaxQuantity, getDisplayQuantity, getDisplayTeaId } from '../displays';
import { addXp } from '../economy/currency';

export function getTeaMasteryInfo(state: GameState, teaId: TeaId): {
  brewCount: number;
  level: number;
  sellMultiplier: number;
  bonusQuantity: number;
  nextRequiredBrews: number | null;
} {
  const tea = getTea(teaId);
  const brewCount = state.teaMastery[teaId] ?? 0;
  let level = 0;
  let sellMultiplier = 1;
  let bonusQuantity = 0;
  let nextRequiredBrews: number | null = null;
  const tiers = [...(tea.mastery ?? [])].sort((a, b) => a.level - b.level);
  for (const tier of tiers) {
    if (brewCount >= tier.requiredBrews) {
      level = tier.level;
      sellMultiplier = tier.sellMultiplier;
      bonusQuantity = tier.bonusQuantity;
    } else if (nextRequiredBrews === null) {
      nextRequiredBrews = tier.requiredBrews;
    }
  }
  return { brewCount, level, sellMultiplier, bonusQuantity, nextRequiredBrews };
}

export function canBrewTea(state: GameState, teaId: TeaId): boolean {
  const tea = getTea(teaId);
  if (state.level < tea.unlockLevel) return false;
  return tea.ingredients.every((req) => (state.herbs[req.id] ?? 0) >= req.amount);
}

export function startBrew(state: GameState, stationId: string, teaId: TeaId, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || st.kettle.teaId !== null) return false;
  if (!canBrewTea(state, teaId)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Need more herbs!', tone: 'warn' });
    return false;
  }
  const tea = getTea(teaId);
  for (const req of tea.ingredients) {
    state.herbs[req.id] -= req.amount;
  }
  st.kettle.teaId = teaId;
  st.kettle.progressSec = 0;
  st.kettle.brewDurationSec = tea.brewSeconds;
  st.kettle.ready = false;
  st.kettle.mixAttempted = false;
  st.kettle.mixQuality = 'normal';
  st.kettle.mixMultiplier = 1;
  st.kettle.mixNeedlePos = 0;
  st.kettle.mixNeedleDir = 1;
  st.kettle.mixSweetCenter = 0.35 + Math.random() * 0.3;
  bus.emit({ type: 'sfx', sfx: 'brewStart' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'steam', color: '#ffffff', count: 8 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function isMixWindowOpen(state: GameState, stationId: string): boolean {
  if (!MIX_GAME_ENABLED) return false;
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  return !!(st && st.kettle && st.kettle.teaId && !st.kettle.ready && !st.kettle.mixAttempted);
}

export function tapMix(state: GameState, stationId: string, bus: EventBus): BrewQuality | null {
  if (!MIX_GAME_ENABLED) return null;
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || st.kettle.ready || st.kettle.mixAttempted) return null;
  const dist = Math.abs(st.kettle.mixNeedlePos - st.kettle.mixSweetCenter);
  st.kettle.mixAttempted = true;
  if (dist <= MIX_PERFECT_HALF_WIDTH) {
    st.kettle.mixQuality = 'perfect';
    st.kettle.mixMultiplier = MIX_PERFECT_MULTIPLIER;
    bus.emit({ type: 'sfx', sfx: 'mixPerfect' });
    bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'PERFECT! +35%', color: '#ffe66b', scale: 1.25 });
    bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: '#ffe66b', count: 14 });
    bus.emit({ type: 'quest_event', goalType: 'perfect_brew', amount: 1 });
  } else if (dist <= MIX_GOOD_HALF_WIDTH) {
    st.kettle.mixQuality = 'good';
    st.kettle.mixMultiplier = MIX_GOOD_MULTIPLIER;
    bus.emit({ type: 'sfx', sfx: 'mixGood' });
    bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'GOOD! +15%', color: '#9cf0b3', scale: 1.1 });
    bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: '#9cf0b3', count: 10 });
  } else {
    st.kettle.mixQuality = 'normal';
    st.kettle.mixMultiplier = 1;
    bus.emit({ type: 'sfx', sfx: 'mixMiss' });
    bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Okay!', color: '#f2e0d0' });
  }
  bus.emit({ type: 'state_changed' });
  return st.kettle.mixQuality;
}

export function collectBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || !st.kettle.ready) return false;
  const tea = getTea(st.kettle.teaId);

  // Increment brew count for mastery and compute current mastery bonuses
  const prevMastery = getTeaMasteryInfo(state, tea.id);
  state.teaMastery[tea.id] = prevMastery.brewCount + 1;
  const mastery = getTeaMasteryInfo(state, tea.id);

  const totalQty = Math.max(1, (tea.brewQuantity ?? 1) + mastery.bonusQuantity);
  const cup = {
    uid: nextId(state, 'cup'),
    teaId: tea.id,
    quality: st.kettle.mixQuality,
    sellMultiplier: st.kettle.mixMultiplier * mastery.sellMultiplier,
    quantity: totalQty,
  };

  // Auto-stock to tables matching this tea first, then empty tables (max qty per table from JSON)
  let remaining = totalQty;
  const candidateTables = [
    ...state.stations.filter((s) => s.type === 'display_table' && s.display && getDisplayTeaId(s) === tea.id),
    ...state.stations.filter((s) => s.type === 'display_table' && s.display && getDisplayTeaId(s) === null),
  ];
  for (const displaySt of candidateTables) {
    if (remaining <= 0 || !displaySt.display) break;
    const spaceLeft = getDisplayMaxQuantity(displaySt) - getDisplayQuantity(displaySt);
    if (spaceLeft <= 0) continue;
    const moveQty = Math.min(remaining, spaceLeft);
    remaining -= moveQty;
    if (displaySt.display.slots.length > 0) {
      displaySt.display.slots[0].quantity = (displaySt.display.slots[0].quantity ?? 1) + moveQty;
      displaySt.display.slots[0].sellMultiplier = Math.max(displaySt.display.slots[0].sellMultiplier, cup.sellMultiplier);
    } else {
      displaySt.display.slots.push({ ...cup, quantity: moveQty });
    }
    bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'burst', gx: displaySt.gx, gy: displaySt.gy, kind: 'sparkle', color: tea.sparkleColor, count: 6 });
    bus.emit({ type: 'float_text', gx: displaySt.gx, gy: displaySt.gy, text: `Displayed ×${moveQty}!`, color: '#fff2cc' });
  }
  if (remaining > 0) {
    const existing = state.teaInventory.find(
      (s) => s.teaId === cup.teaId && s.quality === cup.quality && Math.abs(s.sellMultiplier - cup.sellMultiplier) < 0.001,
    );
    if (existing) {
      existing.quantity = (existing.quantity ?? 1) + remaining;
    } else {
      state.teaInventory.push({ ...cup, quantity: remaining });
    }
  }

  st.kettle.teaId = null;
  st.kettle.progressSec = 0;
  st.kettle.brewDurationSec = 0;
  st.kettle.ready = false;
  st.kettle.mixAttempted = false;
  st.kettle.mixQuality = 'normal';
  st.kettle.mixMultiplier = 1;
  addXp(state, tea.xpReward, bus);
  bus.emit({ type: 'sfx', sfx: 'harvest' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${totalQty} ${tea.name.split(' ')[0]}`, color: tea.sparkleColor });
  if (mastery.level > prevMastery.level) {
    const pct = Math.round((mastery.sellMultiplier - 1) * 100);
    bus.emit({
      type: 'toast',
      text: `${tea.name} Mastery Lv.${mastery.level}! +${mastery.bonusQuantity} qty & +${pct}% sell!`,
      tone: 'level',
    });
    bus.emit({ type: 'sfx', sfx: 'levelUp' });
  }
  bus.emit({ type: 'quest_event', goalType: 'brew', targetId: tea.id, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function speedUpBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || st.kettle.ready) return false;
  if (state.jade < SPEEDUP_JADE_COST) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Need Jade Leaf!', tone: 'warn' });
    return false;
  }
  state.jade -= SPEEDUP_JADE_COST;
  st.kettle.progressSec = st.kettle.brewDurationSec;
  st.kettle.ready = true;
  bus.emit({ type: 'sfx', sfx: 'effect' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function updateBrewing(state: GameState, dtSec: number, bus?: EventBus): number {
  let newlyReady = 0;
  for (const st of state.stations) {
    const k = st.type === 'kettle' ? st.kettle : undefined;
    if (!k || !k.teaId || k.ready) continue;
    k.progressSec = Math.min(k.brewDurationSec, k.progressSec + dtSec);
    k.mixNeedlePos += k.mixNeedleDir * MIX_NEEDLE_SPEED * dtSec;
    if (k.mixNeedlePos >= 1) {
      k.mixNeedlePos = 1;
      k.mixNeedleDir = -1;
    } else if (k.mixNeedlePos <= 0) {
      k.mixNeedlePos = 0;
      k.mixNeedleDir = 1;
    }
    if (k.progressSec >= k.brewDurationSec) {
      k.ready = true;
      newlyReady += 1;
      bus?.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Tea Ready!', color: '#ffe89c' });
      bus?.emit({ type: 'state_changed' });
    }
  }
  return newlyReady;
}
