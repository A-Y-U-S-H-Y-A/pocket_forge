import { SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY, GRID_W, GRID_H } from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import { ensureShopDoor } from '../../systems/economy/placement';
import { createEmptySurfaceInventories } from '../../systems/surfaces';

export function saveGameState(state: GameState, nowMs = Date.now()): boolean {
  try {
    const payload: GameState = {
      ...state,
      version: SAVE_SCHEMA_VERSION,
      lastSavedAt: nowMs,
      selected: { kind: 'none', id: null },
      activeModal: 'none',
      decorateMode: false,
      pendingPlacement: null,
      offlineSummary: null,
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    state.lastSavedAt = nowMs;
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== SAVE_SCHEMA_VERSION) return null;
    if (typeof parsed.coins !== 'number' || !Array.isArray(parsed.stations)) return null;
    const loaded = parsed as GameState;
    const emptyInv = createEmptySurfaceInventories();
    const state: GameState = {
      ...loaded,
      floorTiles: loaded.floorTiles && typeof loaded.floorTiles === 'object' ? loaded.floorTiles : {},
      teaMastery: loaded.teaMastery && typeof loaded.teaMastery === 'object' ? loaded.teaMastery : {},
      wallSegments: loaded.wallSegments && typeof loaded.wallSegments === 'object' ? loaded.wallSegments : {},
      edgeSegments: loaded.edgeSegments && typeof loaded.edgeSegments === 'object' ? loaded.edgeSegments : {},
      gridW: typeof loaded.gridW === 'number' ? loaded.gridW : GRID_W,
      gridH: typeof loaded.gridH === 'number' ? loaded.gridH : GRID_H,
      nextTrashTimer: typeof loaded.nextTrashTimer === 'number' ? loaded.nextTrashTimer : 5,
      floorInventory: { ...emptyInv.floorInventory, ...(loaded.floorInventory ?? {}) },
      wallInventory: { ...emptyInv.wallInventory, ...(loaded.wallInventory ?? {}) },
      edgeInventory: { ...emptyInv.edgeInventory, ...(loaded.edgeInventory ?? {}) },
      selected: { kind: 'none', id: null },
      activeModal: 'none',
      decorateMode: false,
      pendingPlacement: null,
      offlineSummary: null,
    };
    ensureShopDoor(state);
    return state;
  } catch {
    return null;
  }
}

export function clearGameSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
