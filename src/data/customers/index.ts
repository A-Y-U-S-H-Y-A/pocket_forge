import type { CustomerTypeId } from '../../contracts/ids';
import type { CustomerTypeDef } from '../../contracts/types';

export const CUSTOMERS: Record<CustomerTypeId, CustomerTypeDef> = {
  village_fairy: {
    id: 'village_fairy', name: 'Village Fairy', minReputation: 0, walkSpeed: 1.35,
    patienceSec: 48, tipMultiplier: 1.0, favoriteTeas: ['cozy_mint', 'sakura_bloom'],
    bodyColor: '#a4e0ba', hairColor: '#f5c678', hatColor: '#ffd1e6', style: 'fairy',
  },
  sleepy_wizard: {
    id: 'sleepy_wizard', name: 'Sleepy Wizard', minReputation: 10, walkSpeed: 0.95,
    patienceSec: 55, tipMultiplier: 1.15, favoriteTeas: ['sleepy_chamomile', 'moon_jasmine'],
    bodyColor: '#8da4d6', hairColor: '#ece7f0', hatColor: '#6b66b0', style: 'wizard',
  },
  tea_merchant: {
    id: 'tea_merchant', name: 'Tea Merchant', minReputation: 18, walkSpeed: 1.15,
    patienceSec: 42, tipMultiplier: 1.25, favoriteTeas: ['ruby_hibiscus', 'dragon_chai'],
    bodyColor: '#d99166', hairColor: '#593e2e', hatColor: '#9c553b', style: 'merchant',
  },
  forest_elf: {
    id: 'forest_elf', name: 'Forest Elf', minReputation: 28, walkSpeed: 1.4,
    patienceSec: 50, tipMultiplier: 1.3, favoriteTeas: ['sparkle_matcha', 'honey_boba'],
    bodyColor: '#74b57b', hairColor: '#e8e08e', hatColor: '#4f7d54', style: 'elf',
  },
  cloud_nomad: {
    id: 'cloud_nomad', name: 'Cloud Nomad', minReputation: 42, walkSpeed: 1.2,
    patienceSec: 56, tipMultiplier: 1.45, favoriteTeas: ['cloud_nine', 'moon_jasmine'],
    bodyColor: '#b8dcf5', hairColor: '#e8f4fc', hatColor: '#e0b86c', style: 'nomad',
  },
  royal_duchess: {
    id: 'royal_duchess', name: 'Royal Duchess', minReputation: 60, walkSpeed: 1.05,
    patienceSec: 44, tipMultiplier: 1.75, favoriteTeas: ['starlight_blend', 'sakura_bloom'],
    bodyColor: '#e896b8', hairColor: '#784b6b', hatColor: '#f5d170', style: 'duchess',
  },
};

export const CUSTOMER_LIST: CustomerTypeDef[] = [
  CUSTOMERS.village_fairy,
  CUSTOMERS.sleepy_wizard,
  CUSTOMERS.tea_merchant,
  CUSTOMERS.forest_elf,
  CUSTOMERS.cloud_nomad,
  CUSTOMERS.royal_duchess,
];

export function getCustomerDef(id: CustomerTypeId): CustomerTypeDef {
  return CUSTOMERS[id];
}

export function getEligibleCustomerDefs(reputation: number): CustomerTypeDef[] {
  const list = CUSTOMER_LIST.filter((c) => reputation >= c.minReputation);
  return list.length > 0 ? list : [CUSTOMERS.village_fairy];
}
