import type { CameraState, GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getDecor } from '../../data/decor';
import { hitTestScene } from '../../render/hit-test';
import { hitTestSurfaceTarget } from '../../render/room/hit';
import { isInBounds, screenToGrid } from '../../core/iso-math';
import { collectBrew, placePendingBrewOnTable, tapMix } from '../../systems/brewing';
import { getDisplayQuantity, stockDisplayTable } from '../../systems/displays';
import {
  canPlaceAt,
  canPlaceWallAt,
  getShopDoor,
  isDoorDecorId,
  isDoorStation,
  isWallDecorId,
  isWallDecorStation,
  moveStation,
  moveWallDecor,
  placeBoughtDecor,
  placeBoughtPlant,
  placeBoughtStation,
  placeBoughtWallDecor,
  recomputeReputation,
  toggleShopDoor,
} from '../../systems/economy';
import { buyPet, movePet, petMascot } from '../../systems/pets';
import { collectDoober } from '../../systems/doobers';
import { harvestPlanter } from '../../systems/planters';
import { collectRegister } from '../../systems/register';
import { paintSurfaceAt } from '../../systems/surfaces';
import { cleanTrash } from '../../systems/trash';
import type { GameRenderer } from '../renderer-orchestrator';

export function isPendingWallPlacement(state: GameState): boolean {
  const p = state.pendingPlacement;
  if (!p) return false;
  if (p.kind === 'buy_decor' && p.decorId) return isWallDecorId(p.decorId);
  if (p.kind === 'move_station' && p.movingStationId) {
    const st = state.stations.find((s) => s.id === p.movingStationId);
    return !!st && isWallDecorStation(st);
  }
  return false;
}

export function checkPlacementValid(state: GameState, gx: number, gy: number): boolean | null {
  const p = state.pendingPlacement;
  if (!p) return null;
  if (isPendingWallPlacement(state)) return null;
  if (p.kind === 'paint_surface') {
    return p.surfaceSlot === 'floor' ? true : null;
  }
  if (p.kind === 'buy_station') return canPlaceAt(state, gx, gy);
  if (p.kind === 'buy_plant') return canPlaceAt(state, gx, gy);
  if (p.kind === 'buy_pet') return canPlaceAt(state, gx, gy);
  if (p.kind === 'buy_decor' && p.decorId) {
    return canPlaceAt(state, gx, gy, undefined, getDecor(p.decorId).walkable);
  }
  if (p.kind === 'move_station' && p.movingStationId) {
    const st = state.stations.find((s) => s.id === p.movingStationId);
    const allow = !!st && st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
    return canPlaceAt(state, gx, gy, p.movingStationId, allow);
  }
  if (p.kind === 'move_pet' && p.movingPetId) {
    return canPlaceAt(state, gx, gy, undefined, false, p.movingPetId);
  }
  return null;
}

export function checkWallPlacementValid(
  state: GameState,
  side: 'left' | 'right',
  index: number,
): boolean | null {
  const p = state.pendingPlacement;
  if (!p || !isPendingWallPlacement(state)) return null;
  let ignoreId: string | undefined;
  if (p.kind === 'move_station') {
    ignoreId = p.movingStationId;
  } else if (p.kind === 'buy_decor' && p.decorId && isDoorDecorId(p.decorId)) {
    // Only one door allowed: replacing it may reuse its own wall & floor tile
    ignoreId = getShopDoor(state)?.id;
  }
  return canPlaceWallAt(state, side, index, ignoreId);
}

export function handleSceneClick(
  state: GameState,
  renderer: GameRenderer,
  sx: number,
  sy: number,
  camera: CameraState,
  bus: EventBus,
): void {
  // 1. Always prioritize active kettle mixing bars (unless rearranging in Decorate Mode)
  if (!state.decorateMode) {
    const mixStationId = renderer.hitTestMixBars(state, sx, sy, camera);
    if (mixStationId) {
      tapMix(state, mixStationId, bus);
      return;
    }
  }

  const size = renderer.getSize();

  // 2. Placement / Move / Surface Paint mode
  if (state.pendingPlacement) {
    const p = state.pendingPlacement;
    if (p.kind === 'paint_surface' && p.surfaceSlot && p.surfaceStyleId) {
      const target = hitTestSurfaceTarget(
        p.surfaceSlot,
        sx,
        sy,
        size.width,
        size.height,
        camera,
        state.gridW,
        state.gridH,
      );
      if (target) {
        if (paintSurfaceAt(state, p.surfaceSlot, target.key, p.surfaceStyleId, bus)) {
          recomputeReputation(state);
          bus.emit({ type: 'state_changed' });
          bus.emit({ type: 'toast', text: 'Surface painted!', tone: 'good' });
        }
      }
      return;
    }

    if (isPendingWallPlacement(state)) {
      const target = hitTestSurfaceTarget(
        'wall',
        sx,
        sy,
        size.width,
        size.height,
        camera,
        state.gridW,
        state.gridH,
      );
      if (!target || !target.side || target.index === undefined) return;
      let ok = false;
      if (p.kind === 'buy_decor' && p.decorId) {
        ok = placeBoughtWallDecor(state, p.decorId, target.side, target.index, bus, p.fromInventory);
      } else if (p.kind === 'move_station' && p.movingStationId) {
        ok = moveWallDecor(state, p.movingStationId, target.side, target.index, bus);
      }
      if (ok) {
        state.pendingPlacement = null;
        if (p.kind !== 'move_station') state.decorateMode = false;
        bus.emit({ type: 'state_changed' });
      }
      return;
    }

    const g = screenToGrid(sx, sy, size.width, size.height, camera);
    if (!isInBounds(g.gx, g.gy, state.gridW, state.gridH)) return;
    let ok = false;
    if (p.kind === 'buy_station' && p.stationType) {
      ok = placeBoughtStation(state, p.stationType, g.gx, g.gy, bus, p.stationVariant, p.fromInventory);
    } else if (p.kind === 'buy_plant' && p.ingredientId) {
      ok = placeBoughtPlant(state, p.ingredientId, g.gx, g.gy, bus, p.fromInventory);
    } else if (p.kind === 'buy_pet' && p.petId) {
      ok = buyPet(state, p.petId, g.gx, g.gy, bus, p.fromInventory);
    } else if (p.kind === 'buy_decor' && p.decorId) {
      ok = placeBoughtDecor(state, p.decorId, g.gx, g.gy, bus, p.fromInventory);
    } else if (p.kind === 'move_station' && p.movingStationId) {
      ok = moveStation(state, p.movingStationId, g.gx, g.gy, bus);
    } else if (p.kind === 'move_pet' && p.movingPetId) {
      ok = movePet(state, p.movingPetId, g.gx, g.gy, bus);
    }
    if (ok) {
      const wasMove = p.kind === 'move_station' || p.kind === 'move_pet';
      state.pendingPlacement = null;
      if (!wasMove) state.decorateMode = false;
      bus.emit({ type: 'state_changed' });
    }
    return;
  }

  const hit = hitTestScene(state, sx, sy, size.width, size.height, camera);

  // 3. Normal interaction
  if (hit.kind === 'trash' && hit.id) {
    if (cleanTrash(state, hit.id, bus)) recomputeReputation(state);
    return;
  }
  if (hit.kind === 'doober' && hit.id) {
    collectDoober(state, hit.id, bus);
    return;
  }
  if (hit.kind === 'pet' && hit.id) {
    state.selected = { kind: 'pet', id: hit.id };
    if (state.decorateMode) {
      bus.emit({ type: 'sfx', sfx: 'pop' });
    } else {
      petMascot(state, hit.id, bus);
    }
    bus.emit({ type: 'state_changed' });
    return;
  }
  if (hit.kind === 'customer' && hit.id) {
    state.selected = { kind: 'customer', id: hit.id };
    bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'state_changed' });
    return;
  }
  if (hit.kind === 'station' && hit.id) {
    const st = state.stations.find((s) => s.id === hit.id);
    if (!st) return;
    if (state.decorateMode) {
      state.selected = { kind: 'station', id: st.id };
      bus.emit({ type: 'sfx', sfx: 'pop' });
      bus.emit({ type: 'state_changed' });
      return;
    }
    if (st.type === 'display_table' && st.display && getDisplayQuantity(st) === 0) {
      const selectedStationId = state.selected.kind === 'station' ? state.selected.id : null;
      const selectedPending = selectedStationId
        ? state.stations.find((s) => s.id === selectedStationId && s.type === 'kettle' && s.kettle?.pendingCup)
        : undefined;
      const pendingKettle = selectedPending ?? state.stations.find((s) => s.type === 'kettle' && s.kettle?.pendingCup);
      if (pendingKettle && placePendingBrewOnTable(state, pendingKettle.id, st.id, bus)) {
        state.selected = pendingKettle.kettle?.pendingCup
          ? { kind: 'station', id: pendingKettle.id }
          : { kind: 'station', id: st.id };
        bus.emit({ type: 'state_changed' });
        return;
      }
    }
    const selectedTeaUid = state.selected.kind === 'tea' ? state.selected.id : null;
    state.selected = { kind: 'station', id: st.id };
    let playedActionSfx = false;
    if (st.type === 'planter' && st.planter) {
      if (st.planter.ready) {
        playedActionSfx = harvestPlanter(state, st.id, bus);
      }
    } else if (st.type === 'kettle' && st.kettle) {
      if (st.kettle.pendingCup) {
        // The global placement banner owns the next action for this kettle.
      } else if (st.kettle.spoiled) {
        // Leave selected so the context bar offers Save / Throw Away.
      } else if (st.kettle.ready) {
        playedActionSfx = collectBrew(state, st.id, bus);
      } else if (!st.kettle.teaId) {
        state.activeModal = 'brew_picker';
      }
    } else if (st.type === 'display_table' && getDisplayQuantity(st) === 0) {
      if (selectedTeaUid) {
        // Pocket Potions flow: tap a bottled batch first, then tap the table to place that batch.
        playedActionSfx = stockDisplayTable(state, st.id, bus, selectedTeaUid);
      } else if (state.teaInventory.length > 0) {
        bus.emit({ type: 'toast', text: 'Pick a bottled tea from Stock, then tap the table.', tone: 'info' });
      }
    } else if (st.type === 'register') {
      playedActionSfx = collectRegister(state, bus, st.id);
    } else if (isDoorStation(st)) {
      playedActionSfx = toggleShopDoor(state, st.id, bus);
    }
    if (!playedActionSfx) bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'state_changed' });
    return;
  }

  state.selected = { kind: 'none', id: null };
  bus.emit({ type: 'state_changed' });
}
