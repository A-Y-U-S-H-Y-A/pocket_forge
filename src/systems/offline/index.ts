import { MAX_OFFLINE_SECONDS, WATER_SPEED_MULTIPLIER, WATERING_ENABLED } from '../../contracts/constants';
import type { GameState, OfflineSummary } from '../../contracts/types';

export function applyOfflineProgress(state: GameState, nowMs = Date.now()): OfflineSummary | null {
  const elapsedSec = Math.min(MAX_OFFLINE_SECONDS, Math.max(0, (nowMs - state.lastSavedAt) / 1000));
  state.lastSavedAt = nowMs;
  if (elapsedSec < 20) return null;

  let plantersReady = 0;
  let kettlesReady = 0;
  let petsReady = 0;

  for (const st of state.stations) {
    if (st.type === 'planter' && st.planter && st.planter.ingredientId && !st.planter.ready) {
      const rate = WATERING_ENABLED && st.planter.watered ? WATER_SPEED_MULTIPLIER : 1;
      st.planter.progressSec = Math.min(st.planter.growDurationSec, st.planter.progressSec + elapsedSec * rate);
      if (st.planter.progressSec >= st.planter.growDurationSec) {
        st.planter.ready = true;
        plantersReady += 1;
      }
    }
    if (st.type === 'kettle' && st.kettle && st.kettle.teaId && !st.kettle.ready) {
      st.kettle.progressSec = Math.min(st.kettle.brewDurationSec, st.kettle.progressSec + elapsedSec);
      if (st.kettle.progressSec >= st.kettle.brewDurationSec) {
        st.kettle.ready = true;
        kettlesReady += 1;
      }
    }
  }
  for (const pet of state.pets) {
    if (pet.petCooldownLeft > 0) {
      pet.petCooldownLeft = Math.max(0, pet.petCooldownLeft - elapsedSec);
      if (pet.petCooldownLeft === 0) petsReady += 1;
    }
  }

  if (plantersReady + kettlesReady + petsReady === 0 && elapsedSec < 60) return null;
  return { elapsedSec, plantersReady, kettlesReady, petsReady };
}
