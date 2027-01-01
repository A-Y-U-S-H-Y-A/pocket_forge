import type {
  CurrencyType,
  CustomerTypeId,
  DecorId,
  EdgeStyleId,
  FloorStyleId,
  IngredientId,
  PetId,
  QuestGoalType,
  RoomSurfaceSlot,
  TeaEffectId,
  TeaId,
  WallStyleId,
} from '../ids';

export interface IngredientDef {
  id: IngredientId;
  name: string;
  /** Pocket Potions harvestable name; absent when the ingredient has no source plant. */
  plantName?: string;
  emoji: string;
  growSeconds: number;
  seedCost: number;
  plantCost: number;
  harvestYield: number;
  xpReward: number;
  unlockLevel: number;
  textureUrl?: string;
  /** Optional flipbook animation for the planted herb (idle = growing, happy = ripe). */
  animation?: ItemAnimationDef;
  /** Optional growing-stage (bud) texture; planter uses it until ripe, then textureUrl (fruit). */
  textureUrlGrowing?: string;
  /** Optional small ingredient icon for shop stock cards; falls back to textureUrl, then procedural icon. */
  iconUrl?: string;
  color: string;
  accentColor: string;
  description: string;
}

export interface TeaIngredientReq {
  id: IngredientId;
  amount: number;
}

export interface TeaMasteryTier {
  level: number;
  requiredBrews: number;
  sellMultiplier: number;
  bonusQuantity: number;
  bonusCoins?: number;
}

export interface TeaDef {
  id: TeaId;
  name: string;
  emoji: string;
  ingredients: TeaIngredientReq[];
  brewSeconds: number;
  brewQuantity: number;
  mastery: TeaMasteryTier[];
  sellPrice: number;
  xpReward: number;
  unlockLevel: number;
  effectId: TeaEffectId;
  effectLabel: string;
  textureUrl?: string;
  /** Optional flipbook animation for bottled tea on display tables (happy = perfect quality). */
  animation?: ItemAnimationDef;
  /** Optional stock-stage textures: half = 34-50% of brewed quantity remaining, low = under 34%. Full stock uses textureUrl. */
  textureUrlHalf?: string;
  textureUrlLow?: string;
  /** When true, spellbook cards show the textureUrl picture instead of the procedural cup icon. */
  useTextureArt?: boolean;
  color: string;
  sparkleColor: string;
  description: string;
}

export interface DecorDef {
  id: DecorId;
  name: string;
  emoji: string;
  cost: number;
  currency: CurrencyType;
  reputationBonus: number;
  unlockLevel: number;
  walkable: boolean;
  mount?: 'floor' | 'wall';
  isDoor?: boolean;
  textureUrl?: string;
  textureUrlOpen?: string;
  /** Optional flipbook animation played instead of the static texture. */
  animation?: ItemAnimationDef;
  lightEffect?: 'sunbeam' | 'stained' | 'glow';
  color: string;
  accentColor: string;
  description: string;
}

export interface PetDef {
  id: PetId;
  name: string;
  emoji: string;
  cost: number;
  currency: CurrencyType;
  reputationBonus: number;
  unlockLevel: number;
  petCooldownSec: number;
  coinDrop: number;
  jadeDrop: number;
  xpDrop: number;
  textureUrl?: string;
  storeTextureUrl?: string;
  animation?: PetAnimationDef;
  color: string;
  accentColor: string;
  description: string;
}

/** One flipbook loop: image frames shown in order at frameDurationSec each. */
export interface ItemAnimationClipDef {
  frames: string[];
  frameDurationSec: number;
  durationSec?: number;
}

/**
 * Flipbook animation shared by every item kind (pets, stations, decor,
 * ingredients, teas, customers): named clips, an always-on idle loop, and an
 * optional happy/excited loop. Any def may carry one; items without it render
 * their static texture exactly as before.
 */
export interface ItemAnimationDef {
  clips: Record<string, ItemAnimationClipDef>;
  idleClip: string;
  happyClip?: string;
}

export type PetAnimationClipDef = ItemAnimationClipDef;
export type PetAnimationDef = ItemAnimationDef;

export interface CustomerTypeDef {
  id: CustomerTypeId;
  name: string;
  minReputation: number;
  walkSpeed: number;
  patienceSec: number;
  tipMultiplier: number;
  favoriteTeas: TeaId[];
  textureUrl?: string;
  /** Optional flipbook animation (idle = waiting/browsing, happy = tea effect). */
  animation?: ItemAnimationDef;
  bodyColor: string;
  hairColor: string;
  hatColor: string;
  style: 'fairy' | 'wizard' | 'merchant' | 'elf' | 'nomad' | 'duchess';
}

export interface StationVariantDef {
  id: string;
  stationType: 'kettle' | 'display_table';
  name: string;
  cost: number;
  currency: CurrencyType;
  reputationBonus: number;
  // Kettle upgrade yield multiplier (matches Pocket Potions Cauldrons effectRate).
  yieldMultiplier?: number;
  unlockLevel: number;
  textureUrl: string;
  /** Optional flipbook animation played instead of the static texture (happy = brewing/stocked). */
  animation?: ItemAnimationDef;
  description: string;
}

export type QuestFeatureFlag = 'mixing' | 'watering' | 'customerDemands' | 'trash';

export interface QuestDef {
  id: string;
  title: string;
  dialogue: string;
  goalType: QuestGoalType;
  targetId?: string;
  required: number;
  rewardCoins: number;
  rewardJade: number;
  rewardXp: number;
  requiresFeature?: QuestFeatureFlag;
}

export interface LevelDef {
  level: number;
  xpRequired: number;
  rewardCoins: number;
  rewardJade: number;
  unlockSummary: string;
}

export interface FloorStyleDef {
  id: FloorStyleId;
  slot: 'floor';
  name: string;
  cost: number;
  currency: CurrencyType;
  unlockLevel: number;
  reputationBonus: number;
  description: string;
  fallbackLight: string;
  fallbackDark: string;
  textures: {
    tileA: string;
    tileB: string;
  };
}

export interface WallStyleDef {
  id: WallStyleId;
  slot: 'wall';
  name: string;
  cost: number;
  currency: CurrencyType;
  unlockLevel: number;
  reputationBonus: number;
  description: string;
  fallbackLeft: string;
  fallbackRight: string;
  wainscotLeft: string;
  wainscotRight: string;
  railColor: string;
  beamColor: string;
  textures: {
    wallpaper: string;
    wainscot: string;
  };
}

export interface EdgeStyleDef {
  id: EdgeStyleId;
  slot: 'edge';
  name: string;
  cost: number;
  currency: CurrencyType;
  unlockLevel: number;
  reputationBonus: number;
  description: string;
  fallbackLeft: string;
  fallbackRight: string;
  strokeColor: string;
  textures: {
    trim: string;
  };
}

export type DooberRewardKind = 'coin' | 'xp' | 'reputation' | 'jade' | 'herb';

export interface DooberRewardDef {
  kind: DooberRewardKind;
  weight: number;
  /** Random amount range for coin/xp/reputation/jade (rolled at spawn). */
  min?: number;
  max?: number;
  /** Fixed amount for herb rewards. */
  amount?: number;
  /** Herb pool for herb rewards (filtered to the player's unlock level). */
  items?: IngredientId[];
}

export interface DooberTierDef {
  id: string;
  name: string;
  minLevel: number;
  maxLevel: number;
  rewards: DooberRewardDef[];
}

export type SurfaceStyleDef = FloorStyleDef | WallStyleDef | EdgeStyleDef;
export type SurfaceSlotMap = Record<RoomSurfaceSlot, SurfaceStyleDef[]>;
