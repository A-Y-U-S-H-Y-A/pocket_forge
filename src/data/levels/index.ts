import levelsJson from './levels.json';
import type { LevelDef } from '../../contracts/types';

export const LEVELS: LevelDef[] = levelsJson as LevelDef[];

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
