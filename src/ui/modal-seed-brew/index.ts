import type { GameState, UIAction } from '../../contracts/types';
import { formatDuration } from '../../core/id-gen';
import { getIngredient } from '../../data/ingredients';
import { getStationVariant } from '../../data/stations';
import { TEA_LIST } from '../../data/teas';
import { getBrewDurationSec, getBrewedQuantity, getTeaMasteryInfo } from '../../systems/brewing';
import { animationPreviewProps, attachDragScroll, createFlipCard } from '../flip-card';
import { svgClose, svgCoin, svgTeaCup } from '../icons';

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
    card.className = 'modal-card brew-card';
    const header = document.createElement('div');
    header.className = 'modal-header';
    this.titleEl = document.createElement('h2');
    this.titleEl.textContent = 'Tea Recipe Spellbook';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close-btn';
    closeBtn.innerHTML = svgClose(16);
    closeBtn.addEventListener('click', () => onAction({ type: 'CLOSE_MODAL' }));
    header.append(this.titleEl, closeBtn);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    attachDragScroll(this.bodyEl, 'x');
    card.append(header, this.bodyEl);
    this.backdrop.appendChild(card);
    root.appendChild(this.backdrop);
  }

  render(state: GameState): void {
    if (state.activeModal !== 'brew_picker') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');
    const stationId = state.selected.kind === 'station' ? state.selected.id : null;
    const st = stationId ? state.stations.find((s) => s.id === stationId) : undefined;
    const varDef = stationId ? getStationVariant('kettle', st?.variant) : undefined;
    const kettleMult = varDef?.yieldMultiplier ?? 1;
    this.titleEl.textContent =
      kettleMult > 1 && varDef
        ? `Tea Recipe Spellbook · +${Math.round((kettleMult - 1) * 100)}% Yield (${varDef.name})`
        : 'Tea Recipe Spellbook';
    const key = `${stationId}|${varDef?.id ?? ''}|${state.level}|${JSON.stringify(state.herbs)}|${JSON.stringify(state.teaMastery)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    for (const tea of TEA_LIST) {
      const locked = state.level < tea.unlockLevel;
      const hasAll = tea.ingredients.every((req) => (state.herbs[req.id] ?? 0) >= req.amount);
      const m = getTeaMasteryInfo(state, tea.id);
      const totalQty = getBrewedQuantity(tea.id, kettleMult, m.bonusQuantity);
      const unitSell = Math.round((tea.sellPrice + m.bonusCoins) * m.sellMultiplier);
      const stars = `${'★'.repeat(m.level)}${'☆'.repeat(Math.max(0, 3 - m.level))}`;
      const masteryProgress = m.nextRequiredBrews !== null ? `${m.brewCount}/${m.nextRequiredBrews} brews` : 'MAX';
      const coinBonus = m.bonusCoins > 0 ? ` · +${m.bonusCoins}c` : '';
      const ingHtml = tea.ingredients
        .map((req) => {
          const ing = getIngredient(req.id);
          const icon = ing.iconUrl ?? ing.textureUrlGrowing ?? ing.textureUrl;
          return `<span class="brew-ingredient" title="${ing.name}: ${state.herbs[req.id] ?? 0}/${req.amount}"><img src="${icon}" alt="${ing.name}"><span>${state.herbs[req.id] ?? 0}/${req.amount}</span></span>`;
        })
        .join('');
      grid.appendChild(
        createFlipCard({
          name: tea.name,
          artHtml:
            tea.useTextureArt && tea.textureUrl
              ? `<div class="item-art-img" style="background-image:url('${tea.textureUrl}')"></div>`
              : svgTeaCup(tea.id, 88),
          ...animationPreviewProps(tea.animation),
          description: tea.description,
          ownedText: locked
            ? `Unlocks At Lvl. ${tea.unlockLevel}`
            : `${unitSell}c ea · ${formatDuration(getBrewDurationSec(tea.id))} · ×${totalQty}\n${stars} ${masteryProgress}${coinBonus}`,
          ownedHtml: locked
            ? undefined
            : `<div class="brew-ingredients">${ingHtml}</div><div class="brew-meta"><span class="brew-price">${svgCoin(14)} ${unitSell}</span><span>· ${formatDuration(getBrewDurationSec(tea.id))} · ×${totalQty}</span></div><div>${stars} ${masteryProgress}${coinBonus}</div>`,
          ribbon: m.level > 0 ? `Mastery ${m.level}` : (tea.effectLabel.split(' ')[0] ?? 'Tea'),
          locked,
          actionLabelHtml: locked ? `Unlocks Lv.${tea.unlockLevel}` : 'Brew Tea',
          actionDisabled: locked || !stationId || !hasAll,
          actionClass: 'ui-btn-sakura',
          onActionButton: () => {
            if (stationId) this.onAction({ type: 'START_BREW', stationId, teaId: tea.id });
          },
        }),
      );
    }

    this.bodyEl.appendChild(grid);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
