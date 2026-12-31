import { QUEST_SKIP_ENABLED } from '../../contracts/constants';
import type { GameState, UIAction } from '../../contracts/types';
import { getActiveQuest, getQuestSkipCost } from '../../systems/quests';
import { svgClose, svgCoin, svgGrandmaPortrait, svgJade, svgStar } from '../icons';

export class InventoryQuestsModalView {
  private backdrop: HTMLDivElement;
  private titleEl: HTMLHeadingElement;
  private bodyEl: HTMLDivElement;
  private onAction: (action: UIAction) => void;
  private lastKey = '';

  constructor(root: HTMLElement, onAction: (action: UIAction) => void) {
    this.onAction = onAction;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop hidden';
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) onAction({ type: 'CLOSE_MODAL' });
    });

    const card = document.createElement('div');
    card.className = 'modal-card';
    const header = document.createElement('div');
    header.className = 'modal-header';
    this.titleEl = document.createElement('h2');
    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close-btn';
    closeBtn.innerHTML = svgClose(16);
    closeBtn.addEventListener('click', () => onAction({ type: 'CLOSE_MODAL' }));
    header.append(this.titleEl, closeBtn);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    card.append(header, this.bodyEl);
    this.backdrop.appendChild(card);
    root.appendChild(this.backdrop);
  }

  render(state: GameState): void {
    if (state.activeModal !== 'quests') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');

    const key = `${state.level}|${state.quest.currentIndex}|${state.quest.progress}|${state.quest.completedAll}|${state.jade}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    this.titleEl.textContent = 'Grandma Willow';
    const q = getActiveQuest(state);
    if (!q) {
      const done = document.createElement('div');
      done.className = 'quest-box';
      done.innerHTML = `<div class="quest-head"><div class="quest-avatar">${svgGrandmaPortrait(56)}</div><div><div class="item-title">All Quests Complete!</div><p class="quest-dialogue">"Oh my, you truly are a legendary Tea Keeper!"</p></div></div>`;
      this.bodyEl.appendChild(done);
      return;
    }
    const current = q.goalType === 'reach_level' ? state.level : state.quest.progress;
    const pct = Math.max(0, Math.min(100, Math.round((current / q.required) * 100)));
    const box = document.createElement('div');
    box.className = 'quest-box';
    box.innerHTML = `
      <div class="quest-head">
        <div class="quest-avatar">${svgGrandmaPortrait(56)}</div>
        <div>
          <div class="item-title">${q.title}</div>
          <div class="item-meta">Progress: ${current} / ${q.required}</div>
        </div>
      </div>
      <p class="quest-dialogue">${q.dialogue}</p>
      <div class="quest-progress-track"><div class="quest-progress-fill" style="width:${pct}%"></div></div>
      <div class="reward-row">
        <span class="reward-chip">${svgCoin(16)} ${q.rewardCoins}</span>
        <span class="reward-chip">${svgJade(16)} ${q.rewardJade}</span>
        <span class="reward-chip">${svgStar(15)} ${q.rewardXp} XP</span>
      </div>
    `;
    const btn = document.createElement('button');
    btn.className = 'ui-btn ui-btn-honey';
    btn.textContent = current >= q.required ? 'Claim Reward!' : 'In Progress';
    btn.disabled = current < q.required;
    btn.addEventListener('click', () => this.onAction({ type: 'CLAIM_QUEST' }));
    box.appendChild(btn);
    if (QUEST_SKIP_ENABLED && current < q.required) {
      const cost = getQuestSkipCost(q);
      const skipBtn = document.createElement('button');
      skipBtn.className = 'ui-btn';
      skipBtn.innerHTML = `Skip Quest (${cost} ${svgJade(13)}, no reward)`;
      skipBtn.disabled = state.jade < cost;
      skipBtn.addEventListener('click', () => this.onAction({ type: 'SKIP_QUEST' }));
      box.appendChild(skipBtn);
    }
    this.bodyEl.appendChild(box);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
