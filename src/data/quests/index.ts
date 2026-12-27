import questsJson from './quests.json';
import type { QuestDef } from '../../contracts/types';

export const QUESTS: QuestDef[] = questsJson as QuestDef[];

export function getQuestByIndex(index: number): QuestDef | null {
  if (index < 0 || index >= QUESTS.length) return null;
  return QUESTS[index];
}
