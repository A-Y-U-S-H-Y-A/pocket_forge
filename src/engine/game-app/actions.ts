import type { TeaAudioSynth } from '../../audio/synth';
import type { GameState, UIAction } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { saveGameState } from '../../core/storage';
import { bottlePendingBrew, collectBrew, discardSpoiledBrew, saveSpoiledBrew, speedUpBrew, startBrew, tapMix } from '../../systems/brewing';
import { getTea } from '../../data/teas';
import { stockDisplayTable } from '../../systems/displays';
import {
  buyDecorUnit,
  buyPlantUnit,
  buyStationUnit,
  getDecorInventoryCount,
  getPlantInventoryCount,
  getStationInventoryCount,
  recomputeReputation,
  sellStation,
  putStationInInventory,
  expandGrid,
  toggleShopDoor,
} from '../../systems/economy';
import { buyPetUnit, getPetInventoryCount, petMascot, putPetInInventory, sellPet } from '../../systems/pets';
import { buyIngredient, harvestPlanter, speedUpPlanter, waterPlanter } from '../../systems/planters';
import { claimQuestReward, skipQuest } from '../../systems/quests';
import { collectRegister, upgradeRegister } from '../../systems/register';
import { buySurfaceUnit } from '../../systems/surfaces';
import { cleanTrash } from '../../systems/trash';

export function dispatchUIAction(
  state: GameState,
  action: UIAction,
  bus: EventBus,
  audio: TeaAudioSynth,
): void {
  audio.unlock();
  switch (action.type) {
    case 'OPEN_MODAL':
      state.activeModal = action.modal;
      state.pendingPlacement = null;
      break;
    case 'CLOSE_MODAL':
      state.activeModal = 'none';
      break;
    case 'SET_MOVE_GESTURE':
      state.moveGesture = action.gesture;
      break;
    case 'TOGGLE_MUTE':
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      break;
    case 'TOGGLE_DECORATE':
      state.decorateMode = !state.decorateMode;
      state.activeModal = 'none';
      if (!state.decorateMode) {
        state.pendingPlacement = null;
      } else if (state.selected.kind === 'customer' || state.selected.kind === 'trash') {
        state.selected = { kind: 'none', id: null };
      }
      break;
    case 'CANCEL_PLACEMENT':
      state.pendingPlacement = null;
      break;
    case 'FORCE_SAVE': {
      const ok = saveGameState(state);
      bus.emit({ type: 'toast', text: ok ? 'Shop saved!' : 'Save failed', tone: ok ? 'good' : 'warn' });
      break;
    }
    case 'WATER_PLANTER':
      waterPlanter(state, action.stationId, bus);
      break;
    case 'HARVEST_PLANTER':
      harvestPlanter(state, action.stationId, bus);
      break;
    case 'SPEEDUP_PLANTER':
      speedUpPlanter(state, action.stationId, bus);
      break;
    case 'START_BREW':
      if (startBrew(state, action.stationId, action.teaId, bus)) state.activeModal = 'none';
      break;
    case 'TAP_MIX':
      tapMix(state, action.stationId, bus);
      break;
    case 'COLLECT_BREW':
      collectBrew(state, action.stationId, bus);
      break;
    case 'BOTTLE_PENDING_BREW':
      bottlePendingBrew(state, action.stationId, bus);
      break;
    case 'SPEEDUP_BREW':
      speedUpBrew(state, action.stationId, bus);
      break;
    case 'DISCARD_SPOILED_BREW':
      discardSpoiledBrew(state, action.stationId, bus);
      break;
    case 'SAVE_SPOILED_BREW':
      saveSpoiledBrew(state, action.stationId, bus);
      break;
    case 'STOCK_DISPLAY':
      if (stockDisplayTable(state, action.stationId, bus, action.cupUid)) state.activeModal = 'none';
      break;
    case 'COLLECT_REGISTER':
      collectRegister(state, bus);
      break;
    case 'UPGRADE_REGISTER':
      upgradeRegister(state, bus);
      break;
    case 'SELECT_TEA': {
      const cup = state.teaInventory.find((c) => c.uid === action.cupUid);
      if (!cup) break;
      state.selected = { kind: 'tea', id: cup.uid };
      state.activeModal = 'none';
      bus.emit({ type: 'sfx', sfx: 'pop' });
      bus.emit({
        type: 'toast',
        text: `${getTea(cup.teaId).name} selected — tap an empty table to place it.`,
        tone: 'info',
      });
      break;
    }
    case 'PET_MASCOT':
      petMascot(state, action.petId, bus);
      break;
    case 'CLEAN_TRASH':
      if (cleanTrash(state, action.trashId, bus)) recomputeReputation(state);
      break;
    // Buy = pay now and immediately start placing the bought item (cancelling
    // placement leaves it in inventory); Place = put a bag item down (free).
    case 'BUY_STATION':
      if (buyStationUnit(state, action.stationType, action.variant, bus)) {
        state.activeModal = 'none';
        state.decorateMode = true;
        state.pendingPlacement = {
          kind: 'buy_station',
          stationType: action.stationType,
          stationVariant: action.variant,
          fromInventory: true,
        };
      }
      break;
    case 'BUY_DECOR':
      if (buyDecorUnit(state, action.decorId, bus)) {
        state.activeModal = 'none';
        state.decorateMode = true;
        state.pendingPlacement = { kind: 'buy_decor', decorId: action.decorId, fromInventory: true };
      }
      break;
    case 'BUY_PLANT':
      if (buyPlantUnit(state, action.ingredientId, bus)) {
        state.activeModal = 'none';
        state.decorateMode = true;
        state.pendingPlacement = { kind: 'buy_plant', ingredientId: action.ingredientId, fromInventory: true };
      }
      break;
    case 'BUY_INGREDIENT':
      buyIngredient(state, action.ingredientId, bus);
      break;
    case 'BUY_PET':
      if (buyPetUnit(state, action.petId, bus)) {
        state.activeModal = 'none';
        state.decorateMode = true;
        state.pendingPlacement = { kind: 'buy_pet', petId: action.petId, fromInventory: true };
      }
      break;
    case 'PLACE_STATION':
      if (getStationInventoryCount(state, action.stationType, action.variant) <= 0) {
        bus.emit({ type: 'toast', text: 'None in inventory — buy one first!', tone: 'warn' });
        break;
      }
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = {
        kind: 'buy_station',
        stationType: action.stationType,
        stationVariant: action.variant,
        fromInventory: true,
      };
      break;
    case 'PLACE_DECOR':
      if (getDecorInventoryCount(state, action.decorId) <= 0) {
        bus.emit({ type: 'toast', text: 'None in inventory — buy one first!', tone: 'warn' });
        break;
      }
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = { kind: 'buy_decor', decorId: action.decorId, fromInventory: true };
      break;
    case 'PLACE_PLANT':
      if (getPlantInventoryCount(state, action.ingredientId) <= 0) {
        bus.emit({ type: 'toast', text: 'None in inventory — buy one first!', tone: 'warn' });
        break;
      }
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = { kind: 'buy_plant', ingredientId: action.ingredientId, fromInventory: true };
      break;
    case 'PLACE_PET':
      if (getPetInventoryCount(state, action.petId) <= 0) {
        bus.emit({ type: 'toast', text: 'None in inventory — buy one first!', tone: 'warn' });
        break;
      }
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = { kind: 'buy_pet', petId: action.petId, fromInventory: true };
      break;
    case 'START_MOVE_PET':
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = { kind: 'move_pet', movingPetId: action.petId };
      break;
    case 'SELL_PET':
      sellPet(state, action.petId, bus);
      break;
    case 'BUY_SURFACE_UNIT':
      if (buySurfaceUnit(state, action.slot, action.styleId, action.count, bus)) {
        state.activeModal = 'none';
        state.decorateMode = true;
        state.pendingPlacement = {
          kind: 'paint_surface',
          surfaceSlot: action.slot,
          surfaceStyleId: action.styleId,
        };
      }
      break;
    case 'START_PAINT_SURFACE':
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = {
        kind: 'paint_surface',
        surfaceSlot: action.slot,
        surfaceStyleId: action.styleId,
      };
      break;
    case 'START_MOVE_STATION':
      state.activeModal = 'none';
      state.decorateMode = true;
      state.pendingPlacement = { kind: 'move_station', movingStationId: action.stationId };
      break;
    case 'SELL_STATION':
      sellStation(state, action.stationId, bus);
      break;
    case 'BAG_STATION':
      putStationInInventory(state, action.stationId, bus);
      break;
    case 'BAG_PET':
      putPetInInventory(state, action.petId, bus);
      break;
    case 'TOGGLE_DOOR':
      toggleShopDoor(state, action.stationId, bus);
      break;
    case 'EXPAND_GRID':
      expandGrid(state, bus);
      break;
    case 'CLAIM_QUEST':
      claimQuestReward(state, bus);
      break;
    case 'SKIP_QUEST':
      skipQuest(state, bus);
      break;
    case 'DISMISS_OFFLINE':
      state.offlineSummary = null;
      state.activeModal = 'none';
      break;
    case 'QUICK_SELECT_ENTITY': {
      state.decorateMode = false;
      state.pendingPlacement = null;
      if (action.kind === 'planter') {
        const ready = state.stations.find((s) => s.type === 'planter' && s.planter?.ready);
        const pick = ready ?? state.stations.find((s) => s.type === 'planter');
        if (pick) {
          state.selected = { kind: 'station', id: pick.id };
          if (ready) harvestPlanter(state, pick.id, bus);
        } else {
          state.activeModal = 'shop';
        }
      } else if (action.kind === 'kettle') {
        const ready = state.stations.find((s) => s.type === 'kettle' && s.kettle?.ready);
        const empty = state.stations.find((s) => s.type === 'kettle' && s.kettle && !s.kettle.teaId);
        const pick = ready ?? empty ?? state.stations.find((s) => s.type === 'kettle');
        if (pick) {
          state.selected = { kind: 'station', id: pick.id };
          if (ready) collectBrew(state, pick.id, bus);
          else if (empty) state.activeModal = 'brew_picker';
        }
      }
      break;
    }
  }
  bus.emit({ type: 'state_changed' });
}
