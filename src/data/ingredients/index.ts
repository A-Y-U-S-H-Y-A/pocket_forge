import type { IngredientId } from '../../contracts/ids';
import type { IngredientDef } from '../../contracts/types';

export const INGREDIENTS: Record<IngredientId, IngredientDef> = {
  mint: {
    id: 'mint', name: 'Sweet Mint', emoji: '🌿', growSeconds: 12, seedCost: 5,
    harvestYield: 2, xpReward: 5, unlockLevel: 1, color: '#6ec48b', accentColor: '#b6f0c6',
    description: 'Crisp garden mint with sparkling morning dew.',
  },
  chamomile: {
    id: 'chamomile', name: 'Sun Chamomile', emoji: '🌼', growSeconds: 18, seedCost: 8,
    harvestYield: 2, xpReward: 7, unlockLevel: 1, color: '#f4d36a', accentColor: '#fff4b8',
    description: 'Golden daisy petals that soothe sleepy wizards.',
  },
  hibiscus: {
    id: 'hibiscus', name: 'Ruby Hibiscus', emoji: '🌺', growSeconds: 28, seedCost: 14,
    harvestYield: 2, xpReward: 10, unlockLevel: 2, color: '#e35d78', accentColor: '#ffb3c1',
    description: 'Tart crimson blossoms that glow in hot water.',
  },
  sakura: {
    id: 'sakura', name: 'Sakura Petal', emoji: '🌸', growSeconds: 40, seedCost: 20,
    harvestYield: 2, xpReward: 14, unlockLevel: 3, color: '#f5a3be', accentColor: '#ffe1eb',
    description: 'Drifting spring petals from an enchanted tree.',
  },
  matcha: {
    id: 'matcha', name: 'Star Matcha', emoji: '🍵', growSeconds: 55, seedCost: 28,
    harvestYield: 2, xpReward: 18, unlockLevel: 4, color: '#5aa15c', accentColor: '#c8f09c',
    description: 'Shade-grown emerald leaf dusted with energy.',
  },
  jasmine: {
    id: 'jasmine', name: 'Moon Jasmine', emoji: '🌙', growSeconds: 70, seedCost: 36,
    harvestYield: 2, xpReward: 22, unlockLevel: 5, color: '#e8e3f7', accentColor: '#b8a4e8',
    description: 'Night-blooming buds fragrant under starlight.',
  },
  ginger: {
    id: 'ginger', name: 'Dragon Ginger', emoji: '🔥', growSeconds: 90, seedCost: 46,
    harvestYield: 2, xpReward: 28, unlockLevel: 6, color: '#e07f47', accentColor: '#ffd185',
    description: 'Warm ember root that makes kettles whistle.',
  },
  lotus: {
    id: 'lotus', name: 'Cloud Lotus', emoji: '🪷', growSeconds: 120, seedCost: 60,
    harvestYield: 2, xpReward: 36, unlockLevel: 8, color: '#8ec8f2', accentColor: '#e3f5ff',
    description: 'Rare sky-floating bloom harvested at dawn.',
  },
};

export const INGREDIENT_LIST: IngredientDef[] = [
  INGREDIENTS.mint,
  INGREDIENTS.chamomile,
  INGREDIENTS.hibiscus,
  INGREDIENTS.sakura,
  INGREDIENTS.matcha,
  INGREDIENTS.jasmine,
  INGREDIENTS.ginger,
  INGREDIENTS.lotus,
];

export function getIngredient(id: IngredientId): IngredientDef {
  return INGREDIENTS[id];
}
