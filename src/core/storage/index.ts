import { SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY } from '../../contracts/constants';
import type { GameState } from '../../contracts/types';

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
    return {
      ...(parsed as GameState),
      selected: { kind: 'none', id: null },
      activeModal: 'none',
      decorateMode: false,
      pendingPlacement: null,
      offlineSummary: null,
      // Inventories added after older saves: default to empty instead of undefined.
      stationInventory: parsed.stationInventory ?? {},
      decorInventory: parsed.decorInventory ?? {},
      plantInventory: parsed.plantInventory ?? {},
      petInventory: parsed.petInventory ?? {},
      reputationDelta: typeof parsed.reputationDelta === 'number' ? parsed.reputationDelta : 0,
      moveGesture: parsed.moveGesture === 'doubleTap' ? 'doubleTap' : 'hold',
    };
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
