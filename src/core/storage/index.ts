import { DOOBERS_ENABLED, SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY } from '../../contracts/constants';
import type { GameState } from '../../contracts/types';
import { ensureRegisterStation } from '../../systems/register';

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
    const state: GameState = {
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
      registerPendingCoins: typeof parsed.registerPendingCoins === 'number' ? parsed.registerPendingCoins : 0,
      registerTierId: typeof parsed.registerTierId === 'string' ? parsed.registerTierId : 'reg_wood',
      moveGesture: parsed.moveGesture === 'doubleTap' ? 'doubleTap' : 'hold',
      // Doobers added after older saves: default empty, drop any that expired while away.
      doobers: DOOBERS_ENABLED
        ? (parsed.doobers ?? []).filter((d) => typeof d.expiresAt === 'number' && d.expiresAt > Date.now())
        : [],
      nextDooberTimer: typeof parsed.nextDooberTimer === 'number' ? parsed.nextDooberTimer : 0,
    };
    ensureRegisterStation(state);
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

/**
 * Remove every localStorage key belonging to THIS build's save namespace
 * (e.g. pocket_tea_shop_save_* here, pocket_custom_save_* in the clone),
 * including older rotated keys. The main game and the clone can share an
 * origin, so never use localStorage.clear() — it would wipe the other
 * game's save (and anything else on the origin) too.
 */
export function clearAllGameLocalData(): void {
  try {
    const namespace = SAVE_STORAGE_KEY.replace(/_v\d+.*$/, '');
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(namespace)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
}
