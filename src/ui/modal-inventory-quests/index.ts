import type { RoomSurfaceSlot } from '../../contracts/ids';
import type { GameState, UIAction } from '../../contracts/types';
import { INGREDIENT_LIST } from '../../data/ingredients';
import { getQuestByIndex } from '../../data/quests';
import { getSurfaceList, getSurfacePreviewUrl } from '../../data/surfaces';
import { getTea } from '../../data/teas';
import { getSurfaceInventoryCount } from '../../systems/surfaces';
import { svgClose, svgCoin, svgGrandmaPortrait, svgHerb, svgJade, svgStar, svgTeaCup } from '../icons';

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
    const mode = state.activeModal;
    if (mode !== 'inventory' && mode !== 'quests') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');

    const totalCups = state.teaInventory.reduce((sum, c) => sum + (c.quantity ?? 1), 0);
    const key = `${mode}|${state.level}|${totalCups}|${state.teaInventory.length}|${state.customers.length}|${state.selected.id}|${state.quest.currentIndex}|${state.quest.progress}|${JSON.stringify(state.floorInventory)}|${JSON.stringify(state.wallInventory)}|${JSON.stringify(state.edgeInventory)}|${JSON.stringify(state.herbs)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.bodyEl.innerHTML = '';
    if (mode === 'inventory') {
      this.titleEl.textContent = 'Tea Pantry & Cups';
      const cupLabel = document.createElement('div');
      cupLabel.className = 'section-label';
      cupLabel.textContent = `Brewed Tea Cups (${totalCups})`;
      this.bodyEl.appendChild(cupLabel);

      if (state.teaInventory.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'item-desc';
        empty.textContent = 'No brewed cups yet — tap a kettle to brew tea.';
        this.bodyEl.appendChild(empty);
      } else {
        const openTable = state.stations.find(
          (s) => s.type === 'display_table' && s.display && s.display.slots.length < s.display.maxSlots,
        );
        const selectedGuest = state.selected.kind === 'customer'
          ? state.customers.find((c) => c.id === state.selected.id && (c.phase === 'browsing' || c.phase === 'waiting_order'))
          : undefined;
        const guest = selectedGuest ?? state.customers.find((c) => c.phase === 'browsing' || c.phase === 'waiting_order');
        const cupGrid = document.createElement('div');
        cupGrid.className = 'card-grid';
        for (const cup of state.teaInventory) {
          const tea = getTea(cup.teaId);
          const qty = cup.quantity ?? 1;
          const qText = cup.quality === 'perfect' ? 'Perfect!' : cup.quality === 'good' ? 'Good' : 'Fresh';
          const unitSell = Math.round(tea.sellPrice * cup.sellMultiplier);
          const card = document.createElement('div');
          card.className = 'item-card';
          card.innerHTML = `
            <div class="item-head">
              <div class="item-swatch">${svgTeaCup(cup.teaId, 34)}</div>
              <div>
                <div class="item-title">${tea.name} ×${qty}</div>
                <div class="item-meta">${qText} · ${unitSell}c ea · ${tea.effectLabel}</div>
              </div>
            </div>
          `;
          if (openTable) {
            const b = document.createElement('button');
            b.className = 'ui-btn ui-btn-primary';
            b.textContent = 'Display on Table';
            b.addEventListener('click', () => this.onAction({ type: 'STOCK_DISPLAY', stationId: openTable.id, cupUid: cup.uid }));
            card.appendChild(b);
          }
          if (guest) {
            const b2 = document.createElement('button');
            b2.className = 'ui-btn ui-btn-sakura';
            b2.textContent = 'Serve Guest';
            b2.addEventListener('click', () => this.onAction({ type: 'APPLY_TEA_TO_CUSTOMER', customerId: guest.id, cupUid: cup.uid }));
            card.appendChild(b2);
          }
          cupGrid.appendChild(card);
        }
        this.bodyEl.appendChild(cupGrid);
      }

      const herbLabel = document.createElement('div');
      herbLabel.className = 'section-label';
      herbLabel.textContent = 'Harvested Herbs';
      this.bodyEl.appendChild(herbLabel);
      const herbGrid = document.createElement('div');
      herbGrid.className = 'card-grid';
      for (const ing of INGREDIENT_LIST) {
        const c = document.createElement('div');
        c.className = 'item-card';
        c.innerHTML = `<div class="item-head"><div class="item-swatch">${svgHerb(ing.id, 34)}</div><div><div class="item-title">${ing.name}</div><div class="item-meta">Stock: ${state.herbs[ing.id] ?? 0}</div></div></div>`;
        herbGrid.appendChild(c);
      }
      this.bodyEl.appendChild(herbGrid);

      const surfaceLabel = document.createElement('div');
      surfaceLabel.className = 'section-label';
      surfaceLabel.textContent = 'Room Surfaces (In Inventory)';
      this.bodyEl.appendChild(surfaceLabel);

      const slots: Array<{ slot: RoomSurfaceSlot; label: string }> = [
        { slot: 'floor', label: 'Floor Tile' },
        { slot: 'wall', label: 'Wall Line' },
        { slot: 'edge', label: 'Floor Edge' },
      ];
      const surfaceGrid = document.createElement('div');
      surfaceGrid.className = 'card-grid';
      let anySurface = false;
      for (const sInfo of slots) {
        for (const def of getSurfaceList(sInfo.slot)) {
          const count = getSurfaceInventoryCount(state, sInfo.slot, def.id);
          if (count <= 0) continue;
          anySurface = true;
          const previewUrl = getSurfacePreviewUrl(def);
          const card = document.createElement('div');
          card.className = 'item-card';
          card.innerHTML = `
            <div class="item-head">
              <div class="item-swatch surface-swatch" style="background-image:url('${previewUrl}')"></div>
              <div>
                <div class="item-title">${def.name}</div>
                <div class="item-meta">${sInfo.label} · Stock: ×${count}</div>
              </div>
            </div>
          `;
          const btn = document.createElement('button');
          btn.className = 'ui-btn ui-btn-primary';
          btn.textContent = 'Paint';
          btn.addEventListener('click', () => this.onAction({ type: 'START_PAINT_SURFACE', slot: sInfo.slot, styleId: def.id }));
          card.appendChild(btn);
          surfaceGrid.appendChild(card);
        }
      }
      if (!anySurface) {
        const empty = document.createElement('div');
        empty.className = 'item-desc';
        empty.textContent = 'No spare tiles or wall lines yet — replaced pieces automatically return here!';
        this.bodyEl.appendChild(empty);
      } else {
        this.bodyEl.appendChild(surfaceGrid);
      }
    } else {
      this.titleEl.textContent = 'Grandma Willow';
      const q = state.quest.completedAll ? null : getQuestByIndex(state.quest.currentIndex);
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
      this.bodyEl.appendChild(box);
    }
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
