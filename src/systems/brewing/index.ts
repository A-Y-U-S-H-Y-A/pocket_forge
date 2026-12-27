import {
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
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getTea } from '../../data/teas';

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
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  return !!(st && st.kettle && st.kettle.teaId && !st.kettle.ready && !st.kettle.mixAttempted);
}

export function tapMix(state: GameState, stationId: string, bus: EventBus): BrewQuality | null {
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
  const cup = {
    uid: nextId(state, 'cup'),
    teaId: tea.id,
    quality: st.kettle.mixQuality,
    sellMultiplier: st.kettle.mixMultiplier,
  };
  state.teaInventory.push(cup);
  // Auto-stock to first display table with an open slot
  let stocked = false;
  for (const displaySt of state.stations) {
    if (
      displaySt.type === 'display_table' &&
      displaySt.display &&
      displaySt.display.slots.length < displaySt.display.maxSlots
    ) {
      state.teaInventory.pop();
      displaySt.display.slots.push(cup);
      stocked = true;
      bus.emit({ type: 'sfx', sfx: 'pop' });
      bus.emit({ type: 'burst', gx: displaySt.gx, gy: displaySt.gy, kind: 'sparkle', color: tea.sparkleColor, count: 6 });
      bus.emit({ type: 'float_text', gx: displaySt.gx, gy: displaySt.gy, text: 'Displayed!', color: '#fff2cc' });
      break;
    }
  }
  st.kettle.teaId = null;
  st.kettle.progressSec = 0;
  st.kettle.brewDurationSec = 0;
  st.kettle.ready = false;
  st.kettle.mixAttempted = false;
  st.kettle.mixQuality = 'normal';
  st.kettle.mixMultiplier = 1;
  grantXp(state, tea.xpReward, bus);
  bus.emit({ type: 'sfx', sfx: 'harvest' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+1 ${tea.name.split(' ')[0]}`, color: tea.sparkleColor });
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
