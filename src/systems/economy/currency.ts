import {
  BASE_REPUTATION,
  REPUTATION_PER_LEVEL,
  STATION_PRICES,
  TRASH_PENALTY_ENABLED,
  TRASH_PENALTY_THRESHOLD,
  TRASH_REP_PENALTY_EACH,
} from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getDecor } from '../../data/decor';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getPet } from '../../data/pets';
import { getStationVariant } from '../../data/stations';
import {
  DEFAULT_EDGE_STYLE,
  DEFAULT_FLOOR_STYLE,
  DEFAULT_WALL_STYLE,
  getEdgeStyle,
  getFloorStyle,
  getWallStyle,
} from '../../data/surfaces';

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
    } else if (st.type === 'kettle' || st.type === 'display_table') {
      rep += getStationVariant(st.type, st.variant).reputationBonus;
    } else if (st.type === 'planter') {
      rep += STATION_PRICES.planter.repBonus;
    }
    // Register: Pocket Potions tiers gate on minimum reputation — they grant none.
  }
  for (const p of state.pets) {
    rep += getPet(p.petId).reputationBonus;
  }
  // Each unique surface style placed anywhere in the room grants its flair bonus once
  const usedFloors = new Set<string>([DEFAULT_FLOOR_STYLE]);
  for (let gy = 0; gy < state.gridH; gy += 1) {
    for (let gx = 0; gx < state.gridW; gx += 1) {
      usedFloors.add(state.floorTiles[`${gx},${gy}`] ?? DEFAULT_FLOOR_STYLE);
    }
  }
  for (const id of usedFloors) rep += getFloorStyle(id as Parameters<typeof getFloorStyle>[0]).reputationBonus;

  const usedWalls = new Set<string>([DEFAULT_WALL_STYLE]);
  for (let i = 0; i < state.gridH; i += 1) usedWalls.add(state.wallSegments[`L:${i}`] ?? DEFAULT_WALL_STYLE);
  for (let i = 0; i < state.gridW; i += 1) usedWalls.add(state.wallSegments[`R:${i}`] ?? DEFAULT_WALL_STYLE);
  for (const id of usedWalls) rep += getWallStyle(id as Parameters<typeof getWallStyle>[0]).reputationBonus;

  const usedEdges = new Set<string>([DEFAULT_EDGE_STYLE]);
  for (let i = 0; i < state.gridW; i += 1) usedEdges.add(state.edgeSegments[`L:${i}`] ?? DEFAULT_EDGE_STYLE);
  for (let i = 0; i < state.gridH; i += 1) usedEdges.add(state.edgeSegments[`R:${i}`] ?? DEFAULT_EDGE_STYLE);
  for (const id of usedEdges) rep += getEdgeStyle(id as Parameters<typeof getEdgeStyle>[0]).reputationBonus;

  rep += state.reputationDelta ?? 0;

  if (TRASH_PENALTY_ENABLED && state.trash.length > TRASH_PENALTY_THRESHOLD) {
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
