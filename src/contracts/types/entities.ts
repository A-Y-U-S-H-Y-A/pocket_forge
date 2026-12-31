import type {
  BrewQuality,
  CustomerPhase,
  CustomerTypeId,
  DecorId,
  EdgeStyleId,
  FloorStyleId,
  IngredientId,
  PetId,
  StationType,
  TeaEffectId,
  TeaId,
  UIModalId,
  WallStyleId,
} from '../ids';
import type { GridPos, OfflineSummary, PendingPlacement, SelectionState } from './common';

export interface TeaCupItem {
  uid: string;
  teaId: TeaId;
  quality: BrewQuality;
  sellMultiplier: number;
  bonusCoins?: number;
  quantity?: number;
}

export interface PlanterData {
  ingredientId: IngredientId | null;
  progressSec: number;
  growDurationSec: number;
  watered: boolean;
  ready: boolean;
}

export interface KettleData {
  teaId: TeaId | null;
  progressSec: number;
  brewDurationSec: number;
  ready: boolean;
  // Unbottled ready brew spoil timer (matches Pocket Potions: 20 min before spoil).
  // Once bottled into teaInventory or placed on a table, tea never spoils.
  spoilProgressSec?: number;
  spoilDurationSec?: number;
  spoiled?: boolean;
  // Brew finished and was counted, but did not fit on any display table yet.
  // Kept for backward compatibility with older saves.
  pendingCup?: TeaCupItem;
  mixAttempted: boolean;
  mixQuality: BrewQuality;
  mixMultiplier: number;
  mixNeedlePos: number;
  mixNeedleDir: 1 | -1;
  mixSweetCenter: number;
}

export interface DisplayData {
  slots: TeaCupItem[];
  maxSlots: number;
}

export interface StationEntity {
  id: string;
  type: StationType;
  gx: number;
  gy: number;
  decorId?: DecorId;
  variant?: string;
  wallSide?: 'left' | 'right';
  wallIndex?: number;
  doorOpen?: boolean;
  planter?: PlanterData;
  kettle?: KettleData;
  display?: DisplayData;
}

export interface CustomerEntity {
  id: string;
  typeId: CustomerTypeId;
  gx: number;
  gy: number;
  targetGx: number;
  targetGy: number;
  // Tile-by-tile route around placed furniture to the target (recomputed when stale).
  path?: GridPos[];
  phase: CustomerPhase;
  desiredTeaId: TeaId | null;
  heldCup: TeaCupItem | null;
  reservedStationId: string | null;
  patienceLeft: number;
  maxPatience: number;
  phaseTimer: number;
  activeEffect: TeaEffectId | null;
  effectTimer: number;
  bobSeed: number;
  facing: 1 | -1;
}

export interface PetEntity {
  id: string;
  petId: PetId;
  gx: number;
  gy: number;
  targetGx: number;
  targetGy: number;
  waitTimer: number;
  petCooldownLeft: number;
  happyTimer: number;
  bobSeed: number;
  facing: 1 | -1;
}

export interface TrashEntity {
  id: string;
  gx: number;
  gy: number;
  kind: 'spill' | 'cup' | 'crumbs';
  spawnedAt: number;
}

export type DooberKind = 'coin' | 'xp' | 'reputation' | 'jade' | 'herb';

/** A tappable surprise bonus (Pocket Potions "doober"). Reward is rolled at spawn. */
export interface DooberEntity {
  id: string;
  gx: number;
  gy: number;
  kind: DooberKind;
  amount: number;
  herbId?: IngredientId;
  spawnedAt: number;
  expiresAt: number;
}

export interface QuestProgressState {
  currentIndex: number;
  progress: number;
  completedAll: boolean;
  stats: {
    planted: number;
    harvested: number;
    brewed: number;
    perfectBrews: number;
    served: number;
    effectsApplied: number;
    cleaned: number;
    petted: number;
    decorBought: number;
    petsBought: number;
  };
}

export interface GameState {
  version: number;
  lastSavedAt: number;
  coins: number;
  jade: number;
  xp: number;
  level: number;
  reputation: number;
  // Dynamic reputation offset earned from sales (+1) and lost from empty-table walkouts (-6).
  reputationDelta?: number;
  // Register collection (Pocket Potions style): sales accumulate here until collected.
  registerPendingCoins?: number;
  registerTierId?: string;
  muted: boolean;
  herbs: Record<IngredientId, number>;
  teaInventory: TeaCupItem[];
  teaMastery: Partial<Record<TeaId, number>>;
  stations: StationEntity[];
  customers: CustomerEntity[];
  pets: PetEntity[];
  trash: TrashEntity[];
  doobers: DooberEntity[];
  quest: QuestProgressState;
  nextCustomerTimer: number;
  nextTrashTimer: number;
  nextDooberTimer: number;
  nextIdCounter: number;
  selected: SelectionState;
  activeModal: UIModalId;
  moveGesture: 'hold' | 'doubleTap';
  decorateMode: boolean;
  pendingPlacement: PendingPlacement | null;
  gridW: number;
  gridH: number;
  offlineSummary: OfflineSummary | null;
  floorTiles: Record<string, FloorStyleId>;
  wallSegments: Record<string, WallStyleId>;
  edgeSegments: Record<string, EdgeStyleId>;
  floorInventory: Record<FloorStyleId, number>;
  wallInventory: Record<WallStyleId, number>;
  edgeInventory: Record<EdgeStyleId, number>;
  // Unplaced shop purchases held in the bag, consumed when placed.
  stationInventory: Record<string, number>;
  decorInventory: Partial<Record<DecorId, number>>;
  plantInventory: Partial<Record<IngredientId, number>>;
  petInventory: Partial<Record<PetId, number>>;
}
