import type { QuestGoalType } from '../../contracts/ids';
import type { GameState, QuestDef } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getQuestByIndex, isQuestEnabled, QUESTS } from '../../data/quests';
import { addXp } from '../economy/currency';

/**
 * Advances past any quests whose required feature flag is disabled in game.config.json
 * so players can never get soft-locked on an impossible quest.
 */
function syncActiveQuestIndex(state: GameState): QuestDef | null {
  if (state.quest.completedAll) return null;
  while (state.quest.currentIndex < QUESTS.length) {
    const q = getQuestByIndex(state.quest.currentIndex);
    if (!q) break;
    if (isQuestEnabled(q)) return q;
    state.quest.currentIndex += 1;
    state.quest.progress = 0;
  }
  state.quest.completedAll = true;
  return null;
}

export function getActiveQuest(state: GameState): QuestDef | null {
  return syncActiveQuestIndex(state);
}

export function isQuestClaimable(state: GameState): boolean {
  const q = getActiveQuest(state);
  if (!q) return false;
  if (q.goalType === 'reach_level') return state.level >= q.required;
  return state.quest.progress >= q.required;
}

export function recordQuestEvent(
  state: GameState,
  goalType: QuestGoalType,
  amount = 1,
  bus: EventBus,
): void {
  const s = state.quest.stats;
  switch (goalType) {
    case 'plant': s.planted += amount; break;
    case 'harvest': s.harvested += amount; break;
    case 'brew': s.brewed += amount; break;
    case 'perfect_brew': s.perfectBrews += amount; break;
    case 'serve': s.served += amount; break;
    case 'apply_effect': s.effectsApplied += amount; break;
    case 'clean': s.cleaned += amount; break;
    case 'pet': s.petted += amount; break;
    case 'buy_decor': s.decorBought += amount; break;
    case 'buy_pet': s.petsBought += amount; break;
    case 'reach_level': break;
  }

  const q = getActiveQuest(state);
  if (!q) return;
  const prev = state.quest.progress;
  if (q.goalType === 'reach_level') {
    state.quest.progress = Math.min(q.required, state.level);
  } else if (q.goalType === goalType) {
    state.quest.progress = Math.min(q.required, state.quest.progress + amount);
  }
  if (prev < q.required && state.quest.progress >= q.required) {
    bus.emit({ type: 'sfx', sfx: 'questDone' });
    bus.emit({ type: 'toast', text: `Quest ready: ${q.title}!`, tone: 'good' });
    bus.emit({ type: 'state_changed' });
  }
}

export function claimQuestReward(state: GameState, bus: EventBus): boolean {
  if (!isQuestClaimable(state)) return false;
  const q = getActiveQuest(state);
  if (!q) return false;
  state.coins += q.rewardCoins;
  state.jade += q.rewardJade;
  addXp(state, q.rewardXp, bus);
  state.quest.currentIndex += 1;
  state.quest.progress = 0;
  const nextQ = syncActiveQuestIndex(state);
  if (nextQ && nextQ.goalType === 'reach_level') {
    state.quest.progress = Math.min(nextQ.required, state.level);
  }
  bus.emit({ type: 'sfx', sfx: 'questDone' });
  bus.emit({ type: 'toast', text: `Quest reward: +${q.rewardCoins}c +${q.rewardJade} Jade!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}
