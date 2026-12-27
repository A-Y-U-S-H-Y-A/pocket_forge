import type { PetId } from '../../contracts/ids';
import type { PetDef } from '../../contracts/types';

export const PETS: Record<PetId, PetDef> = {
  teacup_calico: {
    id: 'teacup_calico', name: 'Teacup Calico', emoji: '🐱', cost: 160, currency: 'coins',
    reputationBonus: 12, unlockLevel: 1, petCooldownSec: 35,
    coinDrop: 18, jadeDrop: 0, xpDrop: 8, color: '#f7efe4', accentColor: '#e09052',
    description: 'Purrs beside the kettles and loves mint leaves.',
  },
  matcha_shiba: {
    id: 'matcha_shiba', name: 'Matcha Shiba', emoji: '🐶', cost: 280, currency: 'coins',
    reputationBonus: 18, unlockLevel: 3, petCooldownSec: 40,
    coinDrop: 28, jadeDrop: 0, xpDrop: 12, color: '#e3ba7d', accentColor: '#72b073',
    description: 'Bouncy scarf-wearing pup greeting every guest.',
  },
  steam_sprite: {
    id: 'steam_sprite', name: 'Steam Sprite', emoji: '👻', cost: 12, currency: 'jade',
    reputationBonus: 26, unlockLevel: 2, petCooldownSec: 55,
    coinDrop: 22, jadeDrop: 1, xpDrop: 18, color: '#e8f7fa', accentColor: '#b896e8',
    description: 'Shy teapot spirit that giggles out tiny jade drops.',
  },
  jade_dragonet: {
    id: 'jade_dragonet', name: 'Jade Dragonet', emoji: '🐲', cost: 22, currency: 'jade',
    reputationBonus: 40, unlockLevel: 5, petCooldownSec: 70,
    coinDrop: 45, jadeDrop: 2, xpDrop: 28, color: '#5cc4a7', accentColor: '#f5d178',
    description: 'Miniature dragon who gently warms the kettles.',
  },
};

export const PET_LIST: PetDef[] = [
  PETS.teacup_calico,
  PETS.matcha_shiba,
  PETS.steam_sprite,
  PETS.jade_dragonet,
];

export function getPet(id: PetId): PetDef {
  return PETS[id];
}
