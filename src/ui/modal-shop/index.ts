import {
  EXPANSION_HEIGHT_INCREMENT,
  EXPANSION_UNLOCK_LEVEL,
  EXPANSION_WIDTH_INCREMENT,
} from '../../contracts/constants';
import type { RoomSurfaceSlot } from '../../contracts/ids';
import type { GameState, UIAction } from '../../contracts/types';
import { DECOR_LIST } from '../../data/decor';
import { INGREDIENT_LIST } from '../../data/ingredients';
import { PET_LIST } from '../../data/pets';
import { getStationVariants } from '../../data/stations';
import { formatDuration } from '../../core/id-gen';
import { getSurfaceList, getSurfacePreviewUrl } from '../../data/surfaces';
import { getSurfaceInventoryCount } from '../../systems/surfaces';
import { canExpandGrid, expansionCost } from '../../systems/economy';
import { svgClose, svgCoin, svgDecor, svgHerb, svgJade, svgPet, svgStar } from '../icons';

type ShopTab = 'stations' | 'plants' | 'decor' | 'pets' | 'surfaces' | 'expansion';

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
    (['stations', 'plants', 'decor', 'pets', 'surfaces', 'expansion'] as ShopTab[]).forEach((tab) => {
      const btn = document.createElement('button');
      btn.className = 'modal-tab';
      btn.textContent = tab === 'stations'
        ? 'Stations'
        : tab === 'plants'
          ? 'Plants'
          : tab === 'decor'
            ? 'Decor'
            : tab === 'pets'
              ? 'Mascots'
              : tab === 'surfaces'
                ? 'Surfaces'
                : 'Expansion';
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

    const key = `${this.activeTab}|${state.level}|${state.coins}|${state.jade}|${JSON.stringify(state.floorInventory)}|${JSON.stringify(state.wallInventory)}|${JSON.stringify(state.edgeInventory)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    if (this.activeTab === 'stations') {
      const sections: Array<{ type: 'kettle' | 'display_table'; label: string }> = [
        { type: 'kettle', label: 'Magic Kettles' },
        { type: 'display_table', label: 'Display Tables' },
      ];
      for (const sec of sections) {
        const heading = document.createElement('div');
        heading.className = 'section-label';
        heading.textContent = sec.label;
        this.bodyEl.appendChild(heading);

        const secGrid = document.createElement('div');
        secGrid.className = 'card-grid';
        for (const v of getStationVariants(sec.type)) {
          const locked = state.level < v.unlockLevel;
          const canAfford = v.currency === 'coins' ? state.coins >= v.cost : state.jade >= v.cost;
          const card = document.createElement('div');
          card.className = `item-card${locked ? ' is-locked' : ''}`;
          card.innerHTML = `
            <div class="item-head">
              <div class="item-swatch surface-swatch" style="background-image:url('${v.textureUrl}');background-size:contain;"></div>
              <div>
                <div class="item-title">${v.name}</div>
                <div class="item-meta">${svgStar(13)} +${v.reputationBonus} Rep</div>
              </div>
            </div>
            <div class="item-desc">${v.description}</div>
          `;
          const btn = document.createElement('button');
          btn.className = `ui-btn ${v.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary'}`;
          if (locked) {
            btn.textContent = `Unlocks Lv.${v.unlockLevel}`;
            btn.disabled = true;
          } else {
            btn.innerHTML = v.currency === 'jade' ? `Buy ${svgJade(15)} ${v.cost}` : `Buy ${svgCoin(15)} ${v.cost}`;
            btn.disabled = !canAfford;
            btn.addEventListener('click', () => this.onAction({ type: 'BUY_STATION', stationType: sec.type, variant: v.id }));
          }
          card.appendChild(btn);
          secGrid.appendChild(card);
        }
        this.bodyEl.appendChild(secGrid);
      }
      return;
    } else if (this.activeTab === 'plants') {
      for (const ing of INGREDIENT_LIST) {
        const locked = state.level < ing.unlockLevel;
        const canAfford = state.coins >= ing.plantCost;
        const card = document.createElement('div');
        card.className = `item-card${locked ? ' is-locked' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-swatch">${svgHerb(ing.id, 34)}</div>
            <div>
              <div class="item-title">${ing.name}</div>
              <div class="item-meta">+${ing.harvestYield} every ${formatDuration(ing.growSeconds)}</div>
            </div>
          </div>
          <div class="item-desc">One-time purchase. Regrows after each harvest (does not stack).</div>
        `;
        const btn = document.createElement('button');
        btn.className = 'ui-btn ui-btn-primary';
        if (locked) {
          btn.textContent = `Unlocks Lv.${ing.unlockLevel}`;
          btn.disabled = true;
        } else {
          btn.innerHTML = `Buy ${svgCoin(15)} ${ing.plantCost}`;
          btn.disabled = !canAfford;
          btn.addEventListener('click', () => this.onAction({ type: 'BUY_PLANT', ingredientId: ing.id }));
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else if (this.activeTab === 'decor') {
      const sections: Array<{ label: string; items: typeof DECOR_LIST }> = [
        { label: 'Floor Decor', items: DECOR_LIST.filter((d) => d.mount !== 'wall') },
        { label: 'Wall Decor (occupies wall & floor below)', items: DECOR_LIST.filter((d) => d.mount === 'wall') },
      ];
      for (const sec of sections) {
        const heading = document.createElement('div');
        heading.className = 'section-label';
        heading.textContent = sec.label;
        this.bodyEl.appendChild(heading);

        const secGrid = document.createElement('div');
        secGrid.className = 'card-grid';
        for (const d of sec.items) {
          const locked = state.level < d.unlockLevel;
          const canAfford = d.currency === 'coins' ? state.coins >= d.cost : state.jade >= d.cost;
          const card = document.createElement('div');
          card.className = `item-card${locked ? ' is-locked' : ''}`;
          const swatchHtml = `<div class="item-swatch">${svgDecor(d.id, 34)}</div>`;
          card.innerHTML = `
            <div class="item-head">
              ${swatchHtml}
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
          secGrid.appendChild(card);
        }
        this.bodyEl.appendChild(secGrid);
      }
      return;
    } else if (this.activeTab === 'pets') {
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
    } else if (this.activeTab === 'surfaces') {
      const sections: Array<{ slot: RoomSurfaceSlot; label: string; unitLabel: string }> = [
        { slot: 'floor', label: 'Floor Tiles (per tile)', unitLabel: 'tile' },
        { slot: 'wall', label: 'Wall Lines (per segment)', unitLabel: 'line' },
        { slot: 'edge', label: 'Floor Edges (per strip)', unitLabel: 'edge' },
      ];
      for (const sec of sections) {
        const heading = document.createElement('div');
        heading.className = 'section-label';
        heading.textContent = sec.label;
        this.bodyEl.appendChild(heading);

        const secGrid = document.createElement('div');
        secGrid.className = 'card-grid';
        for (const s of getSurfaceList(sec.slot)) {
          const stock = getSurfaceInventoryCount(state, sec.slot, s.id);
          const locked = state.level < s.unlockLevel && stock === 0;
          const canAfford = s.currency === 'coins' ? state.coins >= s.cost : state.jade >= s.cost;
          const previewUrl = getSurfacePreviewUrl(s);

          const card = document.createElement('div');
          card.className = `item-card${locked ? ' is-locked' : ''}`;
          card.innerHTML = `
            <div class="item-head">
              <div class="item-swatch surface-swatch" style="background-image:url('${previewUrl}')"></div>
              <div>
                <div class="item-title">${s.name}</div>
                <div class="item-meta">${svgStar(13)} +${s.reputationBonus} Rep${stock > 0 ? ` · Stock: ×${stock}` : ''}</div>
              </div>
            </div>
            <div class="item-desc">${s.description}</div>
          `;
          if (locked) {
            const btn = document.createElement('button');
            btn.className = 'ui-btn';
            btn.textContent = `Unlocks Lv.${s.unlockLevel}`;
            btn.disabled = true;
            card.appendChild(btn);
          } else {
            const paintBtn = document.createElement('button');
            paintBtn.className = 'ui-btn ui-btn-primary';
            paintBtn.textContent = stock > 0 ? `Paint (×${stock} in bag)` : `Paint ${sec.unitLabel} (${s.cost} ${s.currency})`;
            paintBtn.disabled = stock === 0 && !canAfford;
            paintBtn.addEventListener('click', () => this.onAction({ type: 'START_PAINT_SURFACE', slot: sec.slot, styleId: s.id }));
            card.appendChild(paintBtn);

            const buyBtn = document.createElement('button');
            buyBtn.className = `ui-btn ${s.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-honey'}`;
            buyBtn.innerHTML = s.currency === 'jade'
              ? `Buy 1 ${svgJade(14)} ${s.cost}`
              : `Buy 1 ${svgCoin(14)} ${s.cost}`;
            buyBtn.disabled = !canAfford;
            buyBtn.addEventListener('click', () => this.onAction({ type: 'BUY_SURFACE_UNIT', slot: sec.slot, styleId: s.id, count: 1 }));
            card.appendChild(buyBtn);
          }
          secGrid.appendChild(card);
        }
        this.bodyEl.appendChild(secGrid);
      }
      return;
    } else if (this.activeTab === 'expansion') {
      const cost = expansionCost(this.lastState);
      const canExpand = canExpandGrid(this.lastState);
      const heading = document.createElement('div');
      heading.className = 'section-label';
      heading.textContent = 'Shop Expansion';
      this.bodyEl.appendChild(heading);

      const info = document.createElement('div');
      info.className = 'item-card';
      info.innerHTML = `
        <div class="item-head">
          <div>
            <div class="item-title">Enlarge Shop</div>
            <div class="item-meta">Adds ${EXPANSION_WIDTH_INCREMENT}x${EXPANSION_HEIGHT_INCREMENT} tiles</div>
          </div>
        </div>
        <div class="item-desc">Expand your shop floor, walls, and edges. More room for stations, decor, and guests.</div>
      `;
      this.bodyEl.appendChild(info);

      const costRow = document.createElement('div');
      costRow.className = 'item-card';
      costRow.innerHTML = `
        <div class="item-head">
          <div>
            <div class="item-title">Cost</div>
            <div class="item-meta">${svgCoin(14)} ${cost.coins}  ${svgJade(14)} ${cost.jade}</div>
          </div>
        </div>
      `;
      this.bodyEl.appendChild(costRow);

      const btn = document.createElement('button');
      btn.className = `ui-btn ui-btn-primary`;
      btn.textContent = canExpand ? `Expand Shop (Lv.${EXPANSION_UNLOCK_LEVEL}+)` : 'Maxed out or locked';
      btn.disabled = !canExpand;
      btn.addEventListener('click', () => this.onAction({ type: 'EXPAND_GRID' }));
      this.bodyEl.appendChild(btn);

      if (!canExpand) {
        const hint = document.createElement('div');
        hint.className = 'item-card';
        if (this.lastState.level < EXPANSION_UNLOCK_LEVEL) {
          hint.textContent = `Unlocks at Level ${EXPANSION_UNLOCK_LEVEL}`;
        } else {
          hint.textContent = 'Shop is at maximum size.';
        }
        hint.style.opacity = '0.7';
        hint.style.fontStyle = 'italic';
        this.bodyEl.appendChild(hint);
      }
      return;
    }

    this.bodyEl.appendChild(grid);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
