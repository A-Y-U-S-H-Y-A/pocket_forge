import {
  BASE_REPUTATION,
  REPUTATION_PER_LEVEL,
  STATION_PRICES,
  TRASH_PENALTY_THRESHOLD,
  TRASH_REP_PENALTY_EACH,
} from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getDecor } from '../../data/decor';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getPet } from '../../data/pets';

export function addCoins(state: GameState, amount: number): void {
  state.coins += Math.max(0, Math.round(amount));
}

export function spendCoins(state: GameState, amount: number): boolean {
  if (state.coins < amount) return false;
  state.coins -= amount;
  return true;
}

export function addJade(state: GameState, amount: number): void {
  state.jade += Math.max(0, Math.round(amount));
}

export function spendJade(state: GameState, amount: number): boolean {
  if (state.jade < amount) return false;
  state.jade -= amount;
  return true;
}

export function recomputeReputation(state: GameState): number {
  let rep = BASE_REPUTATION + state.level * REPUTATION_PER_LEVEL;
  for (const st of state.stations) {
    if (st.type === 'decor' && st.decorId) {
      rep += getDecor(st.decorId).reputationBonus;
    } else if (st.type !== 'decor') {
      rep += STATION_PRICES[st.type].repBonus;
    }
  }
  for (const p of state.pets) {
    rep += getPet(p.petId).reputationBonus;
  }
  if (state.trash.length > TRASH_PENALTY_THRESHOLD) {
    rep -= (state.trash.length - TRASH_PENALTY_THRESHOLD) * TRASH_REP_PENALTY_EACH;
  }
  state.reputation = Math.max(1, rep);
  return state.reputation;
}

export function addXp(state: GameState, amount: number, bus: EventBus): void {
  state.xp += Math.max(0, Math.round(amount));
  const targetLevel = getLevelForXp(state.xp);
  while (state.level < targetLevel) {
    state.level += 1;
    const def = getLevelDef(state.level);
    state.coins += def.rewardCoins;
    state.jade += def.rewardJade;
    bus.emit({ type: 'sfx', sfx: 'levelUp' });
    bus.emit({
      type: 'toast',
      text: `Level ${state.level}! +${def.rewardCoins}c +${def.rewardJade} Jade`,
      tone: 'level',
    });
    bus.emit({ type: 'quest_event', goalType: 'reach_level', amount: state.level });
  }
  recomputeReputation(state);
}
