import {
  QUEST_SKIP_COST_RATIO,
  QUEST_SKIP_ENABLED,
  QUEST_SKIP_JADE_COST,
  QUEST_SKIP_SCALED_ENABLED,
} from '../../contracts/constants';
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

/** Jade cost to skip a quest (reward forfeited): flat, or scaled by its reward jade. */
export function getQuestSkipCost(quest: QuestDef): number {
  if (!QUEST_SKIP_SCALED_ENABLED) return QUEST_SKIP_JADE_COST;
  return Math.max(QUEST_SKIP_JADE_COST, Math.ceil(quest.rewardJade * QUEST_SKIP_COST_RATIO));
}

function advanceToNextQuest(state: GameState): void {
  state.quest.currentIndex += 1;
  state.quest.progress = 0;
  const nextQ = syncActiveQuestIndex(state);
  if (nextQ && nextQ.goalType === 'reach_level') {
    state.quest.progress = Math.min(nextQ.required, state.level);
  }
}

/** Pay jade to skip the active quest without claiming its reward. */
export function skipQuest(state: GameState, bus: EventBus): boolean {
  if (!QUEST_SKIP_ENABLED) return false;
  const q = getActiveQuest(state);
  if (!q || isQuestClaimable(state)) return false;
  const cost = getQuestSkipCost(q);
  if (state.jade < cost) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Need ${cost} Jade to skip!`, tone: 'warn' });
    return false;
  }
  state.jade -= cost;
  advanceToNextQuest(state);
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'toast', text: `Skipped "${q.title}" for ${cost} Jade (no reward).`, tone: 'info' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function claimQuestReward(state: GameState, bus: EventBus): boolean {
  if (!isQuestClaimable(state)) return false;
  const q = getActiveQuest(state);
  if (!q) return false;
  state.coins += q.rewardCoins;
  state.jade += q.rewardJade;
  addXp(state, q.rewardXp, bus);
  advanceToNextQuest(state);
  bus.emit({ type: 'sfx', sfx: 'questDone' });
  bus.emit({ type: 'toast', text: `Quest reward: +${q.rewardCoins}c +${q.rewardJade} Jade!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}
