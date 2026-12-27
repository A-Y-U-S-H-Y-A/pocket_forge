import type { DecorId } from '../../contracts/ids';
import type { DecorDef } from '../../contracts/types';

export const DECOR_ITEMS: Record<DecorId, DecorDef> = {
  pastel_rug: {
    id: 'pastel_rug', name: 'Pastel Rug', emoji: '🧶', cost: 60, currency: 'coins',
    reputationBonus: 4, unlockLevel: 1, walkable: true, color: '#f0b9c8', accentColor: '#fff2d6',
    description: 'Soft woven rug customers love walking across.',
  },
  paper_lantern: {
    id: 'paper_lantern', name: 'Paper Lantern', emoji: '🏮', cost: 85, currency: 'coins',
    reputationBonus: 6, unlockLevel: 1, walkable: false, color: '#f7d08a', accentColor: '#fff4d1',
    description: 'Warm glowing lantern casting cozy golden light.',
  },
  tea_bookshelf: {
    id: 'tea_bookshelf', name: 'Tea Bookshelf', emoji: '📚', cost: 140, currency: 'coins',
    reputationBonus: 9, unlockLevel: 2, walkable: false, color: '#9d704f', accentColor: '#d6a37c',
    description: 'Tiny recipe tomes and vintage porcelain jars.',
  },
  herb_barrel: {
    id: 'herb_barrel', name: 'Herb Barrel', emoji: '🪵', cost: 95, currency: 'coins',
    reputationBonus: 5, unlockLevel: 1, walkable: false, color: '#b38259', accentColor: '#74b078',
    description: 'Aromatic oak barrel overflowing with fresh leaves.',
  },
  flower_arch: {
    id: 'flower_arch', name: 'Flower Arch', emoji: '🌸', cost: 190, currency: 'coins',
    reputationBonus: 12, unlockLevel: 3, walkable: false, color: '#f5a6bf', accentColor: '#7cb37d',
    description: 'Fairytale blossom archway near the window.',
  },
  velvet_cushion: {
    id: 'velvet_cushion', name: 'Velvet Cushion', emoji: '🛋️', cost: 120, currency: 'coins',
    reputationBonus: 7, unlockLevel: 2, walkable: true, color: '#b39bd9', accentColor: '#f7e6ff',
    description: 'Plush floor pillow for relaxing tea lovers.',
  },
  wind_chime: {
    id: 'wind_chime', name: 'Wind Chime', emoji: '🎐', cost: 8, currency: 'jade',
    reputationBonus: 15, unlockLevel: 2, walkable: false, color: '#84d4eb', accentColor: '#e0f8ff',
    description: 'Sparkling glass chime that sings in the breeze.',
  },
  crystal_lamp: {
    id: 'crystal_lamp', name: 'Crystal Lamp', emoji: '💎', cost: 14, currency: 'jade',
    reputationBonus: 22, unlockLevel: 4, walkable: false, color: '#c89df2', accentColor: '#ffebf8',
    description: 'Floating amethyst lamp humming with gentle magic.',
  },
  mini_bonsai: {
    id: 'mini_bonsai', name: 'Mini Bonsai', emoji: '🌳', cost: 240, currency: 'coins',
    reputationBonus: 14, unlockLevel: 5, walkable: false, color: '#5d9e60', accentColor: '#9c6c4a',
    description: 'Perfectly pruned tiny tree bringing serene luck.',
  },
  tea_banner: {
    id: 'tea_banner', name: 'Tea Banner', emoji: '🎏', cost: 170, currency: 'coins',
    reputationBonus: 10, unlockLevel: 4, walkable: false, color: '#7ac4b2', accentColor: '#fdf4d9',
    description: 'Embroidered shop pennant waving welcome greetings.',
  },
};

export const DECOR_LIST: DecorDef[] = [
  DECOR_ITEMS.pastel_rug, DECOR_ITEMS.paper_lantern, DECOR_ITEMS.tea_bookshelf,
  DECOR_ITEMS.herb_barrel, DECOR_ITEMS.flower_arch, DECOR_ITEMS.velvet_cushion,
  DECOR_ITEMS.wind_chime, DECOR_ITEMS.crystal_lamp, DECOR_ITEMS.mini_bonsai,
  DECOR_ITEMS.tea_banner,
];

export function getDecor(id: DecorId): DecorDef {
  return DECOR_ITEMS[id];
}
