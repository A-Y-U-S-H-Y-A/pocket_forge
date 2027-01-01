import {
  BREW_TIME_MULTIPLIER,
  BREW_YIELD_MULTIPLIER,
  MANUAL_TABLE_PLACEMENT,
  MIX_GAME_ENABLED,
  MIX_GOOD_HALF_WIDTH,
  MIX_GOOD_MULTIPLIER,
  MIX_NEEDLE_LEVEL_SCALE,
  MIX_NEEDLE_SPEED,
  MIX_PERFECT_HALF_WIDTH,
  MIX_PERFECT_MULTIPLIER,
  MIX_WINDOW_END,
  MIX_WINDOW_START,
  SPEEDUP_COST_RATIO,
  SPEEDUP_JADE_COST,
  SPEEDUP_SCALED_ENABLED,
  SPOIL_DURATION_SEC,
  SPOIL_ENABLED,
  SPOIL_SAVE_JADE_BASE,
} from '../../contracts/constants';
import type { BrewQuality, TeaId } from '../../contracts/ids';
import type { GameState, TeaCupItem } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { nextId } from '../../core/id-gen';
import { getStationVariant } from '../../data/stations';
import { getTea } from '../../data/teas';
import { getDisplayMaxQuantity, getDisplayQuantity, getDisplayTeaId } from '../displays';
import { addXp } from '../economy/currency';

/** Jade cost to finish a brew instantly: flat, or scaled by tea value when speedupScaledEnabled. */
export function getBrewSpeedupCost(teaId: TeaId): number {
  if (!SPEEDUP_SCALED_ENABLED) return SPEEDUP_JADE_COST;
  return Math.max(SPEEDUP_JADE_COST, Math.ceil(getTea(teaId).sellPrice * SPEEDUP_COST_RATIO));
}

export function getSpoilSaveCost(teaId: TeaId): number {
  const lvl = getTea(teaId).unlockLevel;
  return SPOIL_SAVE_JADE_BASE + (lvl >= 9 ? 3 : lvl >= 6 ? 2 : lvl >= 3 ? 1 : 0);
}

/** Effective brew duration for a new brew: teas.json brewSeconds × config brewTimeMultiplier. */
export function getBrewDurationSec(teaId: TeaId): number {
  return Math.max(1, Math.round(getTea(teaId).brewSeconds * BREW_TIME_MULTIPLIER));
}

/** Effective cups from one brew: (brewQuantity + mastery bonus) × kettle yield × config brewYieldMultiplier. */
export function getBrewedQuantity(teaId: TeaId, kettleYieldMult = 1, bonusQuantity = 0): number {
  return Math.max(
    1,
    Math.round(((getTea(teaId).brewQuantity ?? 1) + bonusQuantity) * kettleYieldMult * BREW_YIELD_MULTIPLIER),
  );
}

export function getTeaMasteryInfo(state: GameState, teaId: TeaId): {
  brewCount: number;
  level: number;
  sellMultiplier: number;
  bonusQuantity: number;
  bonusCoins: number;
  nextRequiredBrews: number | null;
} {
  const tea = getTea(teaId);
  const brewCount = state.teaMastery[teaId] ?? 0;
  let level = 0;
  let sellMultiplier = 1;
  let bonusQuantity = 0;
  let bonusCoins = 0;
  let nextRequiredBrews: number | null = null;
  const tiers = [...(tea.mastery ?? [])].sort((a, b) => a.level - b.level);
  for (const tier of tiers) {
    if (brewCount >= tier.requiredBrews) {
      level = tier.level;
      sellMultiplier = tier.sellMultiplier;
      bonusQuantity = tier.bonusQuantity;
      bonusCoins = tier.bonusCoins ?? 0;
    } else if (nextRequiredBrews === null) {
      nextRequiredBrews = tier.requiredBrews;
    }
  }
  return { brewCount, level, sellMultiplier, bonusQuantity, bonusCoins, nextRequiredBrews };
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
  st.kettle.brewDurationSec = getBrewDurationSec(teaId);
  st.kettle.ready = false;
  st.kettle.spoilProgressSec = 0;
  st.kettle.spoilDurationSec = SPOIL_DURATION_SEC;
  st.kettle.spoiled = false;
  st.kettle.mixAttempted = false;
  st.kettle.mixQuality = 'normal';
  st.kettle.mixMultiplier = 1;
  st.kettle.mixNeedlePos = 0;
  st.kettle.mixNeedleDir = 1;
  const sweetLo = Math.min(MIX_WINDOW_START, MIX_WINDOW_END);
  const sweetHi = Math.max(MIX_WINDOW_START, MIX_WINDOW_END);
  st.kettle.mixSweetCenter = sweetLo + Math.random() * (sweetHi - sweetLo);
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
    bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `PERFECT! +${Math.round((MIX_PERFECT_MULTIPLIER - 1) * 100)}%`, color: '#ffe66b', scale: 1.25 });
    bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: '#ffe66b', count: 14 });
    bus.emit({ type: 'quest_event', goalType: 'perfect_brew', amount: 1 });
  } else if (dist <= MIX_GOOD_HALF_WIDTH) {
    st.kettle.mixQuality = 'good';
    st.kettle.mixMultiplier = MIX_GOOD_MULTIPLIER;
    bus.emit({ type: 'sfx', sfx: 'mixGood' });
    bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `GOOD! +${Math.round((MIX_GOOD_MULTIPLIER - 1) * 100)}%`, color: '#9cf0b3', scale: 1.1 });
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

function resetKettle(st: GameState['stations'][number]): void {
  if (!st.kettle) return;
  st.kettle.teaId = null;
  st.kettle.progressSec = 0;
  st.kettle.brewDurationSec = 0;
  st.kettle.ready = false;
  st.kettle.spoilProgressSec = 0;
  st.kettle.spoilDurationSec = 0;
  st.kettle.spoiled = false;
  st.kettle.mixAttempted = false;
  st.kettle.mixQuality = 'normal';
  st.kettle.mixMultiplier = 1;
  st.kettle.pendingCup = undefined;
}

// Place as much of `cup` as fits: tables already holding this tea first, then empty tables.
// Returns the quantity placed (0..cup.quantity).
function placeCupOnTables(state: GameState, cup: TeaCupItem, bus: EventBus): number {
  const tea = getTea(cup.teaId);
  let remaining = cup.quantity ?? 1;
  let placed = 0;
  const candidateTables = [
    ...state.stations.filter((s) => s.type === 'display_table' && s.display && getDisplayTeaId(s) === cup.teaId),
    ...state.stations.filter((s) => s.type === 'display_table' && s.display && getDisplayTeaId(s) === null),
  ];
  for (const displaySt of candidateTables) {
    if (remaining <= 0 || !displaySt.display) break;
    const spaceLeft = getDisplayMaxQuantity(displaySt) - getDisplayQuantity(displaySt);
    if (spaceLeft <= 0) continue;
    const moveQty = Math.min(remaining, spaceLeft);
    remaining -= moveQty;
    placed += moveQty;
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
  return placed;
}

export function collectBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || !st.kettle.ready) return false;
  if (st.kettle.spoiled) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'This brew spoiled! Save or throw it away.', tone: 'warn' });
    return false;
  }
  const tea = getTea(st.kettle.teaId);

  // A pendingCup means this brew was already counted (mastery/XP/quest) on an earlier
  // collect attempt and is still waiting for display space — just retry placing it.
  const alreadyCounted = !!st.kettle.pendingCup;
  let cup: TeaCupItem;
  let totalQty: number;
  if (alreadyCounted) {
    cup = st.kettle.pendingCup!;
    totalQty = cup.quantity ?? 1;
  } else {
    // Increment brew count for mastery and compute current mastery bonuses
    const prevMastery = getTeaMasteryInfo(state, tea.id);
    state.teaMastery[tea.id] = prevMastery.brewCount + 1;
    const mastery = getTeaMasteryInfo(state, tea.id);

    const kettleYieldMult = getStationVariant('kettle', st.variant).yieldMultiplier ?? 1;
    totalQty = getBrewedQuantity(tea.id, kettleYieldMult, mastery.bonusQuantity);
    cup = {
      uid: nextId(state, 'cup'),
      teaId: tea.id,
      quality: st.kettle.mixQuality,
      sellMultiplier: st.kettle.mixMultiplier * mastery.sellMultiplier,
      bonusCoins: mastery.bonusCoins,
      quantity: totalQty,
    };

    addXp(state, tea.xpReward, bus);
    bus.emit({ type: 'quest_event', goalType: 'brew', targetId: tea.id, amount: 1 });
    if (mastery.level > prevMastery.level) {
      const bonuses: string[] = [];
      if (mastery.bonusCoins > 0) bonuses.push(`+${mastery.bonusCoins}c`);
      if (mastery.bonusQuantity > 0) bonuses.push(`+${mastery.bonusQuantity} qty`);
      const pct = Math.round((mastery.sellMultiplier - 1) * 100);
      if (pct > 0) bonuses.push(`+${pct}% sell`);
      const bonusText = bonuses.length > 0 ? ` ${bonuses.join(' & ')}!` : '';
      bus.emit({
        type: 'toast',
        text: `${tea.name} Mastery Lv.${mastery.level}!${bonusText}`,
        tone: 'level',
      });
      bus.emit({ type: 'sfx', sfx: 'levelUp' });
    }
  }

  if (MANUAL_TABLE_PLACEMENT) {
    const hasEmptyTable = state.stations.some(
      (table) => table.type === 'display_table' && table.display && getDisplayQuantity(table) === 0,
    );
    if (hasEmptyTable) {
      st.kettle.pendingCup = cup;
      bus.emit({ type: 'sfx', sfx: 'harvest' });
      bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `Ready to place ×${totalQty}`, color: tea.sparkleColor });
      bus.emit({ type: 'toast', text: `${tea.name} ready — tap an empty table to place it, or tap × to bottle it.`, tone: 'good' });
    } else {
      state.teaInventory.push(cup);
      resetKettle(st);
      bus.emit({ type: 'sfx', sfx: 'harvest' });
      bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `Bottled ×${totalQty}`, color: tea.sparkleColor });
      bus.emit({ type: 'toast', text: `No empty table — ${tea.name} bottled ×${totalQty} and added to Stock.`, tone: 'good' });
    }
    bus.emit({ type: 'state_changed' });
    return true;
  }

  const placed = placeCupOnTables(state, cup, bus);
  const remaining = totalQty - placed;

  if (remaining > 0) {
    // No room on the tables: the kettle stays occupied holding the rest of the brew.
    st.kettle.pendingCup = { ...cup, quantity: remaining };
    st.kettle.ready = true;
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'No empty table!', tone: 'warn' });
    bus.emit({ type: 'state_changed' });
    return placed > 0;
  }

  resetKettle(st);
  bus.emit({ type: 'sfx', sfx: 'harvest' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 12 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `+${totalQty} ${tea.name.split(' ')[0]}`, color: tea.sparkleColor });
  bus.emit({ type: 'state_changed' });
  return true;
}

/** Place a manually collected brew onto one empty table, leaving any remainder pending. */
export function placePendingBrewOnTable(
  state: GameState,
  kettleId: string,
  tableId: string,
  bus: EventBus,
): boolean {
  const kettle = state.stations.find((s) => s.id === kettleId && s.type === 'kettle' && s.kettle);
  const table = state.stations.find((s) => s.id === tableId && s.type === 'display_table' && s.display);
  const cup = kettle?.kettle?.pendingCup;
  if (!kettle?.kettle || !table?.display || !cup || getDisplayQuantity(table) > 0) return false;

  const available = cup.quantity ?? 1;
  const moveQty = Math.min(available, getDisplayMaxQuantity(table));
  table.display.slots.push({ ...cup, quantity: moveQty });
  const remaining = available - moveQty;
  if (remaining > 0) {
    kettle.kettle.pendingCup = { ...cup, quantity: remaining };
    bus.emit({ type: 'toast', text: `${moveQty} placed. Tap another empty table or × to bottle the remaining ${remaining}.`, tone: 'info' });
  } else {
    resetKettle(kettle);
    bus.emit({ type: 'toast', text: `${getTea(cup.teaId).name} placed on the table!`, tone: 'good' });
  }

  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'burst', gx: table.gx, gy: table.gy, kind: 'sparkle', color: getTea(cup.teaId).sparkleColor, count: 6 });
  bus.emit({ type: 'float_text', gx: table.gx, gy: table.gy, text: `Displayed ×${moveQty}!`, color: '#fff2cc' });
  bus.emit({ type: 'state_changed' });
  return true;
}

/** Bottle a pending brew into Stock when the player closes its placement prompt. */
export function bottlePendingBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const kettle = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  const cup = kettle?.kettle?.pendingCup;
  if (!kettle?.kettle || !cup) return false;

  state.teaInventory.push(cup);
  resetKettle(kettle);
  bus.emit({ type: 'sfx', sfx: 'harvest' });
  bus.emit({ type: 'float_text', gx: kettle.gx, gy: kettle.gy, text: `Bottled ×${cup.quantity ?? 1}`, color: getTea(cup.teaId).sparkleColor });
  bus.emit({ type: 'toast', text: `${getTea(cup.teaId).name} bottled and added to Stock.`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

// Auto-place brews waiting in blocked kettles (and any cups stranded in teaInventory from
// older saves) onto tables as soon as space frees up. Called every tick; silent when no room.
export function drainBlockedKettles(state: GameState, bus: EventBus): boolean {
  if (MANUAL_TABLE_PLACEMENT) return false;
  let drained = false;

  for (const st of state.stations) {
    const k = st.type === 'kettle' ? st.kettle : undefined;
    if (!k?.pendingCup) continue;
    const cup = k.pendingCup;
    const placed = placeCupOnTables(state, cup, bus);
    if (placed <= 0) continue;
    drained = true;
    const remaining = (cup.quantity ?? 1) - placed;
    if (remaining > 0) {
      k.pendingCup = { ...cup, quantity: remaining };
    } else {
      const tea = getTea(cup.teaId);
      resetKettle(st);
      bus.emit({ type: 'sfx', sfx: 'harvest' });
      bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: tea.sparkleColor, count: 10 });
      bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `${tea.name.split(' ')[0]} placed on table!`, color: tea.sparkleColor });
    }
  }

  for (let i = state.teaInventory.length - 1; i >= 0; i -= 1) {
    const cup = state.teaInventory[i];
    const qty = cup.quantity ?? 1;
    const placed = placeCupOnTables(state, { ...cup, quantity: qty }, bus);
    if (placed <= 0) continue;
    drained = true;
    if (placed >= qty) {
      state.teaInventory.splice(i, 1);
    } else {
      cup.quantity = qty - placed;
    }
  }

  if (drained) bus.emit({ type: 'state_changed' });
  return drained;
}

export function discardSpoiledBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.spoiled) return false;
  resetKettle(st);
  bus.emit({ type: 'sfx', sfx: 'clean' });
  bus.emit({ type: 'toast', text: 'Discarded spoiled brew.', tone: 'info' });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Discarded', color: '#e2c6b8' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function saveSpoiledBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || !st.kettle.spoiled) return false;
  const cost = getSpoilSaveCost(st.kettle.teaId);
  if (state.jade < cost) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Need Jade Leaf!', tone: 'warn' });
    return false;
  }
  state.jade -= cost;
  st.kettle.spoiled = false;
  st.kettle.spoilProgressSec = 0;
  st.kettle.spoilDurationSec = SPOIL_DURATION_SEC;
  bus.emit({ type: 'sfx', sfx: 'effect' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: '#69f0d2', count: 14 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Saved!', color: '#69f0d2' });
  bus.emit({ type: 'toast', text: 'Brew saved! Bottle it now!', tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function speedUpBrew(state: GameState, stationId: string, bus: EventBus): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'kettle' && s.kettle);
  if (!st || !st.kettle || !st.kettle.teaId || st.kettle.ready) return false;
  const cost = getBrewSpeedupCost(st.kettle.teaId);
  if (state.jade < cost) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Need ${cost} Jade Leaf!`, tone: 'warn' });
    return false;
  }
  state.jade -= cost;
  st.kettle.progressSec = st.kettle.brewDurationSec;
  st.kettle.ready = true;
  st.kettle.spoilProgressSec = 0;
  st.kettle.spoilDurationSec = SPOIL_DURATION_SEC;
  st.kettle.spoiled = false;
  bus.emit({ type: 'sfx', sfx: 'effect' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function updateBrewing(state: GameState, dtSec: number, bus?: EventBus): number {
  let newlyReady = 0;
  for (const st of state.stations) {
    const k = st.type === 'kettle' ? st.kettle : undefined;
    if (!k || !k.teaId) continue;
    if (k.ready) {
      if (SPOIL_ENABLED && !k.spoiled && !k.pendingCup) {
        const dur = k.spoilDurationSec && k.spoilDurationSec > 0 ? k.spoilDurationSec : SPOIL_DURATION_SEC;
        k.spoilDurationSec = dur;
        k.spoilProgressSec = Math.min(dur, (k.spoilProgressSec ?? 0) + dtSec);
        if (k.spoilProgressSec >= dur) {
          k.spoiled = true;
          bus?.emit({ type: 'sfx', sfx: 'error' });
          bus?.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Spoiled!', color: '#d98282' });
          bus?.emit({ type: 'toast', text: 'A brew spoiled! Tap the kettle to save or discard it.', tone: 'warn' });
          bus?.emit({ type: 'state_changed' });
        }
      }
      continue;
    }
    const speed = MIX_NEEDLE_SPEED * (1 + (getTea(k.teaId).unlockLevel - 1) * MIX_NEEDLE_LEVEL_SCALE);
    k.progressSec = Math.min(k.brewDurationSec, k.progressSec + dtSec);
    k.mixNeedlePos += k.mixNeedleDir * speed * dtSec;
    if (k.mixNeedlePos >= 1) {
      k.mixNeedlePos = 1;
      k.mixNeedleDir = -1;
    } else if (k.mixNeedlePos <= 0) {
      k.mixNeedlePos = 0;
      k.mixNeedleDir = 1;
    }
    if (k.progressSec >= k.brewDurationSec) {
      k.ready = true;
      k.spoilProgressSec = 0;
      k.spoilDurationSec = SPOIL_DURATION_SEC;
      k.spoiled = false;
      newlyReady += 1;
      bus?.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Ready! Bottle soon!', color: '#ffe89c' });
      bus?.emit({ type: 'state_changed' });
    }
  }
  return newlyReady;
}
