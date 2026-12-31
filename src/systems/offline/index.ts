import {
  MAX_OFFLINE_SECONDS,
  MAX_TRASH_COUNT,
  OFFLINE_MAX_PURCHASE_SEC,
  OFFLINE_MIN_PURCHASE_SEC,
  OFFLINE_REP_DECAY_MAX,
  OFFLINE_REP_DECAY_PER_MIN,
  OFFLINE_TRASH_BASE_SEC,
  OFFLINE_TRASH_MULTIPLIER,
  SALE_REP_GAIN,
  SPOIL_DURATION_SEC,
  SPOIL_ENABLED,
  TRASH_ENABLED,
  WATER_SPEED_MULTIPLIER,
  WATERING_ENABLED,
} from '../../contracts/constants';
import type { GameState, OfflineSummary } from '../../contracts/types';
import { clamp, nextId, pickRandom } from '../../core/id-gen';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getTea } from '../../data/teas';
import { recomputeReputation } from '../economy/currency';
import { creditSaleCoins } from '../register';
import { isShopDoorOpen } from '../economy/placement';

const OFFLINE_TRASH_KINDS = ['spill', 'cup', 'crumbs'] as const;

function spawnOfflineTrash(state: GameState, count: number, nowMs: number): number {
  if (!TRASH_ENABLED) return 0;
  const emptyTiles: Array<{ gx: number; gy: number }> = [];
  for (let gy = 2; gy < state.gridH - 1; gy += 1) {
    for (let gx = 1; gx < state.gridW - 1; gx += 1) {
      const occupied = state.stations.some((s) => s.gx === gx && s.gy === gy);
      const hasPet = state.pets.some((p) => Math.round(p.gx) === gx && Math.round(p.gy) === gy);
      const alreadyTrash = state.trash.some((t) => t.gx === gx && t.gy === gy);
      if (!occupied && !hasPet && !alreadyTrash) {
        emptyTiles.push({ gx, gy });
      }
    }
  }
  let spawned = 0;
  for (let i = 0; i < count && emptyTiles.length > 0 && state.trash.length < MAX_TRASH_COUNT; i += 1) {
    const idx = Math.floor(Math.random() * emptyTiles.length);
    const [pos] = emptyTiles.splice(idx, 1);
    state.trash.push({
      id: nextId(state, 'trash'),
      gx: pos.gx,
      gy: pos.gy,
      kind: pickRandom(OFFLINE_TRASH_KINDS),
      spawnedAt: nowMs,
    });
    spawned += 1;
  }
  return spawned;
}

export function applyOfflineProgress(state: GameState, nowMs = Date.now()): OfflineSummary | null {
  const elapsedSec = Math.min(MAX_OFFLINE_SECONDS, Math.max(0, (nowMs - state.lastSavedAt) / 1000));
  state.lastSavedAt = nowMs;
  if (elapsedSec < 20) return null;

  let plantersReady = 0;
  let kettlesReady = 0;
  let kettlesSpoiled = 0;
  let petsReady = 0;
  let cupsSold = 0;
  let coinsEarned = 0;
  let xpEarned = 0;
  let trashSpawned = 0;
  let levelsGained = 0;
  const repBefore = state.reputation;

  // 1. Advance planters & kettles (including unbottled spoil timer)
  for (const st of state.stations) {
    if (st.type === 'planter' && st.planter && st.planter.ingredientId && !st.planter.ready) {
      const rate = WATERING_ENABLED && st.planter.watered ? WATER_SPEED_MULTIPLIER : 1;
      st.planter.progressSec = Math.min(st.planter.growDurationSec, st.planter.progressSec + elapsedSec * rate);
      if (st.planter.progressSec >= st.planter.growDurationSec) {
        st.planter.ready = true;
        plantersReady += 1;
      }
    }
    if (st.type === 'kettle' && st.kettle && st.kettle.teaId) {
      const k = st.kettle;
      if (!k.ready) {
        const timeToFinish = Math.max(0, k.brewDurationSec - k.progressSec);
        k.progressSec = Math.min(k.brewDurationSec, k.progressSec + elapsedSec);
        if (k.progressSec >= k.brewDurationSec) {
          k.ready = true;
          k.spoilProgressSec = 0;
          k.spoilDurationSec = SPOIL_DURATION_SEC;
          k.spoiled = false;
          kettlesReady += 1;
          const leftover = Math.max(0, elapsedSec - timeToFinish);
          if (SPOIL_ENABLED && leftover > 0) {
            const dur = k.spoilDurationSec > 0 ? k.spoilDurationSec : SPOIL_DURATION_SEC;
            k.spoilProgressSec = Math.min(dur, leftover);
            if (k.spoilProgressSec >= dur) {
              k.spoiled = true;
              kettlesSpoiled += 1;
            }
          }
        }
      } else if (SPOIL_ENABLED && !k.spoiled && !k.pendingCup) {
        const dur = k.spoilDurationSec && k.spoilDurationSec > 0 ? k.spoilDurationSec : SPOIL_DURATION_SEC;
        k.spoilDurationSec = dur;
        k.spoilProgressSec = Math.min(dur, (k.spoilProgressSec ?? 0) + elapsedSec);
        if (k.spoilProgressSec >= dur) {
          k.spoiled = true;
          kettlesSpoiled += 1;
        }
      }
    }
  }

  // 2. Advance pet cooldowns
  for (const pet of state.pets) {
    if (pet.petCooldownLeft > 0) {
      pet.petCooldownLeft = Math.max(0, pet.petCooldownLeft - elapsedSec);
      if (pet.petCooldownLeft === 0) petsReady += 1;
    }
  }

  // 3. Simulate offline sales when the door is open (Pocket Potions offlinePurchaseRate)
  const doorOpen = isShopDoorOpen(state);
  if (doorOpen) {
    const repRatio = clamp(state.reputation / 100, 0, 1);
    const secPerSale = clamp(
      OFFLINE_MAX_PURCHASE_SEC - repRatio * (OFFLINE_MAX_PURCHASE_SEC - OFFLINE_MIN_PURCHASE_SEC),
      OFFLINE_MIN_PURCHASE_SEC,
      OFFLINE_MAX_PURCHASE_SEC,
    );
    let salesBudget = Math.floor(elapsedSec / secPerSale);
    const stockedTables = state.stations.filter(
      (s) => s.type === 'display_table' && s.display && s.display.slots.length > 0,
    );
    let tableCursor = 0;
    while (salesBudget > 0 && stockedTables.length > 0) {
      const idx = tableCursor % stockedTables.length;
      const st = stockedTables[idx];
      const slot = st.display?.slots[0];
      if (!slot || (slot.quantity ?? 1) <= 0) {
        if (st.display) st.display.slots = [];
        stockedTables.splice(idx, 1);
        continue;
      }
      const tea = getTea(slot.teaId);
      const payout = Math.round((tea.sellPrice + (slot.bonusCoins ?? 0)) * slot.sellMultiplier);
      // Offline sales accumulate in the register too — tap it on return to bank them.
      creditSaleCoins(state, payout);
      state.xp += tea.xpReward;
      coinsEarned += payout;
      xpEarned += tea.xpReward;
      cupsSold += 1;
      state.reputationDelta = clamp((state.reputationDelta ?? 0) + SALE_REP_GAIN, -30, 25);

      const qty = slot.quantity ?? 1;
      if (qty <= 1) {
        st.display!.slots.shift();
        if (st.display!.slots.length === 0) {
          stockedTables.splice(idx, 1);
          salesBudget -= 1;
          continue;
        }
      } else {
        slot.quantity = qty - 1;
      }
      tableCursor += 1;
      salesBudget -= 1;
    }

    // Apply any level-ups earned from offline sales
    const targetLevel = getLevelForXp(state.xp);
    while (state.level < targetLevel) {
      state.level += 1;
      levelsGained += 1;
      const def = getLevelDef(state.level);
      state.coins += def.rewardCoins;
      state.jade += def.rewardJade;
      coinsEarned += def.rewardCoins;
    }

    // 4. Spawn offline trash at 4x rate (Pocket Potions offlineTrashMultiplier)
    if (elapsedSec >= 60 && state.trash.length < MAX_TRASH_COUNT) {
      const targetSpills = Math.floor((elapsedSec * OFFLINE_TRASH_MULTIPLIER) / OFFLINE_TRASH_BASE_SEC);
      const toSpawn = Math.min(MAX_TRASH_COUNT - state.trash.length, targetSpills);
      if (toSpawn > 0) {
        trashSpawned = spawnOfflineTrash(state, toSpawn, nowMs);
      }
    }
  }

  // 5. Gentle offline reputation decay (Pocket Potions offlineRepDecay: -0.1/min, capped)
  if (elapsedSec >= 60) {
    const decay = Math.min(OFFLINE_REP_DECAY_MAX, Math.floor((elapsedSec / 60) * OFFLINE_REP_DECAY_PER_MIN));
    if (decay > 0) {
      state.reputationDelta = clamp((state.reputationDelta ?? 0) - decay, -30, 25);
    }
  }

  recomputeReputation(state);
  const repChange = state.reputation - repBefore;

  const anythingHappened =
    plantersReady + kettlesReady + kettlesSpoiled + petsReady + cupsSold + trashSpawned + Math.abs(repChange) > 0;
  if (!anythingHappened && elapsedSec < 60) return null;
  return {
    elapsedSec,
    plantersReady,
    kettlesReady,
    kettlesSpoiled,
    petsReady,
    cupsSold,
    coinsEarned,
    xpEarned,
    trashSpawned,
    repChange,
    levelsGained,
  };
}
