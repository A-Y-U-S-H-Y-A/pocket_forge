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
import { getStationVariant, getStationVariants } from '../../data/stations';
import { formatDuration } from '../../core/id-gen';
import { getSurfaceList, getSurfacePreviewUrl } from '../../data/surfaces';
import { getSurfaceInventoryCount } from '../../systems/surfaces';
import { canExpandGrid, expansionCost } from '../../systems/economy';
import { svgClose, svgCoin, svgDecor, svgHerb, svgJade, svgPet, svgStar } from '../icons';

type ShopTab =
  | 'kettles'
  | 'tables'
  | 'plants'
  | 'ingredients'
  | 'floor-decor'
  | 'wall-decor'
  | 'pets'
  | 'floor-tiles'
  | 'wall-lines'
  | 'floor-edges'
  | 'expansion';

const SHOP_TABS: Array<{ id: ShopTab; label: string }> = [
  { id: 'kettles', label: 'Magic Kettles' },
  { id: 'tables', label: 'Display Tables' },
  { id: 'plants', label: 'Plants' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'floor-decor', label: 'Floor Decor' },
  { id: 'wall-decor', label: 'Wall Decor' },
  { id: 'pets', label: 'Mascots' },
  { id: 'floor-tiles', label: 'Floor Tiles' },
  { id: 'wall-lines', label: 'Wall Lines' },
  { id: 'floor-edges', label: 'Floor Edges' },
  { id: 'expansion', label: 'Expansion' },
];

const buyLabel = (currency: 'coins' | 'jade', cost: number): string =>
  currency === 'jade' ? `Buy for ${svgJade(15)} ${cost} jade` : `Buy for ${svgCoin(15)} ${cost} coins`;

export class ShopModalView {
  private backdrop: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private tabs: Map<ShopTab, HTMLButtonElement> = new Map();
  private onAction: (action: UIAction) => void;
  private activeTab: ShopTab = 'kettles';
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
    card.className = 'modal-card shop-card';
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
    for (const tab of SHOP_TABS) {
      const btn = document.createElement('button');
      btn.className = 'modal-tab';
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.activeTab = tab.id;
        this.lastKey = '';
        if (this.lastState) this.render(this.lastState);
      });
      this.tabs.set(tab.id, btn);
      tabBar.appendChild(btn);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    card.append(header, this.bodyEl, tabBar);
    this.backdrop.appendChild(card);
    root.appendChild(this.backdrop);
  }

  // Front: name + ⓘ row, large art. Back (flip): name + ⓘ row, description/info.
  // Below the flip: owned count, then a single Buy (if none owned) or Place button.
  private makeItemCard(opts: {
    name: string;
    artHtml: string;
    infoHtml: string;
    ownedCount: number;
    ownedLabel: string;
    locked: boolean;
    actionLabelHtml: string;
    actionDisabled: boolean;
    actionClass: string;
    onActionButton: () => void;
  }): HTMLDivElement {
    const card = document.createElement('div');
    card.className = `item-card shop-item${opts.locked ? ' is-locked' : ''}`;

    const infoBtns: HTMLButtonElement[] = [];
    const makeTopRow = (): HTMLDivElement => {
      const row = document.createElement('div');
      row.className = 'item-top-row';
      const title = document.createElement('div');
      title.className = 'item-title';
      title.textContent = opts.name;
      const infoBtn = document.createElement('button');
      infoBtn.className = 'item-info-btn';
      infoBtn.type = 'button';
      infoBtn.textContent = 'i';
      infoBtn.title = `About ${opts.name}`;
      infoBtn.setAttribute('aria-label', `About ${opts.name}`);
      infoBtn.setAttribute('aria-expanded', 'false');
      infoBtn.addEventListener('click', () => {
        const flipped = card.classList.toggle('is-flipped');
        for (const b of infoBtns) b.setAttribute('aria-expanded', String(flipped));
      });
      infoBtns.push(infoBtn);
      row.append(title, infoBtn);
      return row;
    };

    const flipInner = document.createElement('div');
    flipInner.className = 'flip-inner';

    const front = document.createElement('div');
    front.className = 'flip-face flip-front';
    const art = document.createElement('div');
    art.className = 'item-art';
    art.innerHTML = opts.artHtml;
    front.append(makeTopRow(), art);

    const back = document.createElement('div');
    back.className = 'flip-face flip-back';
    const info = document.createElement('div');
    info.className = 'item-info';
    info.innerHTML = opts.infoHtml;
    back.append(makeTopRow(), info);

    flipInner.append(front, back);

    const ownedRow = document.createElement('div');
    ownedRow.className = 'item-owned-row';
    ownedRow.textContent = `${opts.ownedLabel} ×${opts.ownedCount}`;

    const btn = document.createElement('button');
    btn.className = `ui-btn ${opts.actionClass}`;
    btn.innerHTML = opts.actionLabelHtml;
    btn.disabled = opts.actionDisabled;
    btn.addEventListener('click', opts.onActionButton);

    card.append(flipInner, ownedRow, btn);
    return card;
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

    const key = `${this.activeTab}|${state.level}|${state.coins}|${state.jade}|${state.stations.map((s) => s.id).join(',')}|${state.pets.map((p) => p.id).join(',')}|${JSON.stringify(state.herbs)}|${JSON.stringify(state.floorInventory)}|${JSON.stringify(state.wallInventory)}|${JSON.stringify(state.edgeInventory)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    if (this.activeTab === 'kettles' || this.activeTab === 'tables') {
      const stationType = this.activeTab === 'kettles' ? 'kettle' : 'display_table';
      for (const v of getStationVariants(stationType)) {
        const placed = state.stations.filter(
          (s) => s.type === stationType && getStationVariant(stationType, s.variant).id === v.id,
        );
        const owned = placed.length;
        const locked = state.level < v.unlockLevel && owned === 0;
        const canAfford = v.currency === 'coins' ? state.coins >= v.cost : state.jade >= v.cost;
        grid.appendChild(
          this.makeItemCard({
            name: v.name,
            artHtml: `<div class="item-art-img" style="background-image:url('${v.textureUrl}')"></div>`,
            infoHtml: `
              <div class="item-desc">${v.description}</div>
              <div class="item-meta">${svgStar(13)} +${v.reputationBonus} Rep</div>
            `,
            ownedCount: owned,
            ownedLabel: 'Owned',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${v.unlockLevel}` : buyLabel(v.currency, v.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: v.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'START_MOVE_STATION', stationId: placed[0].id })
                : this.onAction({ type: 'BUY_STATION', stationType, variant: v.id }),
          }),
        );
      }
    } else if (this.activeTab === 'plants') {
      for (const ing of INGREDIENT_LIST) {
        const placed = state.stations.filter(
          (s) => s.type === 'planter' && s.planter?.ingredientId === ing.id,
        );
        const owned = placed.length;
        const locked = state.level < ing.unlockLevel && owned === 0;
        const canAfford = state.coins >= ing.plantCost;
        grid.appendChild(
          this.makeItemCard({
            name: ing.name,
            artHtml: svgHerb(ing.id, 88),
            infoHtml: `
              <div class="item-desc">One-time purchase. Regrows after each harvest (does not stack).</div>
              <div class="item-meta">+${ing.harvestYield} every ${formatDuration(ing.growSeconds)}</div>
            `,
            ownedCount: owned,
            ownedLabel: 'Owned',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${ing.unlockLevel}` : buyLabel('coins', ing.plantCost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'START_MOVE_STATION', stationId: placed[0].id })
                : this.onAction({ type: 'BUY_PLANT', ingredientId: ing.id }),
          }),
        );
      }
    } else if (this.activeTab === 'ingredients') {
      for (const ing of INGREDIENT_LIST) {
        const stock = state.herbs[ing.id] ?? 0;
        const planters = state.stations.filter(
          (s) => s.type === 'planter' && s.planter?.ingredientId === ing.id,
        ).length;
        const locked = state.level < ing.unlockLevel;
        const canAfford = state.coins >= ing.seedCost;
        grid.appendChild(
          this.makeItemCard({
            name: ing.name,
            artHtml: svgHerb(ing.id, 88),
            infoHtml: `
              <div class="item-desc">${ing.description}</div>
              <div class="item-meta">+${ing.harvestYield} every ${formatDuration(ing.growSeconds)} · Planters ×${planters}</div>
            `,
            ownedCount: stock,
            ownedLabel: 'Stock',
            locked,
            actionLabelHtml: locked ? `Unlocks Lv.${ing.unlockLevel}` : buyLabel('coins', ing.seedCost),
            actionDisabled: locked || !canAfford,
            actionClass: 'ui-btn-primary',
            onActionButton: () => this.onAction({ type: 'BUY_INGREDIENT', ingredientId: ing.id }),
          }),
        );
      }
    } else if (this.activeTab === 'floor-decor' || this.activeTab === 'wall-decor') {
      const isWall = this.activeTab === 'wall-decor';
      const items = isWall
        ? DECOR_LIST.filter((d) => d.mount === 'wall')
        : DECOR_LIST.filter((d) => d.mount !== 'wall');
      for (const d of items) {
        const placed = state.stations.filter((s) => s.type === 'decor' && s.decorId === d.id);
        const owned = placed.length;
        const locked = state.level < d.unlockLevel && owned === 0;
        const canAfford = d.currency === 'coins' ? state.coins >= d.cost : state.jade >= d.cost;
        grid.appendChild(
          this.makeItemCard({
            name: d.name,
            artHtml: svgDecor(d.id, 88),
            infoHtml: `
              <div class="item-desc">${d.description}</div>
              <div class="item-meta">${svgStar(13)} +${d.reputationBonus} Rep${isWall ? ' · Occupies wall & floor below' : ''}</div>
            `,
            ownedCount: owned,
            ownedLabel: 'Owned',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${d.unlockLevel}` : buyLabel(d.currency, d.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: d.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'START_MOVE_STATION', stationId: placed[0].id })
                : this.onAction({ type: 'BUY_DECOR', decorId: d.id }),
          }),
        );
      }
    } else if (this.activeTab === 'pets') {
      for (const p of PET_LIST) {
        const placed = state.pets.filter((e) => e.petId === p.id);
        const owned = placed.length;
        const locked = state.level < p.unlockLevel && owned === 0;
        const canAfford = p.currency === 'coins' ? state.coins >= p.cost : state.jade >= p.cost;
        const dropText = p.jadeDrop > 0
          ? `${svgCoin(12)} ${p.coinDrop} ${svgJade(12)} ${p.jadeDrop}`
          : `${svgCoin(12)} ${p.coinDrop}`;
        grid.appendChild(
          this.makeItemCard({
            name: p.name,
            artHtml: svgPet(p.id, 88),
            infoHtml: `
              <div class="item-desc">${p.description}</div>
              <div class="item-meta">${svgStar(13)} +${p.reputationBonus} · ${dropText}</div>
            `,
            ownedCount: owned,
            ownedLabel: 'Owned',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${p.unlockLevel}` : buyLabel(p.currency, p.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: p.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'START_MOVE_PET', petId: placed[0].id })
                : this.onAction({ type: 'BUY_PET', petId: p.id }),
          }),
        );
      }
    } else if (this.activeTab === 'floor-tiles' || this.activeTab === 'wall-lines' || this.activeTab === 'floor-edges') {
      const sec: { slot: RoomSurfaceSlot; perLabel: string } = this.activeTab === 'floor-tiles'
        ? { slot: 'floor', perLabel: 'Per tile' }
        : this.activeTab === 'wall-lines'
          ? { slot: 'wall', perLabel: 'Per segment' }
          : { slot: 'edge', perLabel: 'Per strip' };
      for (const s of getSurfaceList(sec.slot)) {
        const stock = getSurfaceInventoryCount(state, sec.slot, s.id);
        const locked = state.level < s.unlockLevel && stock === 0;
        const canAfford = s.currency === 'coins' ? state.coins >= s.cost : state.jade >= s.cost;
        const previewUrl = getSurfacePreviewUrl(s);
        grid.appendChild(
          this.makeItemCard({
            name: s.name,
            artHtml: `<div class="item-art-img surface-swatch" style="background-image:url('${previewUrl}')"></div>`,
            infoHtml: `
              <div class="item-desc">${s.description}</div>
              <div class="item-meta">${svgStar(13)} +${s.reputationBonus} Rep · ${sec.perLabel}</div>
            `,
            ownedCount: stock,
            ownedLabel: 'In bag',
            locked,
            actionLabelHtml:
              stock > 0 ? 'Place' : locked ? `Unlocks Lv.${s.unlockLevel}` : buyLabel(s.currency, s.cost),
            actionDisabled: stock === 0 && (locked || !canAfford),
            actionClass: s.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              stock > 0
                ? this.onAction({ type: 'START_PAINT_SURFACE', slot: sec.slot, styleId: s.id })
                : this.onAction({ type: 'BUY_SURFACE_UNIT', slot: sec.slot, styleId: s.id, count: 1 }),
          }),
        );
      }
    } else if (this.activeTab === 'expansion') {
      const cost = expansionCost(this.lastState);
      const canExpand = canExpandGrid(this.lastState);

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
