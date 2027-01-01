import type {
  DecorId,
  IngredientId,
  PetId,
  QuestGoalType,
  RoomSurfaceSlot,
  SfxId,
  StationBuyId,
  TeaId,
  UIModalId,
} from '../ids';

export type ParticleKind =
  | 'sparkle'
  | 'steam'
  | 'petal'
  | 'heart'
  | 'coin'
  | 'bubble'
  | 'zzz'
  | 'leaf';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: ParticleKind;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type GameEvent =
  | { type: 'sfx'; sfx: SfxId }
  | { type: 'toast'; text: string; tone?: 'info' | 'good' | 'warn' | 'level' }
  | { type: 'float_text'; gx: number; gy: number; text: string; color: string; scale?: number }
  | { type: 'burst'; gx: number; gy: number; kind: ParticleKind; color: string; count?: number }
  | { type: 'quest_event'; goalType: QuestGoalType; targetId?: string; amount?: number }
  | { type: 'state_changed' };

export type UIAction =
  | { type: 'OPEN_MODAL'; modal: UIModalId }
  | { type: 'CLOSE_MODAL' }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_DECORATE' }
  | { type: 'SET_MOVE_GESTURE'; gesture: 'hold' | 'doubleTap' }
  | { type: 'CANCEL_PLACEMENT' }
  | { type: 'FORCE_SAVE' }
  | { type: 'WATER_PLANTER'; stationId: string }
  | { type: 'HARVEST_PLANTER'; stationId: string }
  | { type: 'SPEEDUP_PLANTER'; stationId: string }
  | { type: 'START_BREW'; stationId: string; teaId: TeaId }
  | { type: 'TAP_MIX'; stationId: string }
  | { type: 'COLLECT_BREW'; stationId: string }
  | { type: 'BOTTLE_PENDING_BREW'; stationId: string }
  | { type: 'DISCARD_SPOILED_BREW'; stationId: string }
  | { type: 'SAVE_SPOILED_BREW'; stationId: string }
  | { type: 'SPEEDUP_BREW'; stationId: string }
  | { type: 'STOCK_DISPLAY'; stationId: string; cupUid?: string }
  | { type: 'COLLECT_REGISTER' }
  | { type: 'UPGRADE_REGISTER' }
  | { type: 'SELECT_TEA'; cupUid: string }
  | { type: 'PET_MASCOT'; petId: string }
  | { type: 'CLEAN_TRASH'; trashId: string }
  | { type: 'BUY_STATION'; stationType: StationBuyId; variant?: string }
  | { type: 'BUY_DECOR'; decorId: DecorId }
  | { type: 'BUY_PLANT'; ingredientId: IngredientId }
  | { type: 'PLACE_STATION'; stationType: StationBuyId; variant?: string }
  | { type: 'PLACE_DECOR'; decorId: DecorId }
  | { type: 'PLACE_PLANT'; ingredientId: IngredientId }
  | { type: 'PLACE_PET'; petId: PetId }
  | { type: 'BUY_INGREDIENT'; ingredientId: IngredientId }
  | { type: 'BUY_PET'; petId: PetId }
  | { type: 'START_MOVE_PET'; petId: string }
  | { type: 'SELL_PET'; petId: string }
  | { type: 'BUY_SURFACE_UNIT'; slot: RoomSurfaceSlot; styleId: string; count: number }
  | { type: 'START_PAINT_SURFACE'; slot: RoomSurfaceSlot; styleId: string }
  | { type: 'START_MOVE_STATION'; stationId: string }
  | { type: 'SELL_STATION'; stationId: string }
  | { type: 'BAG_STATION'; stationId: string }
  | { type: 'BAG_PET'; petId: string }
  | { type: 'TOGGLE_DOOR'; stationId: string }
  | { type: 'EXPAND_GRID' }
  | { type: 'CLAIM_QUEST' }
  | { type: 'SKIP_QUEST' }
  | { type: 'DISMISS_OFFLINE' }
  | { type: 'QUICK_SELECT_ENTITY'; kind: 'planter' | 'kettle' | 'display_table' };
