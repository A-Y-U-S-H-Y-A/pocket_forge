import starterJson from '../../config/starter-state.json';
import {
  BASE_REPUTATION,
  SAVE_SCHEMA_VERSION,
  STARTING_COINS,
  STARTING_JADE,
  GRID_W,
  GRID_H,
} from '../../contracts/constants';
import type { GameState, StationEntity, TeaCupItem } from '../../contracts/types';
import { createEmptySurfaceInventories } from '../../systems/surfaces';

export function createInitialState(nowMs = Date.now()): GameState {
  // Deep clone JSON snapshot so callers never share mutable references
  const starter = JSON.parse(JSON.stringify(starterJson)) as {
    level: number;
    xp: number;
    reputationBonus: number;
    nextCustomerTimer: number;
    nextIdCounter: number;
    herbs: GameState['herbs'];
    teaInventory: TeaCupItem[];
    stations: StationEntity[];
  };

  return {
    version: SAVE_SCHEMA_VERSION,
    lastSavedAt: nowMs,
    coins: STARTING_COINS,
    jade: STARTING_JADE,
    xp: starter.xp,
    level: starter.level,
    reputation: BASE_REPUTATION + starter.reputationBonus,
    reputationDelta: 0,
    registerPendingCoins: 0,
    registerTierId: 'reg_wood',
    muted: false,
    herbs: starter.herbs,
    teaInventory: starter.teaInventory,
    teaMastery: {},
    stations: starter.stations,
    customers: [],
    pets: [],
    trash: [],
    doobers: [],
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
    nextCustomerTimer: starter.nextCustomerTimer,
    nextTrashTimer: 5,
    nextDooberTimer: 0,
    nextIdCounter: starter.nextIdCounter,
    selected: { kind: 'none', id: null },
    activeModal: 'none',
    moveGesture: 'hold',
    decorateMode: false,
    pendingPlacement: null,
    gridW: GRID_W,
    gridH: GRID_H,
    offlineSummary: null,
    floorTiles: {},
    wallSegments: {},
    edgeSegments: {},
    ...createEmptySurfaceInventories(),
    stationInventory: {},
    decorInventory: {},
    plantInventory: {},
    petInventory: {},
  };
}
