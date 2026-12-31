import {
  MAX_TRASH_COUNT,
  TRASH_CLEAN_COINS,
  TRASH_CLEAN_XP,
  TRASH_ENABLED,
  TRASH_SPAWN_CHANCE,
} from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { clamp, nextId, pickRandom } from '../../core/id-gen';
import { addXp } from '../economy/currency';

const TRASH_KINDS = ['spill', 'cup', 'crumbs'] as const;

export function maybeSpawnTrash(state: GameState, gx: number, gy: number, nowMs = Date.now()): boolean {
  if (!TRASH_ENABLED) return false;
  if (state.customers.length === 0) return false;
  if (state.trash.length >= MAX_TRASH_COUNT) return false;
  if (Math.random() >= TRASH_SPAWN_CHANCE) return false;
  const tx = clamp(Math.round(gx), 1, state.gridW - 2);
  const ty = clamp(Math.round(gy), 2, state.gridH - 1);
  if (state.trash.some((t) => t.gx === tx && t.gy === ty)) return false;
  state.trash.push({
    id: nextId(state, 'trash'),
    gx: tx,
    gy: ty,
    kind: pickRandom(TRASH_KINDS),
    spawnedAt: nowMs,
  });
  return true;
}

/**
 * Picks a random empty floor tile (not occupied by a station, pet, or existing trash)
 * and spawns trash there only while customers are present in the shop.
 */
export function spawnTrashRandomly(state: GameState, bus: EventBus): boolean {
  if (!TRASH_ENABLED) return false;
  if (state.customers.length === 0) return false;
  if (state.trash.length >= MAX_TRASH_COUNT) return false;
  if (Math.random() >= TRASH_SPAWN_CHANCE) return false;

  // Collect all empty walkable tiles
  const emptyTiles: Array<{ gx: number; gy: number }> = [];
  for (let gy = 2; gy < state.gridH - 1; gy += 1) {
    for (let gx = 1; gx < state.gridW - 1; gx += 1) {
      const occupied = state.stations.some((s) => s.gx === gx && s.gy === gy);
      const hasPet = state.pets.some((p) => Math.round(p.gx) === gx && Math.round(p.gy) === gy);
      const alreadyTrash = state.trash.some((t) => t.gx === gx && t.gy === gy);
      const hasDoober = state.doobers.some((d) => d.gx === gx && d.gy === gy);
      if (!occupied && !hasPet && !alreadyTrash && !hasDoober) {
        emptyTiles.push({ gx, gy });
      }
    }
  }

  if (emptyTiles.length === 0) return false;

  const pos = pickRandom(emptyTiles);
  state.trash.push({
    id: nextId(state, 'trash'),
    gx: pos.gx,
    gy: pos.gy,
    kind: pickRandom(TRASH_KINDS),
    spawnedAt: Date.now(),
  });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function cleanTrash(state: GameState, trashId: string, bus: EventBus): boolean {
  const idx = state.trash.findIndex((t) => t.id === trashId);
  if (idx < 0) return false;
  const [item] = state.trash.splice(idx, 1);
  state.coins += TRASH_CLEAN_COINS;
  addXp(state, TRASH_CLEAN_XP, bus);
  if (state.selected.kind === 'trash' && state.selected.id === trashId) {
    state.selected = { kind: 'none', id: null };
  }
  bus.emit({ type: 'sfx', sfx: 'clean' });
  bus.emit({ type: 'burst', gx: item.gx, gy: item.gy, kind: 'sparkle', color: '#bfe8ff', count: 8 });
  bus.emit({ type: 'float_text', gx: item.gx, gy: item.gy, text: `+${TRASH_CLEAN_COINS}c`, color: '#bfe8ff' });
  bus.emit({ type: 'quest_event', goalType: 'clean', amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}
