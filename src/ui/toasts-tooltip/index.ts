import {
  REGISTER_ENABLED,
  MIX_GAME_ENABLED,
  SPEEDUP_JADE_COST,
  SPOIL_DURATION_SEC,
  SPOIL_ENABLED,
  SPOIL_WARN_SEC,
  WATER_SPEED_MULTIPLIER,
  WATERING_ENABLED,
} from '../../contracts/constants';
import type { GameState, UIAction } from '../../contracts/types';
import { formatDuration } from '../../core/id-gen';
import { getCustomerDef } from '../../data/customers';
import { getDecor } from '../../data/decor';
import { getIngredient } from '../../data/ingredients';
import { getPet } from '../../data/pets';
import { getSurfaceDef } from '../../data/surfaces';
import { getTea } from '../../data/teas';
import { getBrewSpeedupCost, getSpoilSaveCost } from '../../systems/brewing';
import { getNextRegisterTier, getRegisterTier } from '../../systems/register';
import { getDisplayQuantity, getDisplayTeaId } from '../../systems/displays';
import { getSurfaceInventoryCount } from '../../systems/surfaces';
import { svgClose, svgJade, svgTeaCup } from '../icons';

export class ToastsTooltipView {
  private contextBar: HTMLDivElement;
  private hintBanner: HTMLDivElement;
  private toastStack: HTMLDivElement;
  private offlineBackdrop: HTMLDivElement;
  private offlineBody: HTMLDivElement;
  private onAction: (action: UIAction) => void;
  private lastHintKey = '';
  private lastCtxKey = '';
  private ctxLabelEl: HTMLSpanElement | null = null;

  constructor(root: HTMLElement, onAction: (action: UIAction) => void) {
    this.onAction = onAction;
    this.hintBanner = document.createElement('div');
    this.hintBanner.className = 'hint-banner hidden';
    this.contextBar = document.createElement('div');
    this.contextBar.className = 'context-bar hidden';
    this.toastStack = document.createElement('div');
    this.toastStack.className = 'toast-stack';

    this.offlineBackdrop = document.createElement('div');
    this.offlineBackdrop.className = 'modal-backdrop hidden';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxWidth = '400px';
    const head = document.createElement('div');
    head.className = 'modal-header';
    head.innerHTML = '<h2>Welcome Back!</h2>';
    this.offlineBody = document.createElement('div');
    this.offlineBody.className = 'modal-body';
    card.append(head, this.offlineBody);
    this.offlineBackdrop.appendChild(card);

    root.append(this.hintBanner, this.contextBar, this.toastStack, this.offlineBackdrop);
  }

  pushToast(text: string, tone: 'info' | 'good' | 'warn' | 'level' = 'info'): void {
    while (this.toastStack.children.length >= 4) {
      this.toastStack.firstChild?.remove();
    }
    const item = document.createElement('div');
    item.className = `toast-item ${tone}`;
    item.textContent = text;
    this.toastStack.appendChild(item);
    window.setTimeout(() => item.remove(), 3200);
  }

  private addBtn(labelHtml: string, cls: string, onClick: () => void, disabled = false): void {
    const b = document.createElement('button');
    b.className = `ctx-btn ${cls}`;
    b.innerHTML = labelHtml;
    b.disabled = disabled;
    b.addEventListener('click', onClick);
    this.contextBar.appendChild(b);
  }

  render(state: GameState): void {
    const pp = state.pendingPlacement;
    const selectedStationId = state.selected.kind === 'station' ? state.selected.id : null;
    const selectedPendingKettle = selectedStationId
      ? state.stations.find((s) => s.id === selectedStationId && s.type === 'kettle' && s.kettle?.pendingCup)
      : undefined;
    const pendingKettle = selectedPendingKettle ?? state.stations.find((s) => s.type === 'kettle' && s.kettle?.pendingCup);
    const pendingCup = pendingKettle?.kettle?.pendingCup;
    const isWallPlace =
      (pp?.kind === 'buy_decor' && !!pp.decorId && getDecor(pp.decorId).mount === 'wall') ||
      (pp?.kind === 'move_station' && !!pp.movingStationId && !!state.stations.find((s) => s.id === pp.movingStationId)?.wallSide);
    const hintKey = pendingKettle && pendingCup && state.activeModal === 'none' && !state.decorateMode && !state.pendingPlacement
      ? `tea_place|${pendingKettle.id}|${pendingCup.teaId}|${pendingCup.quantity ?? 1}`
      : pp?.kind === 'paint_surface' && pp.surfaceSlot && pp.surfaceStyleId
      ? `paint|${pp.surfaceSlot}|${pp.surfaceStyleId}|${getSurfaceInventoryCount(state, pp.surfaceSlot, pp.surfaceStyleId)}|${state.coins}|${state.jade}`
      : isWallPlace
        ? 'wall_placement'
        : pp
          ? 'placement'
          : state.decorateMode
            ? 'decorate'
            : 'none';
    if (hintKey !== this.lastHintKey) {
      this.lastHintKey = hintKey;
      if (hintKey.startsWith('tea_place|') && pendingKettle && pendingCup) {
        const tea = getTea(pendingCup.teaId);
        this.hintBanner.classList.remove('hidden');
        this.hintBanner.innerHTML = `<span>Tap an empty table to place <strong>${tea.name} ×${pendingCup.quantity ?? 1}</strong></span>`;
        const bottle = document.createElement('button');
        bottle.className = 'ctx-btn danger';
        bottle.innerHTML = `${svgClose(14)} Bottle to Stock`;
        bottle.title = 'Bottle this tea into Stock';
        bottle.setAttribute('aria-label', 'Bottle this tea into Stock');
        bottle.addEventListener('click', () => this.onAction({ type: 'BOTTLE_PENDING_BREW', stationId: pendingKettle.id }));
        this.hintBanner.appendChild(bottle);
      } else if (pp?.kind === 'paint_surface' && pp.surfaceSlot && pp.surfaceStyleId) {
        const def = getSurfaceDef(pp.surfaceSlot, pp.surfaceStyleId);
        const count = getSurfaceInventoryCount(state, pp.surfaceSlot, pp.surfaceStyleId);
        const targetText = pp.surfaceSlot === 'floor' ? 'floor tile' : pp.surfaceSlot === 'wall' ? 'wall line' : 'edge strip';
        const costText = count > 0 ? `×${count} in bag` : `${def?.cost ?? 0} ${def?.currency ?? 'coins'} each`;
        this.hintBanner.classList.remove('hidden');
        this.hintBanner.innerHTML = `<span>Tap any <strong>${targetText}</strong> to apply <strong>${def?.name ?? pp.surfaceStyleId}</strong> (${costText})</span>`;
        const done = document.createElement('button');
        done.className = 'ctx-btn good';
        done.textContent = 'Done';
        done.addEventListener('click', () => this.onAction({ type: 'CANCEL_PLACEMENT' }));
        this.hintBanner.appendChild(done);
      } else if (hintKey === 'wall_placement') {
        this.hintBanner.classList.remove('hidden');
        this.hintBanner.innerHTML = '<span>Tap any highlighted wall segment (occupies wall &amp; floor below)</span>';
        const cancel = document.createElement('button');
        cancel.className = 'ctx-btn danger';
        cancel.textContent = 'Cancel';
        cancel.addEventListener('click', () => this.onAction({ type: 'CANCEL_PLACEMENT' }));
        this.hintBanner.appendChild(cancel);
      } else if (hintKey === 'placement') {
        this.hintBanner.classList.remove('hidden');
        this.hintBanner.innerHTML = '<span>Tap any highlighted green tile to place</span>';
        const cancel = document.createElement('button');
        cancel.className = 'ctx-btn danger';
        cancel.textContent = 'Cancel';
        cancel.addEventListener('click', () => this.onAction({ type: 'CANCEL_PLACEMENT' }));
        this.hintBanner.appendChild(cancel);
      } else if (hintKey === 'decorate') {
        this.hintBanner.classList.remove('hidden');
        this.hintBanner.textContent = 'Decorate Mode — Drag any piece to move, or tap to Move / Bag / Sell';
      } else {
        this.hintBanner.classList.add('hidden');
        this.hintBanner.innerHTML = '';
      }
    }

    if (state.activeModal === 'offline' && state.offlineSummary) {
      const s = state.offlineSummary;
      this.offlineBackdrop.classList.remove('hidden');
      if (!this.offlineBody.dataset.shown) {
        this.offlineBody.dataset.shown = '1';
        const chips: string[] = [];
        if (s.cupsSold > 0) chips.push(`<span class="reward-chip">${s.cupsSold} Cups Sold (+${s.coinsEarned}c${REGISTER_ENABLED ? ' in Register' : ''})</span>`);
        if (s.xpEarned > 0) chips.push(`<span class="reward-chip">+${s.xpEarned} XP</span>`);
        if (s.levelsGained > 0) chips.push(`<span class="reward-chip">+${s.levelsGained} Level!</span>`);
        if (s.plantersReady > 0 || (s.cupsSold === 0 && s.kettlesSpoiled === 0 && s.trashSpawned === 0)) {
          chips.push(`<span class="reward-chip">${s.plantersReady} Herbs Ready</span>`);
        }
        if (s.kettlesReady > 0 || (s.cupsSold === 0 && s.kettlesSpoiled === 0 && s.trashSpawned === 0)) {
          chips.push(`<span class="reward-chip">${s.kettlesReady} Brews Ready</span>`);
        }
        if (s.kettlesSpoiled > 0) chips.push(`<span class="reward-chip" style="background:#f9d7d2;color:#7a1f16">${s.kettlesSpoiled} Brew${s.kettlesSpoiled > 1 ? 's' : ''} Spoiled</span>`);
        if (s.petsReady > 0) chips.push(`<span class="reward-chip">${s.petsReady} Pets Rested</span>`);
        if (s.trashSpawned > 0) chips.push(`<span class="reward-chip" style="background:#f6e2c2;color:#6e3d0c">${s.trashSpawned} Spill${s.trashSpawned > 1 ? 's' : ''} to Clean</span>`);
        if (s.repChange !== 0) {
          const sign = s.repChange > 0 ? '+' : '';
          chips.push(`<span class="reward-chip">${sign}${s.repChange} Rep</span>`);
        }
        this.offlineBody.innerHTML = `
          <div class="item-desc">You were away for <strong>${formatDuration(s.elapsedSec)}</strong>!</div>
          <div class="reward-row">
            ${chips.join('\n            ')}
          </div>
        `;
        const ok = document.createElement('button');
        ok.className = 'ui-btn ui-btn-primary';
        ok.textContent = 'Open the Shop';
        ok.addEventListener('click', () => this.onAction({ type: 'DISMISS_OFFLINE' }));
        this.offlineBody.appendChild(ok);
      }
    } else {
      this.offlineBackdrop.classList.add('hidden');
      delete this.offlineBody.dataset.shown;
    }

    if (state.selected.kind === 'none' || !state.selected.id || state.activeModal !== 'none') {
      this.contextBar.classList.add('hidden');
      this.lastCtxKey = '';
      return;
    }

    let structKey = `${state.selected.kind}|${state.selected.id}|${state.decorateMode}|${state.teaInventory.length}|${state.jade >= SPEEDUP_JADE_COST}`;
    let liveLabel = '';
    let liveLabelWarn = false;
    if (state.selected.kind === 'station') {
      const st = state.stations.find((s) => s.id === state.selected.id);
      if (st?.type === 'planter' && st.planter) {
        structKey += `|p:${st.planter.ingredientId}:${st.planter.ready}:${st.planter.watered}`;
        if (!state.decorateMode && st.planter.ingredientId && !st.planter.ready) {
          const ing = getIngredient(st.planter.ingredientId);
          const rate = WATERING_ENABLED && st.planter.watered ? WATER_SPEED_MULTIPLIER : 1;
          const rem = (st.planter.growDurationSec - st.planter.progressSec) / rate;
          liveLabel = `${ing.name} · ${formatDuration(rem)}`;
        }
      } else if (st?.type === 'register') {
        structKey += `|reg:${state.registerTierId}:${state.registerPendingCoins ?? 0}:${state.level}:${state.reputation}:${state.coins}:${state.jade}`;
      } else if (st?.type === 'decor' && st.decorId && getDecor(st.decorId).isDoor) {
        structKey += `|door:${st.doorOpen !== false}`;
      } else if (st?.type === 'kettle' && st.kettle) {
        structKey += `|k:${st.kettle.teaId}:${st.kettle.ready}:${st.kettle.mixAttempted}:${st.kettle.spoiled ? 1 : 0}:${st.kettle.pendingCup?.quantity ?? 0}:${state.jade}`;
        if (!state.decorateMode && st.kettle.teaId && !st.kettle.ready) {
          const tea = getTea(st.kettle.teaId);
          liveLabel = `${tea.name} · ${formatDuration(st.kettle.brewDurationSec - st.kettle.progressSec)}`;
        } else if (!state.decorateMode && st.kettle.teaId && st.kettle.ready && !st.kettle.spoiled && SPOIL_ENABLED) {
          const tea = getTea(st.kettle.teaId);
          const remain = Math.max(0, (st.kettle.spoilDurationSec ?? SPOIL_DURATION_SEC) - (st.kettle.spoilProgressSec ?? 0));
          liveLabel = `${tea.name} · Spoils ${formatDuration(remain)}`;
          liveLabelWarn = remain <= SPOIL_WARN_SEC;
        }
      } else if (st?.type === 'display_table' && st.display) {
        const firstCup = state.teaInventory[0];
        structKey += `|d:${getDisplayTeaId(st) ?? 'none'}:${getDisplayQuantity(st)}:${firstCup?.uid ?? 'none'}:${firstCup?.quantity ?? 0}`;
      }
    } else if (state.selected.kind === 'customer') {
      const c = state.customers.find((x) => x.id === state.selected.id);
      if (c) structKey += `|c:${c.phase}:${c.desiredTeaId}`;
    } else if (state.selected.kind === 'tea') {
      const cup = state.teaInventory.find((x) => x.uid === state.selected.id);
      structKey += `|tea:${cup?.teaId ?? 'none'}:${cup?.quantity ?? 0}`;
    } else if (state.selected.kind === 'pet') {
      const pet = state.pets.find((x) => x.id === state.selected.id);
      if (pet) {
        const ready = pet.petCooldownLeft <= 0;
        structKey += `|pet:${ready}`;
        if (!state.decorateMode && !ready) liveLabel = `Resting ${formatDuration(pet.petCooldownLeft)}`;
      }
    }

    if (structKey === this.lastCtxKey) {
      if (liveLabel && this.ctxLabelEl) {
        if (state.selected.kind === 'pet') {
          const btn = this.contextBar.querySelector('button');
          if (btn) btn.textContent = liveLabel;
        } else {
          this.ctxLabelEl.textContent = liveLabel;
          this.ctxLabelEl.style.color = liveLabelWarn ? '#a62619' : '';
        }
      }
      return;
    }
    this.lastCtxKey = structKey;

    this.contextBar.innerHTML = '';
    this.contextBar.classList.remove('hidden');
    const lbl = document.createElement('span');
    lbl.className = 'ctx-label';
    this.ctxLabelEl = lbl;
    this.contextBar.appendChild(lbl);

    if (state.selected.kind === 'station') {
      const st = state.stations.find((s) => s.id === state.selected.id);
      if (!st) { this.contextBar.classList.add('hidden'); return; }
      if (state.decorateMode) {
        const isDoor = st.type === 'decor' && !!st.decorId && !!getDecor(st.decorId).isDoor;
        lbl.textContent = st.type === 'decor' && st.decorId
          ? getDecor(st.decorId).name
          : st.type === 'register'
            ? getRegisterTier(state).name
            : st.type === 'planter' && st.planter?.ingredientId
              ? getIngredient(st.planter.ingredientId).name
              : st.type === 'kettle'
                ? 'Magic Kettle'
                : st.type === 'display_table'
                  ? 'Display Table'
                  : st.type.replace('_', ' ');
        this.addBtn('Move', 'primary', () => this.onAction({ type: 'START_MOVE_STATION', stationId: st.id }));
        if (st.type === 'register') {
          // Registers are shop fixtures (sell value 0 in Pocket Potions) — move only.
        } else if (isDoor) {
          const open = st.doorOpen !== false;
          this.addBtn(open ? 'Close Door' : 'Open Door', open ? 'honey' : 'jade', () => this.onAction({ type: 'TOGGLE_DOOR', stationId: st.id }));
        } else {
          this.addBtn('Put in Inventory', 'honey', () => this.onAction({ type: 'BAG_STATION', stationId: st.id }));
          this.addBtn('Sell', 'danger', () => this.onAction({ type: 'SELL_STATION', stationId: st.id }));
        }
        return;
      }
      if (st.type === 'register') {
        const tier = getRegisterTier(state);
        const pending = Math.max(0, Math.round(state.registerPendingCoins ?? 0));
        lbl.textContent = REGISTER_ENABLED
          ? (pending > 0 ? `${tier.name} · +${pending}c waiting` : `${tier.name} · Register empty`)
          : `${tier.name} · Auto-collect on`;
        this.addBtn(
          REGISTER_ENABLED ? `Collect ${pending}c` : 'Auto-collect',
          'primary',
          () => this.onAction({ type: 'COLLECT_REGISTER' }),
          !REGISTER_ENABLED || pending <= 0,
        );
        const next = getNextRegisterTier(state);
        if (next) {
          const afford = next.currency === 'coins' ? state.coins >= next.cost : state.jade >= next.cost;
          const gated = state.level < next.unlockLevel || state.reputation < next.minReputation;
          const costLabel = next.currency === 'jade' ? `${next.cost} ${svgJade(13)}` : `${next.cost}c`;
          this.addBtn(`Upgrade: ${next.name} (${costLabel})`, 'honey', () => this.onAction({ type: 'UPGRADE_REGISTER' }), !afford || gated);
        }
      } else if (st.type === 'planter' && st.planter) {
        const p = st.planter;
        if (p.ingredientId) {
          const ing = getIngredient(p.ingredientId);
          if (p.ready) {
            lbl.textContent = `${ing.name} Ready`;
            this.addBtn('Harvest', 'primary', () => this.onAction({ type: 'HARVEST_PLANTER', stationId: st.id }));
          } else {
            const rate = WATERING_ENABLED && p.watered ? WATER_SPEED_MULTIPLIER : 1;
            const rem = (p.growDurationSec - p.progressSec) / rate;
            lbl.textContent = `${ing.name} · ${formatDuration(rem)}`;
            if (WATERING_ENABLED && !p.watered) this.addBtn(`Water (${WATER_SPEED_MULTIPLIER}x)`, 'jade', () => this.onAction({ type: 'WATER_PLANTER', stationId: st.id }));
            this.addBtn(`Finish ${SPEEDUP_JADE_COST} ${svgJade(13)}`, 'honey', () => this.onAction({ type: 'SPEEDUP_PLANTER', stationId: st.id }), state.jade < SPEEDUP_JADE_COST);
          }
        }
      } else if (st.type === 'kettle' && st.kettle) {
        const k = st.kettle;
        if (k.pendingCup) {
          const pendingTea = getTea(k.pendingCup.teaId);
          lbl.textContent = `${pendingTea.name} ready to place ×${k.pendingCup.quantity ?? 1}`;
        } else if (!k.teaId) {
          lbl.textContent = 'Magic Kettle';
          this.addBtn('Brew Tea', 'primary', () => this.onAction({ type: 'OPEN_MODAL', modal: 'brew_picker' }));
        } else {
          const tea = getTea(k.teaId);
          if (k.spoiled) {
            const saveCost = getSpoilSaveCost(k.teaId);
            lbl.textContent = `${tea.name} Spoiled!`;
            lbl.style.color = '#a62619';
            this.addBtn(`Save ${saveCost} ${svgJade(13)}`, 'honey', () => this.onAction({ type: 'SAVE_SPOILED_BREW', stationId: st.id }), state.jade < saveCost);
            this.addBtn('Throw Away', 'danger', () => this.onAction({ type: 'DISCARD_SPOILED_BREW', stationId: st.id }));
          } else if (k.ready) {
            if (SPOIL_ENABLED) {
              const remain = Math.max(0, (k.spoilDurationSec ?? SPOIL_DURATION_SEC) - (k.spoilProgressSec ?? 0));
              lbl.textContent = `${tea.name} · Spoils ${formatDuration(remain)}`;
              if (remain <= SPOIL_WARN_SEC) lbl.style.color = '#a62619';
            } else {
              lbl.textContent = `${tea.name} Ready`;
            }
            this.addBtn('Collect Tea', 'primary', () => this.onAction({ type: 'COLLECT_BREW', stationId: st.id }));
          } else {
            lbl.textContent = `${tea.name} · ${formatDuration(k.brewDurationSec - k.progressSec)}`;
            if (MIX_GAME_ENABLED && !k.mixAttempted) this.addBtn('Stir!', 'honey', () => this.onAction({ type: 'TAP_MIX', stationId: st.id }));
            const speedupCost = getBrewSpeedupCost(k.teaId);
            this.addBtn(`Finish ${speedupCost} ${svgJade(13)}`, 'jade', () => this.onAction({ type: 'SPEEDUP_BREW', stationId: st.id }), state.jade < speedupCost);
          }
        }
      } else if (st.type === 'display_table' && st.display) {
        const curTea = getDisplayTeaId(st);
        const qty = getDisplayQuantity(st);
        if (curTea) {
          lbl.textContent = `${getTea(curTea as Parameters<typeof getTea>[0]).name} · ×${qty}`;
        } else if (state.teaInventory.length > 0) {
          lbl.textContent = 'Empty Table (1 batch)';
          this.addBtn('Choose Bottled Tea', 'primary', () => this.onAction({ type: 'OPEN_MODAL', modal: 'inventory' }));
        } else {
          lbl.textContent = 'Empty Table (Bottle a tea)';
          this.addBtn('No Bottled Tea', 'primary', () => {}, true);
        }
      } else if (st.type === 'decor' && st.decorId) {
        const d = getDecor(st.decorId);
        if (d.isDoor) {
          const open = st.doorOpen !== false;
          lbl.textContent = `${d.name} (${open ? 'Open' : 'Closed'})`;
          this.addBtn(open ? 'Close Door' : 'Open Door', open ? 'honey' : 'jade', () => this.onAction({ type: 'TOGGLE_DOOR', stationId: st.id }));
        } else {
          lbl.textContent = d.name;
        }
      }
    } else if (state.selected.kind === 'customer') {
      const c = state.customers.find((x) => x.id === state.selected.id);
      if (!c) { this.contextBar.classList.add('hidden'); return; }
      const def = getCustomerDef(c.typeId);
      const want = c.desiredTeaId ? getTea(c.desiredTeaId) : null;
      lbl.innerHTML = want
        ? `${def.name} · wants ${want.name}`
        : `${def.name} · takes any tea`;
      // Pocket Potions: customers only buy from tables — no serving straight from stock.
    } else if (state.selected.kind === 'tea') {
      const cup = state.teaInventory.find((x) => x.uid === state.selected.id);
      if (!cup) { this.contextBar.classList.add('hidden'); return; }
      const t = getTea(cup.teaId);
      lbl.innerHTML = `${t.name} bottled ×${cup.quantity ?? 1}`;
      this.addBtn('Tap an empty table →', 'primary', () => {}, true);
    } else if (state.selected.kind === 'pet') {
      const pet = state.pets.find((x) => x.id === state.selected.id);
      if (!pet) { this.contextBar.classList.add('hidden'); return; }
      const def = getPet(pet.petId);
      lbl.textContent = def.name;
      if (state.decorateMode) {
        this.addBtn('Move', 'primary', () => this.onAction({ type: 'START_MOVE_PET', petId: pet.id }));
        this.addBtn('Put in Inventory', 'honey', () => this.onAction({ type: 'BAG_PET', petId: pet.id }));
        this.addBtn('Sell', 'danger', () => this.onAction({ type: 'SELL_PET', petId: pet.id }));
        return;
      }
      if (pet.petCooldownLeft <= 0) {
        this.addBtn('Pet Mascot', 'primary', () => this.onAction({ type: 'PET_MASCOT', petId: pet.id }));
      } else {
        this.addBtn(`Resting ${formatDuration(pet.petCooldownLeft)}`, '', () => {}, true);
      }
    } else if (state.selected.kind === 'trash') {
      lbl.textContent = 'Teacup Spill';
      this.addBtn('Sweep Clean', 'primary', () => this.onAction({ type: 'CLEAN_TRASH', trashId: state.selected.id! }));
    }
  }

  destroy(): void {
    this.hintBanner.remove();
    this.contextBar.remove();
    this.toastStack.remove();
    this.offlineBackdrop.remove();
  }
}
