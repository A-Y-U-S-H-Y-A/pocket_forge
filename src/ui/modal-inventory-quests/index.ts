import { QUEST_SKIP_ENABLED } from '../../contracts/constants';
import type { GameState, UIAction } from '../../contracts/types';
import { getTea } from '../../data/teas';
import { getDisplayQuantity } from '../../systems/displays';
import { getActiveQuest, getQuestSkipCost } from '../../systems/quests';
import { GRANDMA_PORTRAIT_URL } from '../../contracts/constants';
import { grandmaPortrait, svgClose, svgCoin, svgJade, svgStar, svgTeaCup } from '../icons';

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
    if (state.activeModal !== 'quests' && state.activeModal !== 'inventory') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');
    if (state.activeModal === 'inventory') {
      this.renderStock(state);
      return;
    }

    const key = `${state.level}|${state.quest.currentIndex}|${state.quest.progress}|${state.quest.completedAll}|${state.jade}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    this.titleEl.textContent = 'Grandma Willow';
    const q = getActiveQuest(state);
    if (!q) {
      const done = document.createElement('div');
      done.className = 'quest-box';
      done.innerHTML = `<div class="quest-head"><div class="quest-avatar">${grandmaPortrait(56, GRANDMA_PORTRAIT_URL)}</div><div><div class="item-title">All Quests Complete!</div><p class="quest-dialogue">"Oh my, you truly are a legendary Tea Keeper!"</p></div></div>`;
      this.bodyEl.appendChild(done);
      return;
    }
    const current = q.goalType === 'reach_level' ? state.level : state.quest.progress;
    const pct = Math.max(0, Math.min(100, Math.round((current / q.required) * 100)));
    const box = document.createElement('div');
    box.className = 'quest-box';
    box.innerHTML = `
      <div class="quest-head">
        <div class="quest-avatar">${grandmaPortrait(56, GRANDMA_PORTRAIT_URL)}</div>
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

  // Bottled-tea stock view (Pocket Potions inventory): shows every bottled batch.
  // If opened from an empty table, batches place straight onto it; otherwise
  // tapping a batch selects it so the next table tap places that exact batch.
  private renderStock(state: GameState): void {
    const sel = state.selected;
    const target =
      sel.kind === 'station'
        ? state.stations.find((s) => s.id === sel.id && s.type === 'display_table' && getDisplayQuantity(s) === 0)
        : undefined;
    const key = `inv|${target?.id ?? ''}|${sel.kind}:${sel.id ?? ''}|${JSON.stringify(state.teaInventory)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    this.titleEl.textContent = 'Bottled Stock';

    if (state.teaInventory.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'item-desc';
      empty.textContent = 'No bottled tea yet. Bottle a finished brew at a kettle and it will wait here until you place it on a table.';
      this.bodyEl.appendChild(empty);
      return;
    }

    for (const cup of state.teaInventory) {
      const tea = getTea(cup.teaId);
      const qty = cup.quantity ?? 1;
      const unitSell = Math.round((tea.sellPrice + (cup.bonusCoins ?? 0)) * cup.sellMultiplier);
      const isSelected = sel.kind === 'tea' && sel.id === cup.uid;
      const box = document.createElement('div');
      box.className = 'quest-box';
      box.innerHTML = `
        <div class="quest-head">
          <div class="quest-avatar">${svgTeaCup(tea.id, 44)}</div>
          <div>
            <div class="item-title">${tea.name}</div>
            <div class="item-meta">×${qty} bottled · ${unitSell}c ea${cup.bonusCoins ? ` · +${cup.bonusCoins}c bonus` : ''}${cup.quality && cup.quality !== 'normal' ? ` · ${cup.quality}` : ''}</div>
          </div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = `ui-btn ${target || isSelected ? 'ui-btn-primary' : ''}`;
      btn.textContent = target ? 'Place on Table' : isSelected ? 'Selected — tap a table' : 'Select for Table';
      btn.disabled = !target && isSelected;
      btn.addEventListener('click', () => {
        if (target) {
          this.onAction({ type: 'STOCK_DISPLAY', stationId: target.id, cupUid: cup.uid });
        } else {
          this.onAction({ type: 'SELECT_TEA', cupUid: cup.uid });
        }
      });
      box.appendChild(btn);
      this.bodyEl.appendChild(box);
    }
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
