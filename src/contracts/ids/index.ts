export const INGREDIENT_IDS = [
  'mint',
  'chamomile',
  'hibiscus',
  'sakura',
  'matcha',
  'jasmine',
  'ginger',
  'lotus',
] as const;
export type IngredientId = (typeof INGREDIENT_IDS)[number];

export const TEA_IDS = [
  'cozy_mint',
  'sleepy_chamomile',
  'ruby_hibiscus',
  'sakura_bloom',
  'sparkle_matcha',
  'moon_jasmine',
  'dragon_chai',
  'cloud_nine',
  'honey_boba',
  'starlight_blend',
] as const;
export type TeaId = (typeof TEA_IDS)[number];

export const DECOR_IDS = [
  'pastel_rug',
  'paper_lantern',
  'tea_bookshelf',
  'herb_barrel',
  'flower_arch',
  'velvet_cushion',
  'wind_chime',
  'crystal_lamp',
  'mini_bonsai',
  'tea_banner',
  'arched_window',
  'menu_board',
  'apothecary_shelf',
  'stained_window',
  'botanical_frame',
  'wall_clock',
  'hanging_plants',
  'tea_tapestry',
  'copper_pot_rack',
  'lantern_sconce',
  'cottage_door',
  'fairy_door',
  'jade_rug',
  'rose_lantern',
  'cherry_bonsai',
  'emerald_cushion',
  'moon_lamp',
] as const;
export type DecorId = (typeof DECOR_IDS)[number];

export const PET_IDS = [
  'teacup_calico',
  'matcha_shiba',
  'steam_sprite',
  'jade_dragonet',
  'sakura_calico',
  'honey_shiba',
  'blackstallion',
  'dragon',
  'eagle',
  'icedragon',
  'lion',
  'owl',
  'phoenix',
  'pony',
  'redbobcat',
  'shadowcat',
  'snowleopard',
  'spider',
  'turkey',
  'unicorn',
  'wolf',
  'pet_pony',
  'pet_blackstallion',
  'pet_unicorn',
  'pet_redbobcat',
  'pet_snowleopard',
  'pet_shadowcat',
  'pet_lion',
  'pet_owl',
  'pet_eagle',
  'pet_pheonix',
  'pet_dragon',
  'pet_icedragon',
  'pet_turkey',
  'pet_wolf',
  'pet_spider',
] as const;
export type PetId = (typeof PET_IDS)[number];

export const CUSTOMER_TYPE_IDS = [
  'village_fairy',
  'sleepy_wizard',
  'tea_merchant',
  'forest_elf',
  'cloud_nomad',
  'royal_duchess',
  'star_witch',
  'tea_bard',
] as const;
export type CustomerTypeId = (typeof CUSTOMER_TYPE_IDS)[number];

export const TEA_EFFECT_IDS = [
  'sparkle',
  'sleepy_zzz',
  'rose_glow',
  'sakura_petals',
  'dash_fast',
  'moon_halo',
  'dragon_steam',
  'levitate',
  'boba_bubble',
  'rainbow_aura',
] as const;
export type TeaEffectId = (typeof TEA_EFFECT_IDS)[number];

export type StationType = 'planter' | 'kettle' | 'display_table' | 'register' | 'decor';
export type CurrencyType = 'coins' | 'jade';
export type BrewQuality = 'normal' | 'good' | 'perfect';

export type CustomerPhase =
  | 'entering'
  | 'browsing'
  | 'waiting_order'
  | 'drinking'
  | 'effect'
  | 'leaving';

export type QuestGoalType =
  | 'plant'
  | 'harvest'
  | 'brew'
  | 'perfect_brew'
  | 'serve'
  | 'apply_effect'
  | 'clean'
  | 'pet'
  | 'buy_decor'
  | 'buy_pet'
  | 'reach_level';

export type SfxId =
  | 'pop'
  | 'coin'
  | 'register'
  | 'doober'
  | 'plant'
  | 'harvest'
  | 'brewStart'
  | 'mixGood'
  | 'mixPerfect'
  | 'mixMiss'
  | 'serve'
  | 'effect'
  | 'levelUp'
  | 'clean'
  | 'pet'
  | 'buy'
  | 'error'
  | 'questDone';

export type UIModalId =
  | 'none'
  | 'brew_picker'
  | 'shop'
  | 'quests'
  | 'inventory'
  | 'settings'
  | 'offline';

export type ShopItemKind = 'station' | 'decor' | 'pet' | 'surface';
export type StationBuyId = 'planter' | 'kettle' | 'display_table';

export const FLOOR_STYLE_IDS = [
  'honey_oak',
  'sage_check',
  'slate_stone',
  'terracotta_tile',
] as const;
export type FloorStyleId = (typeof FLOOR_STYLE_IDS)[number];

export const WALL_STYLE_IDS = [
  'rose_stripe',
  'sage_floral',
  'cream_plaster',
  'midnight_star',
] as const;
export type WallStyleId = (typeof WALL_STYLE_IDS)[number];

export const EDGE_STYLE_IDS = [
  'mahogany_trim',
  'stone_plinth',
  'pale_oak',
  'jade_inlay',
] as const;
export type EdgeStyleId = (typeof EDGE_STYLE_IDS)[number];

export type RoomSurfaceSlot = 'floor' | 'wall' | 'edge';
