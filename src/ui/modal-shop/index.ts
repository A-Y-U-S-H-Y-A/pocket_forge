import { STATION_PRICES } from '../../contracts/constants';
import type { StationBuyId } from '../../contracts/ids';
import type { GameState, UIAction } from '../../contracts/types';
import { DECOR_LIST } from '../../data/decor';
import { PET_LIST } from '../../data/pets';
import { svgClose, svgCoin, svgDecor, svgJade, svgPet, svgStar, svgStation } from '../icons';

type ShopTab = 'stations' | 'decor' | 'pets';

export class ShopModalView {
  private backdrop: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private tabs: Map<ShopTab, HTMLButtonElement> = new Map();
  private onAction: (action: UIAction) => void;
  private activeTab: ShopTab = 'stations';
  private lastKey = '';
  private lastState: GameState | null = null;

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
    const title = document.createElement('h2');
    title.textContent = 'Cottage Emporium';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close-btn';
    closeBtn.innerHTML = svgClose(16);
    closeBtn.addEventListener('click', () => onAction({ type: 'CLOSE_MODAL' }));
    header.append(title, closeBtn);

    const tabBar = document.createElement('div');
    tabBar.className = 'modal-tabs';
    (['stations', 'decor', 'pets'] as ShopTab[]).forEach((tab) => {
      const btn = document.createElement('button');
      btn.className = 'modal-tab';
      btn.textContent = tab === 'stations' ? 'Stations' : tab === 'decor' ? 'Decor' : 'Mascots';
      btn.addEventListener('click', () => {
        this.activeTab = tab;
        this.lastKey = '';
        if (this.lastState) this.render(this.lastState);
      });
      this.tabs.set(tab, btn);
      tabBar.appendChild(btn);
    });

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    card.append(header, tabBar, this.bodyEl);
    this.backdrop.appendChild(card);
    root.appendChild(this.backdrop);
  }

  render(state: GameState): void {
    this.lastState = state;
    if (state.activeModal !== 'shop') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');
    for (const [tab, btn] of this.tabs) {
      btn.classList.toggle('is-active', tab === this.activeTab);
    }

    const key = `${this.activeTab}|${state.level}|${state.coins}|${state.jade}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    if (this.activeTab === 'stations') {
      const ids: StationBuyId[] = ['planter', 'kettle', 'display_table'];
      for (const id of ids) {
        const info = STATION_PRICES[id];
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgStation(id, 34)}</div>
            <div>
              <div class="item-title">${info.name}</div>
              <div class="item-meta">${svgStar(13)} +${info.repBonus} Rep</div>
            </div>
          </div>
          <div class="item-desc">Place anywhere on an open floor tile.</div>
        `;
        const btn = document.createElement('button');
        btn.className = 'ui-btn ui-btn-primary';
        btn.innerHTML = `Buy ${svgCoin(15)} ${info.coins}`;
        btn.disabled = state.coins < info.coins;
        btn.addEventListener('click', () => this.onAction({ type: 'BUY_STATION', stationType: id }));
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else if (this.activeTab === 'decor') {
      for (const d of DECOR_LIST) {
        const locked = state.level < d.unlockLevel;
        const canAfford = d.currency === 'coins' ? state.coins >= d.cost : state.jade >= d.cost;
        const card = document.createElement('div');
        card.className = `item-card${locked ? ' is-locked' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgDecor(d.id, 32)}</div>
            <div>
              <div class="item-title">${d.name}</div>
              <div class="item-meta">${svgStar(13)} +${d.reputationBonus} Rep</div>
            </div>
          </div>
          <div class="item-desc">${d.description}</div>
        `;
        const btn = document.createElement('button');
        btn.className = `ui-btn ${d.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary'}`;
        if (locked) {
          btn.textContent = `Unlocks Lv.${d.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.innerHTML = d.currency === 'jade' ? `Buy ${svgJade(15)} ${d.cost}` : `Buy ${svgCoin(15)} ${d.cost}`;
          btn.disabled = !canAfford;
          btn.addEventListener('click', () => this.onAction({ type: 'BUY_DECOR', decorId: d.id }));
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else {
      for (const p of PET_LIST) {
        const locked = state.level < p.unlockLevel;
        const canAfford = p.currency === 'coins' ? state.coins >= p.cost : state.jade >= p.cost;
        const dropText = p.jadeDrop > 0
          ? `${svgCoin(12)} ${p.coinDrop} ${svgJade(12)} ${p.jadeDrop}`
          : `${svgCoin(12)} ${p.coinDrop}`;
        const card = document.createElement('div');
        card.className = `item-card${locked ? ' is-locked' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgPet(p.id, 34)}</div>
            <div>
              <div class="item-title">${p.name}</div>
              <div class="item-meta">${svgStar(13)} +${p.reputationBonus} · ${dropText}</div>
            </div>
          </div>
          <div class="item-desc">${p.description}</div>
        `;
        const btn = document.createElement('button');
        btn.className = `ui-btn ${p.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-honey'}`;
        if (locked) {
          btn.textContent = `Unlocks Lv.${p.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.innerHTML = p.currency === 'jade' ? `Adopt ${svgJade(15)} ${p.cost}` : `Adopt ${svgCoin(15)} ${p.cost}`;
          btn.disabled = !canAfford;
          btn.addEventListener('click', () => this.onAction({ type: 'BUY_PET', petId: p.id }));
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
