export const SAVE_STORAGE_KEY = 'pocket_tea_shop_save_v1';
export const SAVE_SCHEMA_VERSION = 1;
export const AUTO_SAVE_INTERVAL_SEC = 10;
export const MAX_OFFLINE_SECONDS = 12 * 60 * 60; // 12 hours

// Isometric room grid
export const GRID_W = 8;
export const GRID_H = 8;
export const TILE_W = 96;
export const TILE_H = 48;
export const DOOR_GRID_X = 3;
export const DOOR_GRID_Y = 7;

// Limits
export const MAX_CUSTOMERS_BASE = 2;
export const MAX_CUSTOMERS_CAP = 6;
export const MAX_TRASH_COUNT = 8;
export const TRASH_PENALTY_THRESHOLD = 4;
export const TRASH_REP_PENALTY_EACH = 3;
export const MAX_LEVEL = 12;
export const MAX_DISPLAY_SLOTS = 3;
export const MIN_CAMERA_ZOOM = 0.65;
export const MAX_CAMERA_ZOOM = 1.6;

// Starting resources
export const STARTING_COINS = 180;
export const STARTING_JADE = 15;
export const WATER_SPEED_MULTIPLIER = 2.0; // watering doubles growth speed
export const SPEEDUP_JADE_COST = 1;
export const SELL_REFUND_RATIO = 0.5;

// Brewing timing mini-game (needle moves 0..1..0)
export const MIX_WINDOW_START = 0.15;
export const MIX_WINDOW_END = 0.85;
export const MIX_NEEDLE_SPEED = 1.35; // bounces per second
export const MIX_PERFECT_HALF_WIDTH = 0.08;
export const MIX_GOOD_HALF_WIDTH = 0.18;
export const MIX_GOOD_MULTIPLIER = 1.15;
export const MIX_PERFECT_MULTIPLIER = 1.35;

// Economy tuning
export const BASE_REPUTATION = 10;
export const REPUTATION_PER_LEVEL = 5;
export const CUSTOMER_SPAWN_MIN_SEC = 5;
export const CUSTOMER_SPAWN_MAX_SEC = 10;
export const TRASH_SPAWN_CHANCE = 0.28;
export const TRASH_CLEAN_COINS = 4;
export const TRASH_CLEAN_XP = 5;

// Station purchase prices
export const STATION_PRICES = {
  planter: { coins: 75, jade: 0, unlockLevel: 1, repBonus: 2, name: 'Herb Planter' },
  kettle: { coins: 140, jade: 0, unlockLevel: 1, repBonus: 4, name: 'Magic Kettle' },
  display_table: { coins: 110, jade: 0, unlockLevel: 1, repBonus: 3, name: 'Display Table' },
} as const;

// Pastel fairytale cottage palette
export const PALETTE = {
  bgOuter: '#f5e6d3',
  bgOuterBottom: '#e9d3b8',
  wallLeft: '#fdf1e2',
  wallRight: '#f5e4cf',
  wallTrim: '#c7a07e',
  floorLight: '#e6c7a1',
  floorDark: '#dab58a',
  floorEdge: '#b78b62',
  windowSky: '#c7ecff',
  windowSun: '#fff3b8',
  windowFrame: '#a97e5d',
  woodDark: '#6f4b32',
  woodMid: '#9c6e4b',
  woodLight: '#c89a70',
  soil: '#6d4c3d',
  soilWet: '#4e3529',
  terracotta: '#d98a6c',
  terracottaDark: '#b3664b',
  brass: '#e0b454',
  brassDark: '#ad822d',
  cream: '#fffaf3',
  linen: '#f3ebe1',
  matcha: '#6ea873',
  matchaDark: '#4f8054',
  sakura: '#f2a2ba',
  sakuraDark: '#c96884',
  jade: '#44c2a8',
  lavender: '#a993d4',
  honey: '#f0b84d',
  teaWater: '#bfe8df',
  shadow: 'rgba(74, 53, 39, 0.18)',
  highlightGood: 'rgba(110, 168, 115, 0.45)',
  highlightBad: 'rgba(212, 91, 91, 0.45)',
  highlightSelect: 'rgba(240, 184, 77, 0.7)',
} as const;
