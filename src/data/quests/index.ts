import questsJson from './quests.json';
import {
  CUSTOMER_DEMANDS_ENABLED,
  MIX_GAME_ENABLED,
  TRASH_ENABLED,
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
      return TRASH_ENABLED;
    default:
      return true;
  }
}

export function getQuestByIndex(index: number): QuestDef | null {
  if (index < 0 || index >= QUESTS.length) return null;
  return QUESTS[index];
}
