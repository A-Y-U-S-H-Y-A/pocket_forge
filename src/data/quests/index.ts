import type { QuestDef } from '../../contracts/types';

export const QUESTS: QuestDef[] = [
  {
    id: 'q_harvest_first', title: 'Harvest Fresh Mint',
    dialogue: '"Welcome, dear! My old cottage is yours now. Tap that sparkling mint planter to harvest!"',
    goalType: 'harvest', required: 1, rewardCoins: 40, rewardJade: 2, rewardXp: 15,
  },
  {
    id: 'q_plant_herb', title: 'Sow Magical Seeds',
    dialogue: '"Wonderful! Now tap an empty planter and sow fresh herbs for tomorrow\'s guests."',
    goalType: 'plant', required: 2, rewardCoins: 55, rewardJade: 2, rewardXp: 20,
  },
  {
    id: 'q_brew_tea', title: 'Steep Your First Brew',
    dialogue: '"Time for magic! Tap a kettle to brew tea, then tap MIX when the needle turns green!"',
    goalType: 'brew', required: 1, rewardCoins: 70, rewardJade: 3, rewardXp: 25,
  },
  {
    id: 'q_serve_guest', title: 'Delight a Visitor',
    dialogue: '"Place brewed tea on a display table or tap a guest directly to serve them!"',
    goalType: 'serve', required: 2, rewardCoins: 90, rewardJade: 3, rewardXp: 30,
  },
  {
    id: 'q_apply_effect', title: 'Whimsical Tea Charm',
    dialogue: '"Try serving a tea straight from your Inventory onto a customer to see its magic!"',
    goalType: 'apply_effect', required: 1, rewardCoins: 100, rewardJade: 4, rewardXp: 35,
  },
  {
    id: 'q_clean_shop', title: 'Tidy Little Spills',
    dialogue: '"Oh my, fairytale tourists leave tiny teacup spills. Tap them to sweep clean!"',
    goalType: 'clean', required: 1, rewardCoins: 80, rewardJade: 3, rewardXp: 25,
  },
  {
    id: 'q_perfect_mix', title: 'Master the Mix',
    dialogue: '"Catch the golden emerald zone inside the mixing bar for a PERFECT bonus brew!"',
    goalType: 'perfect_brew', required: 1, rewardCoins: 140, rewardJade: 5, rewardXp: 45,
  },
  {
    id: 'q_buy_decor', title: 'Charm Up the Shop',
    dialogue: '"A cozy shop attracts rarer guests! Open Shop -> Decor and place something lovely."',
    goalType: 'buy_decor', required: 1, rewardCoins: 130, rewardJade: 5, rewardXp: 40,
  },
  {
    id: 'q_buy_pet', title: 'Adopt a Mascot Pet',
    dialogue: '"Every great tea shop needs a furry or floaty mascot! Adopt one from Shop -> Pets."',
    goalType: 'buy_pet', required: 1, rewardCoins: 180, rewardJade: 6, rewardXp: 55,
  },
  {
    id: 'q_reach_level_4', title: 'Rising Tea Master',
    dialogue: '"Keep brewing, petting, and decorating until your little cottage reaches Level 4!"',
    goalType: 'reach_level', required: 4, rewardCoins: 260, rewardJade: 10, rewardXp: 80,
  },
];

export function getQuestByIndex(index: number): QuestDef | null {
  if (index < 0 || index >= QUESTS.length) return null;
  return QUESTS[index];
}
