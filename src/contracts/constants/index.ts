import gameConfig from '../../config/game.config.json';

export const SAVE_STORAGE_KEY = gameConfig.save.storageKey;
export const SAVE_SCHEMA_VERSION = gameConfig.save.schemaVersion;
export const AUTO_SAVE_INTERVAL_SEC = gameConfig.save.autoSaveIntervalSec;
export const MAX_OFFLINE_SECONDS = gameConfig.save.maxOfflineSeconds;

// Isometric room grid
export const GRID_W = gameConfig.grid.width;
export const GRID_H = gameConfig.grid.height;
export const TILE_W = gameConfig.grid.tileWidth;
export const TILE_H = gameConfig.grid.tileHeight;
// Outer cut-away shell perpendicular thickness (unscaled px) for walls & floor slab.
export const FLOOR_SLAB_HEIGHT = 12;
export const DOOR_GRID_X = gameConfig.grid.doorX;
export const DOOR_GRID_Y = gameConfig.grid.doorY;

// Limits
export const MAX_CUSTOMERS_BASE = gameConfig.limits.maxCustomersBase;
export const MAX_CUSTOMERS_CAP = gameConfig.limits.maxCustomersCap;
export const MAX_TRASH_COUNT = gameConfig.limits.maxTrashCount;
export const TRASH_PENALTY_THRESHOLD = gameConfig.limits.trashPenaltyThreshold;
export const TRASH_REP_PENALTY_EACH = gameConfig.limits.trashRepPenaltyEach;
export const MAX_LEVEL = gameConfig.limits.maxLevel;
export const MAX_DISPLAY_SLOTS = gameConfig.limits.maxDisplaySlots;
export const MAX_DISPLAY_QUANTITY = gameConfig.limits.maxDisplayQuantity;
export const MIN_CAMERA_ZOOM = gameConfig.limits.minCameraZoom;
export const MAX_CAMERA_ZOOM = gameConfig.limits.maxCameraZoom;

// Starting resources & economy tuning
export const STARTING_COINS = gameConfig.economy.startingCoins;
export const STARTING_JADE = gameConfig.economy.startingJade;
export const WATERING_ENABLED = gameConfig.economy.wateringEnabled;
export const WATER_SPEED_MULTIPLIER = gameConfig.economy.waterSpeedMultiplier;
export const SPEEDUP_JADE_COST = gameConfig.economy.speedupJadeCost;
export const SELL_REFUND_RATIO = gameConfig.economy.sellRefundRatio;

// Brewing timing mini-game (needle moves 0..1..0)
export const MIX_WINDOW_START = gameConfig.mixing.windowStart;
export const MIX_WINDOW_END = gameConfig.mixing.windowEnd;
export const MIX_NEEDLE_SPEED = gameConfig.mixing.needleSpeed;
export const MIX_PERFECT_HALF_WIDTH = gameConfig.mixing.perfectHalfWidth;
export const MIX_GOOD_HALF_WIDTH = gameConfig.mixing.goodHalfWidth;
export const MIX_GOOD_MULTIPLIER = gameConfig.mixing.goodMultiplier;
export const MIX_PERFECT_MULTIPLIER = gameConfig.mixing.perfectMultiplier;

// Customer demand tuning
export const CUSTOMER_DEMANDS_ENABLED = gameConfig.customers.demandsEnabled;
export const MIX_GAME_ENABLED = gameConfig.mixing.enabled;

// Pocket Potions-style brewing flow, spoil timer & table reputation tuning
export const SPOIL_ENABLED = gameConfig.brewing.spoilEnabled;
export const SPOIL_DURATION_SEC = gameConfig.brewing.spoilDurationSec;
export const SPOIL_WARN_SEC = gameConfig.brewing.spoilWarnSec;
export const SPOIL_SAVE_JADE_BASE = gameConfig.brewing.spoilSaveJadeBase;
export const MANUAL_TABLE_PLACEMENT = gameConfig.brewing.manualTablePlacement;
export const EMPTY_TABLE_REP_PENALTY = gameConfig.brewing.emptyTableRepPenalty;
export const SALE_REP_GAIN = gameConfig.brewing.saleRepGain;

// Offline return tuning (matches Pocket Potions Game Balance & Reputation Levels)
export const OFFLINE_TRASH_MULTIPLIER = gameConfig.offline.trashMultiplier;
export const OFFLINE_TRASH_BASE_SEC = gameConfig.offline.trashBaseSec;
export const OFFLINE_REP_DECAY_PER_MIN = gameConfig.offline.repDecayPerMin;
export const OFFLINE_REP_DECAY_MAX = gameConfig.offline.repDecayMax;
export const OFFLINE_MIN_PURCHASE_SEC = gameConfig.offline.minPurchaseSec;
export const OFFLINE_MAX_PURCHASE_SEC = gameConfig.offline.maxPurchaseSec;

// Expansion tuning
export const EXPANSION_BASE_COST_COINS = gameConfig.expansion.baseCostCoins;
export const EXPANSION_BASE_COST_JADE = gameConfig.expansion.baseCostJade;
export const EXPANSION_COST_MULTIPLIER = gameConfig.expansion.costMultiplier;
export const EXPANSION_WIDTH_INCREMENT = gameConfig.expansion.widthIncrement;
export const EXPANSION_HEIGHT_INCREMENT = gameConfig.expansion.heightIncrement;
export const EXPANSION_MAX_WIDTH = gameConfig.expansion.maxWidth;
export const EXPANSION_MAX_HEIGHT = gameConfig.expansion.maxHeight;
export const EXPANSION_UNLOCK_LEVEL = gameConfig.expansion.unlockLevel;

// Economy tuning
export const BASE_REPUTATION = gameConfig.economy.baseReputation;
export const REPUTATION_PER_LEVEL = gameConfig.economy.reputationPerLevel;
export const CUSTOMER_SPAWN_MIN_SEC = gameConfig.economy.customerSpawnMinSec;
export const CUSTOMER_SPAWN_MAX_SEC = gameConfig.economy.customerSpawnMaxSec;
export const TRASH_SPAWN_CHANCE = gameConfig.economy.trashSpawnChance;
export const TRASH_SPAWN_INTERVAL_SEC = gameConfig.economy.trashSpawnIntervalSec;
export const TRASH_CLEAN_COINS = gameConfig.economy.trashCleanCoins;
export const TRASH_CLEAN_XP = gameConfig.economy.trashCleanXp;

// Station purchase prices
export const STATION_PRICES = gameConfig.stationPrices;

// Palette
export const PALETTE = gameConfig.palette;
