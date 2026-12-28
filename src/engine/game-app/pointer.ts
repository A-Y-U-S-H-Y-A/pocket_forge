import type { CameraState, GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getDecor } from '../../data/decor';
import { hitTestScene } from '../../render/hit-test';
import { hitTestSurfaceTarget } from '../../render/room/hit';
import { isInBounds, screenToGrid } from '../../core/iso-math';
import { collectBrew, tapMix } from '../../systems/brewing';
import { stockDisplayTable } from '../../systems/displays';
import {
  canPlaceAt,
  moveStation,
  placeBoughtDecor,
  placeBoughtStation,
  recomputeReputation,
} from '../../systems/economy';
import { petMascot } from '../../systems/pets';
import { harvestPlanter } from '../../systems/planters';
import { paintSurfaceAt } from '../../systems/surfaces';
import { cleanTrash } from '../../systems/trash';
import type { GameRenderer } from '../renderer-orchestrator';

export function checkPlacementValid(state: GameState, gx: number, gy: number): boolean | null {
  const p = state.pendingPlacement;
  if (!p) return null;
  if (p.kind === 'paint_surface') {
    return p.surfaceSlot === 'floor' ? true : null;
  }
  if (p.kind === 'buy_station') return canPlaceAt(state, gx, gy);
  if (p.kind === 'buy_decor' && p.decorId) {
    return canPlaceAt(state, gx, gy, undefined, getDecor(p.decorId).walkable);
  }
  if (p.kind === 'move_station' && p.movingStationId) {
    const st = state.stations.find((s) => s.id === p.movingStationId);
    const allow = !!st && st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
    return canPlaceAt(state, gx, gy, p.movingStationId, allow);
  }
  return null;
}

export function handleSceneClick(
  state: GameState,
  renderer: GameRenderer,
  sx: number,
  sy: number,
  camera: CameraState,
  bus: EventBus,
): void {
  // 1. Always prioritize active kettle mixing bars
  const mixStationId = renderer.hitTestMixBars(state, sx, sy, camera);
  if (mixStationId) {
    tapMix(state, mixStationId, bus);
    return;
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

    const g = screenToGrid(sx, sy, size.width, size.height, camera);
    if (!isInBounds(g.gx, g.gy, state.gridW, state.gridH)) return;
    let ok = false;
    if (p.kind === 'buy_station' && p.stationType) {
      ok = placeBoughtStation(state, p.stationType, g.gx, g.gy, bus);
    } else if (p.kind === 'buy_decor' && p.decorId) {
      ok = placeBoughtDecor(state, p.decorId, g.gx, g.gy, bus);
    } else if (p.kind === 'move_station' && p.movingStationId) {
      ok = moveStation(state, p.movingStationId, g.gx, g.gy, bus);
    }
    if (ok) {
      state.pendingPlacement = null;
      state.decorateMode = false;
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
  if (hit.kind === 'pet' && hit.id) {
    state.selected = { kind: 'pet', id: hit.id };
    petMascot(state, hit.id, bus);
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
    const alreadySelected = state.selected.kind === 'station' && state.selected.id === st.id;
    state.selected = { kind: 'station', id: st.id };
    let playedActionSfx = false;
    if (st.type === 'planter' && st.planter) {
      if (st.planter.ready) {
        playedActionSfx = harvestPlanter(state, st.id, bus);
      } else if (!st.planter.ingredientId) {
        state.activeModal = 'seed_picker';
      }
    } else if (st.type === 'kettle' && st.kettle) {
      if (st.kettle.ready) {
        playedActionSfx = collectBrew(state, st.id, bus);
      } else if (!st.kettle.teaId) {
        state.activeModal = 'brew_picker';
      }
    } else if (st.type === 'display_table' && alreadySelected && state.teaInventory.length > 0) {
      playedActionSfx = stockDisplayTable(state, st.id, bus);
    }
    if (!playedActionSfx) bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'state_changed' });
    return;
  }

  state.selected = { kind: 'none', id: null };
  bus.emit({ type: 'state_changed' });
}
