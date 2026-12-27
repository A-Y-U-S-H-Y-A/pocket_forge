import type { TeaId } from '../../contracts/ids';
import type { TeaDef } from '../../contracts/types';

export const TEAS: Record<TeaId, TeaDef> = {
  cozy_mint: {
    id: 'cozy_mint', name: 'Cozy Mint Tea', emoji: '🍵',
    ingredients: [{ id: 'mint', amount: 1 }],
    brewSeconds: 10, sellPrice: 28, xpReward: 10, unlockLevel: 1,
    effectId: 'sparkle', effectLabel: 'Sparkle Glow',
    color: '#8ad9a4', sparkleColor: '#e8fff0',
    description: 'Fresh, breezy, and sparkling with tiny stars.',
  },
  sleepy_chamomile: {
    id: 'sleepy_chamomile', name: 'Sleepy Chamomile', emoji: '🌼',
    ingredients: [{ id: 'chamomile', amount: 1 }],
    brewSeconds: 14, sellPrice: 38, xpReward: 13, unlockLevel: 1,
    effectId: 'sleepy_zzz', effectLabel: 'Sweet Nap Zzz',
    color: '#f6d872', sparkleColor: '#fff8cc',
    description: 'So cozy visitors drift into dreamy Zzz bubbles.',
  },
  ruby_hibiscus: {
    id: 'ruby_hibiscus', name: 'Ruby Hibiscus', emoji: '🌺',
    ingredients: [{ id: 'hibiscus', amount: 1 }, { id: 'mint', amount: 1 }],
    brewSeconds: 20, sellPrice: 56, xpReward: 18, unlockLevel: 2,
    effectId: 'rose_glow', effectLabel: 'Rosy Cheeks',
    color: '#e86480', sparkleColor: '#ffc2d1',
    description: 'Blush-pink berry brew with a warm floral aura.',
  },
  sakura_bloom: {
    id: 'sakura_bloom', name: 'Sakura Bloom', emoji: '🌸',
    ingredients: [{ id: 'sakura', amount: 1 }, { id: 'chamomile', amount: 1 }],
    brewSeconds: 26, sellPrice: 78, xpReward: 24, unlockLevel: 3,
    effectId: 'sakura_petals', effectLabel: 'Petal Swirl',
    color: '#f7a6c2', sparkleColor: '#ffe5ef',
    description: 'Summons a gentle whirlwind of cherry petals.',
  },
  sparkle_matcha: {
    id: 'sparkle_matcha', name: 'Sparkle Matcha', emoji: '⚡',
    ingredients: [{ id: 'matcha', amount: 1 }, { id: 'mint', amount: 1 }],
    brewSeconds: 32, sellPrice: 105, xpReward: 30, unlockLevel: 4,
    effectId: 'dash_fast', effectLabel: 'Zoomy Spark',
    color: '#64b566', sparkleColor: '#d6ff9e',
    description: 'Whisked emerald energy that makes feet zoom!',
  },
  moon_jasmine: {
    id: 'moon_jasmine', name: 'Moon Jasmine', emoji: '🌙',
    ingredients: [{ id: 'jasmine', amount: 1 }, { id: 'chamomile', amount: 1 }],
    brewSeconds: 38, sellPrice: 135, xpReward: 38, unlockLevel: 5,
    effectId: 'moon_halo', effectLabel: 'Moon Halo',
    color: '#c8baf0', sparkleColor: '#f2ecff',
    description: 'Soft silver tea crowned with a crescent halo.',
  },
  dragon_chai: {
    id: 'dragon_chai', name: 'Dragon Chai', emoji: '🐉',
    ingredients: [{ id: 'ginger', amount: 1 }, { id: 'hibiscus', amount: 1 }],
    brewSeconds: 45, sellPrice: 172, xpReward: 46, unlockLevel: 6,
    effectId: 'dragon_steam', effectLabel: 'Puff Steam',
    color: '#e8844c', sparkleColor: '#ffd08c',
    description: 'Spiced kettle brew that puffs tiny dragon steam.',
  },
  cloud_nine: {
    id: 'cloud_nine', name: 'Cloud Nine Tea', emoji: '☁️',
    ingredients: [{ id: 'lotus', amount: 1 }, { id: 'jasmine', amount: 1 }],
    brewSeconds: 55, sellPrice: 225, xpReward: 60, unlockLevel: 8,
    effectId: 'levitate', effectLabel: 'Levitate!',
    color: '#96cef5', sparkleColor: '#eef8ff',
    description: 'Literally lifts happy drinkers off the floorboards.',
  },
  honey_boba: {
    id: 'honey_boba', name: 'Honey Boba Tea', emoji: '🧋',
    ingredients: [{ id: 'matcha', amount: 1 }, { id: 'sakura', amount: 1 }],
    brewSeconds: 40, sellPrice: 150, xpReward: 42, unlockLevel: 5,
    effectId: 'boba_bubble', effectLabel: 'Boba Bubble',
    color: '#d9a473', sparkleColor: '#ffebc2',
    description: 'Chewy pearls that bounce guests in a giant bubble.',
  },
  starlight_blend: {
    id: 'starlight_blend', name: 'Starlight Blend', emoji: '✨',
    ingredients: [{ id: 'lotus', amount: 1 }, { id: 'ginger', amount: 1 }, { id: 'sakura', amount: 1 }],
    brewSeconds: 70, sellPrice: 320, xpReward: 85, unlockLevel: 10,
    effectId: 'rainbow_aura', effectLabel: 'Rainbow Aura',
    color: '#f0b0e8', sparkleColor: '#fff7a8',
    description: 'Grandmaster blend wrapped in shimmering pastel light.',
  },
};

export const TEA_LIST: TeaDef[] = [
  TEAS.cozy_mint, TEAS.sleepy_chamomile, TEAS.ruby_hibiscus, TEAS.sakura_bloom,
  TEAS.sparkle_matcha, TEAS.moon_jasmine, TEAS.dragon_chai, TEAS.cloud_nine,
  TEAS.honey_boba, TEAS.starlight_blend,
];

export function getTea(id: TeaId): TeaDef {
  return TEAS[id];
}
