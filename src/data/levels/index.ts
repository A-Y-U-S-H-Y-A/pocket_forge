import type { LevelDef } from '../../contracts/types';

export const LEVELS: LevelDef[] = [
  { level: 1, xpRequired: 0, rewardCoins: 0, rewardJade: 0, unlockSummary: 'Mint, Chamomile, Calico Cat' },
  { level: 2, xpRequired: 55, rewardCoins: 60, rewardJade: 2, unlockSummary: 'Hibiscus, Ruby Tea, Wind Chime' },
  { level: 3, xpRequired: 130, rewardCoins: 90, rewardJade: 3, unlockSummary: 'Sakura, Flower Arch, Matcha Shiba' },
  { level: 4, xpRequired: 235, rewardCoins: 130, rewardJade: 4, unlockSummary: 'Matcha, Crystal Lamp, Tea Banner' },
  { level: 5, xpRequired: 375, rewardCoins: 175, rewardJade: 5, unlockSummary: 'Jasmine, Honey Boba, Jade Dragonet' },
  { level: 6, xpRequired: 555, rewardCoins: 220, rewardJade: 6, unlockSummary: 'Ginger, Dragon Chai' },
  { level: 7, xpRequired: 780, rewardCoins: 270, rewardJade: 7, unlockSummary: 'Extra customer capacity' },
  { level: 8, xpRequired: 1060, rewardCoins: 340, rewardJade: 8, unlockSummary: 'Cloud Lotus, Cloud Nine Tea' },
  { level: 9, xpRequired: 1400, rewardCoins: 420, rewardJade: 9, unlockSummary: 'Higher reputation aura' },
  { level: 10, xpRequired: 1820, rewardCoins: 520, rewardJade: 12, unlockSummary: 'Starlight Blend Grandmaster Tea' },
  { level: 11, xpRequired: 2320, rewardCoins: 650, rewardJade: 14, unlockSummary: 'Cottage Master Title' },
  { level: 12, xpRequired: 2900, rewardCoins: 850, rewardJade: 20, unlockSummary: 'Legendary Tea Keeper' },
];

export function getLevelDef(level: number): LevelDef {
  const clamped = Math.max(1, Math.min(LEVELS.length, Math.floor(level)));
  return LEVELS[clamped - 1];
}

export function getLevelForXp(xp: number): number {
  let result = 1;
  for (const def of LEVELS) {
    if (xp >= def.xpRequired) result = def.level;
  }
  return result;
}

export function getXpProgress(xp: number): {
  level: number;
  current: number;
  needed: number;
  ratio: number;
  isMax: boolean;
} {
  const level = getLevelForXp(xp);
  const cur = getLevelDef(level);
  if (level >= LEVELS.length) {
    return { level, current: xp - cur.xpRequired, needed: 1, ratio: 1, isMax: true };
  }
  const next = LEVELS[level];
  const current = Math.max(0, xp - cur.xpRequired);
  const needed = Math.max(1, next.xpRequired - cur.xpRequired);
  return { level, current, needed, ratio: Math.max(0, Math.min(1, current / needed)), isMax: false };
}
