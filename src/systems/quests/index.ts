import type { QuestGoalType } from '../../contracts/ids';
import type { GameState, QuestDef } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getQuestByIndex } from '../../data/quests';

export function getActiveQuest(state: GameState): QuestDef | null {
  if (state.quest.completedAll) return null;
  return getQuestByIndex(state.quest.currentIndex);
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
  state.xp += q.rewardXp;
  const nextLv = getLevelForXp(state.xp);
  while (state.level < nextLv) {
    state.level += 1;
    const def = getLevelDef(state.level);
    state.coins += def.rewardCoins;
    state.jade += def.rewardJade;
    bus.emit({ type: 'sfx', sfx: 'levelUp' });
    bus.emit({ type: 'toast', text: `Level ${state.level}! +${def.rewardCoins}c +${def.rewardJade} Jade`, tone: 'level' });
    bus.emit({ type: 'quest_event', goalType: 'reach_level', amount: state.level });
  }
  state.quest.currentIndex += 1;
  state.quest.progress = 0;
  const nextQ = getQuestByIndex(state.quest.currentIndex);
  if (!nextQ) {
    state.quest.completedAll = true;
  } else if (nextQ.goalType === 'reach_level') {
    state.quest.progress = Math.min(nextQ.required, state.level);
  }
  bus.emit({ type: 'sfx', sfx: 'questDone' });
  bus.emit({ type: 'toast', text: `Quest reward: +${q.rewardCoins}c +${q.rewardJade} Jade!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}
