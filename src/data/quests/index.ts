import questsJson from './quests.json';
import {
  CUSTOMER_DEMANDS_ENABLED,
  MAX_TRASH_COUNT,
  MIX_GAME_ENABLED,
  WATERING_ENABLED,
} from '../../contracts/constants';
import type { QuestDef } from '../../contracts/types';

export const QUESTS: QuestDef[] = questsJson as QuestDef[];

export function isQuestEnabled(quest: QuestDef): boolean {
  switch (quest.requiresFeature) {
    case 'mixing':
      return MIX_GAME_ENABLED;
    case 'watering':
      return WATERING_ENABLED;
    case 'customerDemands':
      return CUSTOMER_DEMANDS_ENABLED;
    case 'trash':
      return MAX_TRASH_COUNT > 0;
    default:
      return true;
  }
}

export function getQuestByIndex(index: number): QuestDef | null {
  if (index < 0 || index >= QUESTS.length) return null;
  return QUESTS[index];
}
