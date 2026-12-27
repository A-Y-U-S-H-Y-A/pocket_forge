import {
  GRID_H,
  GRID_W,
  MAX_TRASH_COUNT,
  TRASH_CLEAN_COINS,
  TRASH_CLEAN_XP,
  TRASH_SPAWN_CHANCE,
} from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { clamp, nextId, pickRandom } from '../../core/id-gen';
import { addXp } from '../economy/currency';

const TRASH_KINDS = ['spill', 'cup', 'crumbs'] as const;

export function maybeSpawnTrash(state: GameState, gx: number, gy: number, nowMs = Date.now()): boolean {
  if (state.trash.length >= MAX_TRASH_COUNT) return false;
  if (Math.random() >= TRASH_SPAWN_CHANCE) return false;
  const tx = clamp(Math.round(gx), 1, GRID_W - 2);
  const ty = clamp(Math.round(gy), 2, GRID_H - 1);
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
