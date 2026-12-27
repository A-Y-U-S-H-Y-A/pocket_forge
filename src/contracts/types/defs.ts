import type {
  CurrencyType,
  CustomerTypeId,
  DecorId,
  IngredientId,
  PetId,
  QuestGoalType,
  TeaEffectId,
  TeaId,
} from '../ids';

export interface IngredientDef {
  id: IngredientId;
  name: string;
  emoji: string;
  growSeconds: number;
  seedCost: number;
  harvestYield: number;
  xpReward: number;
  unlockLevel: number;
  color: string;
  accentColor: string;
  description: string;
}

export interface TeaIngredientReq {
  id: IngredientId;
  amount: number;
}

export interface TeaDef {
  id: TeaId;
  name: string;
  emoji: string;
  ingredients: TeaIngredientReq[];
  brewSeconds: number;
  sellPrice: number;
  xpReward: number;
  unlockLevel: number;
  effectId: TeaEffectId;
  effectLabel: string;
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
  color: string;
  accentColor: string;
  description: string;
}

export interface CustomerTypeDef {
  id: CustomerTypeId;
  name: string;
  minReputation: number;
  walkSpeed: number;
  patienceSec: number;
  tipMultiplier: number;
  favoriteTeas: TeaId[];
  bodyColor: string;
  hairColor: string;
  hatColor: string;
  style: 'fairy' | 'wizard' | 'merchant' | 'elf' | 'nomad' | 'duchess';
}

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
}

export interface LevelDef {
  level: number;
  xpRequired: number;
  rewardCoins: number;
  rewardJade: number;
  unlockSummary: string;
}
