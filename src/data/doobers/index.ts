import doobersJson from './doobers.json';
import type { DooberTierDef } from '../../contracts/types';

export const DOOBER_TIERS: DooberTierDef[] = doobersJson as DooberTierDef[];

export function getDooberTier(level: number): DooberTierDef {
  const tier = DOOBER_TIERS.find((t) => level >= t.minLevel && level <= t.maxLevel);
  if (tier) return tier;
  // Above the top tier's range (or below the first), clamp to the nearest tier.
  return level < DOOBER_TIERS[0].minLevel ? DOOBER_TIERS[0] : DOOBER_TIERS[DOOBER_TIERS.length - 1];
}
