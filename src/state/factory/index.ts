import {
  BASE_REPUTATION,
  MAX_DISPLAY_SLOTS,
  SAVE_SCHEMA_VERSION,
  STARTING_COINS,
  STARTING_JADE,
} from '../../contracts/constants';
import type { GameState } from '../../contracts/types';

export function createInitialState(nowMs = Date.now()): GameState {
  return {
    version: SAVE_SCHEMA_VERSION,
    lastSavedAt: nowMs,
    coins: STARTING_COINS,
    jade: STARTING_JADE,
    xp: 0,
    level: 1,
    reputation: BASE_REPUTATION + 47,
    muted: false,
    herbs: {
      mint: 3,
      chamomile: 2,
      hibiscus: 0,
      sakura: 0,
      matcha: 0,
      jasmine: 0,
      ginger: 0,
      lotus: 0,
    },
    teaInventory: [
      { uid: 'cup_1', teaId: 'cozy_mint', quality: 'normal', sellMultiplier: 1 },
    ],
    stations: [
      {
        id: 'st_planter_1', type: 'planter', gx: 1, gy: 1,
        planter: { ingredientId: 'mint', progressSec: 12, growDurationSec: 12, watered: true, ready: true },
      },
      {
        id: 'st_planter_2', type: 'planter', gx: 2, gy: 1,
        planter: { ingredientId: null, progressSec: 0, growDurationSec: 0, watered: false, ready: false },
      },
      {
        id: 'st_planter_3', type: 'planter', gx: 1, gy: 2,
        planter: { ingredientId: 'chamomile', progressSec: 9, growDurationSec: 18, watered: false, ready: false },
      },
      {
        id: 'st_kettle_1', type: 'kettle', gx: 4, gy: 1,
        kettle: {
          teaId: null, progressSec: 0, brewDurationSec: 0, ready: false,
          mixAttempted: false, mixQuality: 'normal', mixMultiplier: 1,
          mixNeedlePos: 0, mixNeedleDir: 1, mixSweetCenter: 0.5,
        },
      },
      {
        id: 'st_kettle_2', type: 'kettle', gx: 5, gy: 1,
        kettle: {
          teaId: null, progressSec: 0, brewDurationSec: 0, ready: false,
          mixAttempted: false, mixQuality: 'normal', mixMultiplier: 1,
          mixNeedlePos: 0, mixNeedleDir: 1, mixSweetCenter: 0.5,
        },
      },
      {
        id: 'st_table_1', type: 'display_table', gx: 3, gy: 4,
        display: {
          maxSlots: MAX_DISPLAY_SLOTS,
          slots: [{ uid: 'cup_2', teaId: 'cozy_mint', quality: 'normal', sellMultiplier: 1 }],
        },
      },
      {
        id: 'st_table_2', type: 'display_table', gx: 5, gy: 4,
        display: { maxSlots: MAX_DISPLAY_SLOTS, slots: [] },
      },
      { id: 'st_decor_1', type: 'decor', gx: 3, gy: 2, decorId: 'pastel_rug' },
      { id: 'st_decor_2', type: 'decor', gx: 0, gy: 0, decorId: 'paper_lantern' },
      { id: 'st_decor_3', type: 'decor', gx: 7, gy: 0, decorId: 'flower_arch' },
    ],
    customers: [],
    pets: [],
    trash: [],
    quest: {
      currentIndex: 0,
      progress: 0,
      completedAll: false,
      stats: {
        planted: 0, harvested: 0, brewed: 0, perfectBrews: 0,
        served: 0, effectsApplied: 0, cleaned: 0, petted: 0,
        decorBought: 0, petsBought: 0,
      },
    },
    nextCustomerTimer: 2.5,
    nextIdCounter: 100,
    selected: { kind: 'none', id: null },
    activeModal: 'none',
    decorateMode: false,
    pendingPlacement: null,
    offlineSummary: null,
  };
}
