import type { GameState, UIAction } from '../../contracts/types';
import { formatDuration } from '../../core/id-gen';
import { getIngredient, INGREDIENT_LIST } from '../../data/ingredients';
import { TEA_LIST } from '../../data/teas';
import { getTeaMasteryInfo } from '../../systems/brewing';
import { svgClose, svgCoin, svgHerb, svgTeaCup } from '../icons';

export class SeedBrewModalView {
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
    const mode = state.activeModal;
    if (mode !== 'seed_picker' && mode !== 'brew_picker') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');
    const stationId = state.selected.kind === 'station' ? state.selected.id : null;
    const key = `${mode}|${stationId}|${state.level}|${state.coins}|${JSON.stringify(state.herbs)}|${JSON.stringify(state.teaMastery)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    if (mode === 'seed_picker') {
      this.titleEl.textContent = 'Herb Seed Almanac';
      for (const ing of INGREDIENT_LIST) {
        const locked = state.level < ing.unlockLevel;
        const card = document.createElement('div');
        card.className = `item-card${locked ? ' is-locked' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgHerb(ing.id, 34)}</div>
            <div>
              <div class="item-title">${ing.name}</div>
              <div class="item-meta">${formatDuration(ing.growSeconds)} · In Pantry: ${state.herbs[ing.id] ?? 0}</div>
            </div>
          </div>
          <div class="item-desc">${ing.description}</div>
        `;
        const btn = document.createElement('button');
        btn.className = 'ui-btn ui-btn-primary';
        if (locked) {
          btn.textContent = `Unlocks Lv.${ing.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.innerHTML = `Plant ${svgCoin(15)} ${ing.seedCost}`;
          btn.disabled = !stationId || state.coins < ing.seedCost;
          btn.addEventListener('click', () => {
            if (stationId) this.onAction({ type: 'PLANT_SEED', stationId, ingredientId: ing.id });
          });
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else {
      this.titleEl.textContent = 'Tea Recipe Spellbook';
      for (const tea of TEA_LIST) {
        const locked = state.level < tea.unlockLevel;
        const hasAll = tea.ingredients.every((req) => (state.herbs[req.id] ?? 0) >= req.amount);
        const card = document.createElement('div');
        card.className = `item-card${locked ? ' is-locked' : ''}`;
        const chips = tea.ingredients.map((req) => {
          const ing = getIngredient(req.id);
          const have = state.herbs[req.id] ?? 0;
          return `<span class="req-chip${have < req.amount ? ' short' : ''}">${svgHerb(req.id, 14)} ${ing.name.split(' ').pop()} ${have}/${req.amount}</span>`;
        }).join('');
        const m = getTeaMasteryInfo(state, tea.id);
        const totalQty = (tea.brewQuantity ?? 1) + m.bonusQuantity;
        const unitSell = Math.round(tea.sellPrice * m.sellMultiplier);
        const masteryText = m.nextRequiredBrews !== null
          ? `Mastery Lv.${m.level} (${m.brewCount}/${m.nextRequiredBrews})`
          : `Mastery MAX (${m.brewCount} brews)`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgTeaCup(tea.id, 34)}</div>
            <div>
              <div class="item-title">${tea.name}</div>
              <div class="item-meta">${svgCoin(13)} ${unitSell} ea · ${formatDuration(tea.brewSeconds)} · ×${totalQty}</div>
            </div>
          </div>
          <div class="item-desc">${masteryText}${m.bonusQuantity > 0 ? ` · +${m.bonusQuantity} qty` : ''}</div>
          <div class="req-row">${chips}</div>
        `;
        const btn = document.createElement('button');
        btn.className = 'ui-btn ui-btn-sakura';
        if (locked) {
          btn.textContent = `Unlocks Lv.${tea.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.textContent = 'Brew Tea';
          btn.disabled = !stationId || !hasAll;
          btn.addEventListener('click', () => {
            if (stationId) this.onAction({ type: 'START_BREW', stationId, teaId: tea.id });
          });
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
    }

    this.bodyEl.appendChild(grid);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
