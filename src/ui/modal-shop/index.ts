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
import { getSurfaceList, getSurfacePreviewUrl } from '../../data/surfaces';
import { getSurfaceInventoryCount } from '../../systems/surfaces';
import {
  canExpandGrid,
  expansionCost,
  getDecorInventoryCount,
  getPlantInventoryCount,
  getStationInventoryCount,
} from '../../systems/economy';
import { getPetInventoryCount } from '../../systems/pets';
import { svgClose, svgCoin, svgDecor, svgHerb, svgJade, svgPet } from '../icons';
import { animationPreviewProps, attachDragScroll, createFlipCard } from '../flip-card';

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
  | 'inventory'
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
  { id: 'inventory', label: 'Inventory' },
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
    this.backdrop.className = 'modal-backdrop shop-modal-backdrop hidden';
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
        this.bodyEl.scrollTop = 0;
        if (this.lastState) this.render(this.lastState);
      });
      this.tabs.set(tab.id, btn);
      tabBar.appendChild(btn);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    attachDragScroll(this.bodyEl, 'x');
    attachDragScroll(tabBar, 'x');
    card.append(header, this.bodyEl, tabBar);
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

    const key = `${this.activeTab}|${state.level}|${state.coins}|${state.jade}|${JSON.stringify(state.stationInventory)}|${JSON.stringify(state.decorInventory)}|${JSON.stringify(state.plantInventory)}|${JSON.stringify(state.petInventory)}|${JSON.stringify(state.herbs)}|${JSON.stringify(state.floorInventory)}|${JSON.stringify(state.wallInventory)}|${JSON.stringify(state.edgeInventory)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid';

    if (this.activeTab === 'kettles' || this.activeTab === 'tables') {
      const stationType = this.activeTab === 'kettles' ? 'kettle' : 'display_table';
      for (const v of getStationVariants(stationType)) {
        const owned = getStationInventoryCount(state, stationType, v.id);
        const locked = state.level < v.unlockLevel && owned === 0;
        const canAfford = v.currency === 'coins' ? state.coins >= v.cost : state.jade >= v.cost;
        const bonusNote =
          stationType === 'kettle'
            ? (v.yieldMultiplier ?? 1) > 1
              ? `+${Math.round((v.yieldMultiplier! - 1) * 100)}% brew yield · +${v.reputationBonus} Rep`
              : `Standard brew yield · +${v.reputationBonus} Rep`
            : `1 batch per table · +${v.reputationBonus} Rep`;
        grid.appendChild(
          createFlipCard({
            name: v.name,
            artHtml: `<div class="item-art-img" style="background-image:url('${v.textureUrl}')"></div>`,
            ...animationPreviewProps(v.animation),
            description: `${v.description} (${bonusNote})`,
            ownedText: locked
              ? `Unlocks At Lvl. ${v.unlockLevel}\n${bonusNote}`
              : `You Own: ×${owned}\n${bonusNote}`,
            ribbon: owned > 0 ? 'Owned' : stationType === 'kettle' ? 'Magic' : 'Display',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${v.unlockLevel}` : buyLabel(v.currency, v.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: v.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'PLACE_STATION', stationType, variant: v.id })
                : this.onAction({ type: 'BUY_STATION', stationType, variant: v.id }),
            secondaryAction:
              owned > 0
                ? {
                    labelHtml: buyLabel(v.currency, v.cost),
                    disabled: !canAfford,
                    className: v.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
                    onActionButton: () => this.onAction({ type: 'BUY_STATION', stationType, variant: v.id }),
                  }
                : undefined,
          }),
        );
      }
    } else if (this.activeTab === 'plants') {
      for (const ing of INGREDIENT_LIST) {
        // Clone data marks plant-less ingredients (Enchanted Amulet: no
        // harvestable plant in the IPA) with plantName: null — skip only
        // those. The default data has no plantName fields at all; every
        // ingredient is a plant there (as in older commits, listed by name).
        if ((ing.plantName as string | null | undefined) === null) continue;
        const owned = getPlantInventoryCount(state, ing.id);
        const locked = state.level < ing.unlockLevel && owned === 0;
        const canAfford = state.coins >= ing.plantCost;
        grid.appendChild(
          createFlipCard({
            name: ing.plantName ?? ing.name,
            artHtml:
              ing.plantName && ing.textureUrl
                ? `<div class="item-art-img" style="background-image:url('${ing.textureUrl}')"></div>`
                : svgHerb(ing.id, 88),
            ...animationPreviewProps(ing.animation),
            description: 'One-time purchase. Regrows after each harvest (does not stack).',
            ownedText: locked ? `Unlocks At Lvl. ${ing.unlockLevel}` : `You Own: ×${owned}`,
            ribbon: owned > 0 ? 'Owned' : 'Garden',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${ing.unlockLevel}` : buyLabel('coins', ing.plantCost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'PLACE_PLANT', ingredientId: ing.id })
                : this.onAction({ type: 'BUY_PLANT', ingredientId: ing.id }),
            secondaryAction:
              owned > 0
                ? {
                    labelHtml: buyLabel('coins', ing.plantCost),
                    disabled: !canAfford,
                    className: 'ui-btn-primary',
                    onActionButton: () => this.onAction({ type: 'BUY_PLANT', ingredientId: ing.id }),
                  }
                : undefined,
          }),
        );
      }
    } else if (this.activeTab === 'ingredients') {
      for (const ing of INGREDIENT_LIST) {
        const stock = state.herbs[ing.id] ?? 0;
        const locked = state.level < ing.unlockLevel;
        const canAfford = state.coins >= ing.seedCost;
        grid.appendChild(
          createFlipCard({
            name: ing.name,
            artHtml: (ing.iconUrl ?? ing.textureUrl)
              ? `<div class="item-art-img" style="background-image:url('${ing.iconUrl ?? ing.textureUrl}')"></div>`
              : svgHerb(ing.id, 88),
            ...animationPreviewProps(ing.animation),
            description: ing.description,
            ownedText: locked ? `Unlocks At Lvl. ${ing.unlockLevel}` : `You Own: ×${stock}`,
            ribbon: stock > 0 ? 'Owned' : 'Fresh',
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
        const owned = getDecorInventoryCount(state, d.id);
        const locked = state.level < d.unlockLevel && owned === 0;
        const canAfford = d.currency === 'coins' ? state.coins >= d.cost : state.jade >= d.cost;
        grid.appendChild(
          createFlipCard({
            name: d.name,
            artHtml: svgDecor(d.id, 88),
            ...animationPreviewProps(d.animation),
            description: d.description,
            ownedText: locked ? `Unlocks At Lvl. ${d.unlockLevel}` : `You Own: ×${owned}`,
            ribbon: owned > 0 ? 'Owned' : 'Decor',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${d.unlockLevel}` : buyLabel(d.currency, d.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: d.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'PLACE_DECOR', decorId: d.id })
                : this.onAction({ type: 'BUY_DECOR', decorId: d.id }),
            secondaryAction:
              owned > 0
                ? {
                    labelHtml: buyLabel(d.currency, d.cost),
                    disabled: !canAfford,
                    className: d.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
                    onActionButton: () => this.onAction({ type: 'BUY_DECOR', decorId: d.id }),
                  }
                : undefined,
          }),
        );
      }
    } else if (this.activeTab === 'pets') {
      for (const p of PET_LIST) {
        const owned = getPetInventoryCount(state, p.id);
        const locked = state.level < p.unlockLevel && owned === 0;
        const canAfford = p.currency === 'coins' ? state.coins >= p.cost : state.jade >= p.cost;
        grid.appendChild(
          createFlipCard({
            name: p.name,
            artHtml: p.storeTextureUrl
              ? `<div class="item-art-img" style="background-image:url('${p.storeTextureUrl}')"></div>`
              : svgPet(p.id, 88),
            ...animationPreviewProps(p.animation),
            description: p.description,
            ownedText: locked ? `Unlocks At Lvl. ${p.unlockLevel}` : `You Own: ×${owned}`,
            ribbon: owned > 0 ? 'Owned' : 'Mascot',
            locked,
            actionLabelHtml:
              owned > 0 ? 'Place' : locked ? `Unlocks Lv.${p.unlockLevel}` : buyLabel(p.currency, p.cost),
            actionDisabled: owned === 0 && (locked || !canAfford),
            actionClass: p.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              owned > 0
                ? this.onAction({ type: 'PLACE_PET', petId: p.id })
                : this.onAction({ type: 'BUY_PET', petId: p.id }),
            secondaryAction:
              owned > 0
                ? {
                    labelHtml: buyLabel(p.currency, p.cost),
                    disabled: !canAfford,
                    className: p.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
                    onActionButton: () => this.onAction({ type: 'BUY_PET', petId: p.id }),
                  }
                : undefined,
          }),
        );
      }
    } else if (this.activeTab === 'floor-tiles' || this.activeTab === 'wall-lines' || this.activeTab === 'floor-edges') {
      const sec: { slot: RoomSurfaceSlot } = this.activeTab === 'floor-tiles'
        ? { slot: 'floor' }
        : this.activeTab === 'wall-lines'
          ? { slot: 'wall' }
          : { slot: 'edge' };
      for (const s of getSurfaceList(sec.slot)) {
        const stock = getSurfaceInventoryCount(state, sec.slot, s.id);
        const locked = state.level < s.unlockLevel && stock === 0;
        const canAfford = s.currency === 'coins' ? state.coins >= s.cost : state.jade >= s.cost;
        const previewUrl = getSurfacePreviewUrl(s);
        grid.appendChild(
          createFlipCard({
            name: s.name,
            artHtml: `<div class="item-art-img surface-swatch" style="background-image:url('${previewUrl}')"></div>`,
            description: s.description,
            ownedText: locked ? `Unlocks At Lvl. ${s.unlockLevel}` : `You Own: ×${stock}`,
            ribbon: stock > 0 ? 'Owned' : 'Surface',
            locked,
            actionLabelHtml:
              stock > 0 ? 'Place' : locked ? `Unlocks Lv.${s.unlockLevel}` : buyLabel(s.currency, s.cost),
            actionDisabled: stock === 0 && (locked || !canAfford),
            actionClass: s.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
            onActionButton: () =>
              stock > 0
                ? this.onAction({ type: 'START_PAINT_SURFACE', slot: sec.slot, styleId: s.id })
                : this.onAction({ type: 'BUY_SURFACE_UNIT', slot: sec.slot, styleId: s.id, count: 1 }),
            secondaryAction:
              stock > 0
                ? {
                    labelHtml: buyLabel(s.currency, s.cost),
                    disabled: !canAfford,
                    className: s.currency === 'jade' ? 'ui-btn-jade' : 'ui-btn-primary',
                    onActionButton: () =>
                      this.onAction({ type: 'BUY_SURFACE_UNIT', slot: sec.slot, styleId: s.id, count: 1 }),
                  }
                : undefined,
          }),
        );
      }
    } else if (this.activeTab === 'inventory') {
      // Everything bought but not yet placed, with a Place button each.
      let ownedTotal = 0;
      for (const stationType of ['kettle', 'display_table'] as const) {
        for (const v of getStationVariants(stationType)) {
          const owned = getStationInventoryCount(state, stationType, v.id);
          if (owned <= 0) continue;
          ownedTotal += owned;
          grid.appendChild(
            createFlipCard({
              name: v.name,
              artHtml: `<div class="item-art-img" style="background-image:url('${v.textureUrl}')"></div>`,
            ...animationPreviewProps(v.animation),
              description: v.description,
              ownedText: `In Inventory: ×${owned}`,
              ribbon: stationType === 'kettle' ? 'Kettle' : 'Table',
              locked: false,
              actionLabelHtml: 'Place',
              actionDisabled: false,
              actionClass: 'ui-btn-primary',
              onActionButton: () => this.onAction({ type: 'PLACE_STATION', stationType, variant: v.id }),
            }),
          );
        }
      }
      for (const ing of INGREDIENT_LIST) {
        const owned = getPlantInventoryCount(state, ing.id);
        if (owned <= 0) continue;
        ownedTotal += owned;
        grid.appendChild(
          createFlipCard({
            name: ing.plantName ?? ing.name,
            artHtml:
              ing.plantName && ing.textureUrl
                ? `<div class="item-art-img" style="background-image:url('${ing.textureUrl}')"></div>`
                : svgHerb(ing.id, 88),
            ...animationPreviewProps(ing.animation),
            description: 'One-time purchase. Regrows after each harvest (does not stack).',
            ownedText: `In Inventory: ×${owned}`,
            ribbon: 'Plant',
            locked: false,
            actionLabelHtml: 'Place',
            actionDisabled: false,
            actionClass: 'ui-btn-primary',
            onActionButton: () => this.onAction({ type: 'PLACE_PLANT', ingredientId: ing.id }),
          }),
        );
      }
      for (const d of DECOR_LIST) {
        const owned = getDecorInventoryCount(state, d.id);
        if (owned <= 0) continue;
        ownedTotal += owned;
        grid.appendChild(
          createFlipCard({
            name: d.name,
            artHtml: svgDecor(d.id, 88),
            ...animationPreviewProps(d.animation),
            description: d.description,
            ownedText: `In Inventory: ×${owned}`,
            ribbon: 'Decor',
            locked: false,
            actionLabelHtml: 'Place',
            actionDisabled: false,
            actionClass: 'ui-btn-primary',
            onActionButton: () => this.onAction({ type: 'PLACE_DECOR', decorId: d.id }),
          }),
        );
      }
      for (const p of PET_LIST) {
        const owned = getPetInventoryCount(state, p.id);
        if (owned <= 0) continue;
        ownedTotal += owned;
        grid.appendChild(
          createFlipCard({
            name: p.name,
            artHtml: p.storeTextureUrl
              ? `<div class="item-art-img" style="background-image:url('${p.storeTextureUrl}')"></div>`
              : svgPet(p.id, 88),
            ...animationPreviewProps(p.animation),
            description: p.description,
            ownedText: `In Inventory: ×${owned}`,
            ribbon: 'Mascot',
            locked: false,
            actionLabelHtml: 'Place',
            actionDisabled: false,
            actionClass: 'ui-btn-primary',
            onActionButton: () => this.onAction({ type: 'PLACE_PET', petId: p.id }),
          }),
        );
      }
      for (const slot of ['floor', 'wall', 'edge'] as RoomSurfaceSlot[]) {
        for (const s of getSurfaceList(slot)) {
          const stock = getSurfaceInventoryCount(state, slot, s.id);
          if (stock <= 0) continue;
          ownedTotal += stock;
          grid.appendChild(
            createFlipCard({
              name: s.name,
              artHtml: `<div class="item-art-img surface-swatch" style="background-image:url('${getSurfacePreviewUrl(s)}')"></div>`,
              description: s.description,
              ownedText: `In Inventory: ×${stock}`,
              ribbon: slot === 'floor' ? 'Floor' : slot === 'wall' ? 'Wall' : 'Edge',
              locked: false,
              actionLabelHtml: 'Paint',
              actionDisabled: false,
              actionClass: 'ui-btn-primary',
              onActionButton: () => this.onAction({ type: 'START_PAINT_SURFACE', slot, styleId: s.id }),
            }),
          );
        }
      }
      if (ownedTotal === 0) {
        const empty = document.createElement('div');
        empty.className = 'item-card';
        empty.style.flex = '1 1 auto';
        empty.innerHTML = `<div class="item-title">Nothing here yet</div><div class="item-desc">Buy something in the shop and it will wait here until you place it.</div>`;
        grid.appendChild(empty);
      }
    } else if (this.activeTab === 'expansion') {
      const cost = expansionCost(this.lastState);
      const canExpand = canExpandGrid(this.lastState);
      const wrap = document.createElement('div');
      wrap.className = 'expansion-scroll';
      this.bodyEl.appendChild(wrap);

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
      wrap.appendChild(info);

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
      wrap.appendChild(costRow);

      const btn = document.createElement('button');
      btn.className = `ui-btn ui-btn-primary`;
      btn.textContent = canExpand ? `Expand Shop (Lv.${EXPANSION_UNLOCK_LEVEL}+)` : 'Maxed out or locked';
      btn.disabled = !canExpand;
      btn.addEventListener('click', () => this.onAction({ type: 'EXPAND_GRID' }));
      wrap.appendChild(btn);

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
        wrap.appendChild(hint);
      }
      return;
    }

    this.bodyEl.appendChild(grid);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
