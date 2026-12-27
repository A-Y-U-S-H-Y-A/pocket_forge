import { TeaAudioSynth } from '../../audio/synth';
import { AUTO_SAVE_INTERVAL_SEC } from '../../contracts/constants';
import type { CameraState, GameState, GridPos, UIAction } from '../../contracts/types';
import { EventBus } from '../../core/event-bus';
import { clampZoom, isInBounds, screenToGrid } from '../../core/iso-math';
import { loadGameState, saveGameState } from '../../core/storage';
import { createInitialState } from '../../state/factory';
import { collectBrew, tapMix, updateBrewing } from '../../systems/brewing';
import { updateCustomers } from '../../systems/customers';
import { recomputeReputation } from '../../systems/economy';
import { applyOfflineProgress } from '../../systems/offline';
import { updatePets } from '../../systems/pets';
import { updatePlanters } from '../../systems/planters';
import { recordQuestEvent } from '../../systems/quests';
import { maybeSpawnTrash } from '../../systems/trash';
import { BottomBarView } from '../../ui/bottom-bar';
import { HudBarView } from '../../ui/hud-bar';
import { InventoryQuestsModalView } from '../../ui/modal-inventory-quests';
import { SeedBrewModalView } from '../../ui/modal-seed-brew';
import { ShopModalView } from '../../ui/modal-shop';
import { ToastsTooltipView } from '../../ui/toasts-tooltip';
import { GameRenderer } from '../renderer-orchestrator';
import { dispatchUIAction } from './actions';
import { checkPlacementValid, handleSceneClick } from './pointer';

export class GameApp {
  private canvas: HTMLCanvasElement;
  private state: GameState;
  private bus = new EventBus();
  private audio = new TeaAudioSynth();
  private renderer: GameRenderer;
  private camera: CameraState = { offsetX: 0, offsetY: 0, zoom: 1 };
  private hoverTile: GridPos | null = null;
  private views: Array<{ render: (s: GameState) => void; destroy: () => void }> = [];
  private toasts: ToastsTooltipView;
  private rafId = 0;
  private lastMs = 0;
  private elapsedSec = 0;
  private autoSaveTimer = 0;
  private uiTimer = 0;
  private uiDirty = true;
  private lastKnownLevel = 1;
  private dragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragCamX = 0;
  private dragCamY = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.state = loadGameState() ?? createInitialState();
    recomputeReputation(this.state);
    this.lastKnownLevel = this.state.level;
    this.audio.setMuted(this.state.muted);

    const summary = applyOfflineProgress(this.state);
    if (summary) {
      this.state.offlineSummary = summary;
      this.state.activeModal = 'offline';
    }

    this.renderer = new GameRenderer(canvas);
    this.fitCameraToViewport();
    const onAction = (action: UIAction) => dispatchUIAction(this.state, action, this.bus, this.audio);

    this.toasts = new ToastsTooltipView(uiRoot, onAction);
    this.views = [
      new HudBarView(uiRoot, onAction),
      new BottomBarView(uiRoot, onAction),
      new SeedBrewModalView(uiRoot, onAction),
      new ShopModalView(uiRoot, onAction),
      new InventoryQuestsModalView(uiRoot, onAction),
      this.toasts,
    ];

    this.bus.on((ev) => {
      switch (ev.type) {
        case 'sfx': this.audio.play(ev.sfx); break;
        case 'toast': this.toasts.pushToast(ev.text, ev.tone); break;
        case 'float_text':
          this.renderer.spawnTextAtGrid(ev.gx, ev.gy, this.camera, ev.text, ev.color, ev.scale);
          break;
        case 'burst':
          this.renderer.spawnBurstAtGrid(ev.gx, ev.gy, this.camera, ev.kind, ev.color, ev.count);
          break;
        case 'quest_event':
          recordQuestEvent(this.state, ev.goalType, ev.amount, this.bus);
          break;
        case 'state_changed':
          this.uiDirty = true;
          break;
      }
    });
  }

  start(): void {
    this.bindEvents();
    this.renderUI();
    this.lastMs = performance.now();
    const tick = (now: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (now - this.lastMs) / 1000));
      this.lastMs = now;
      this.update(dtSec);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  getState(): GameState {
    return this.state;
  }

  private update(dtSec: number): void {
    this.elapsedSec += dtSec;
    updatePlanters(this.state, dtSec, this.bus);
    updateBrewing(this.state, dtSec, this.bus);
    updatePets(this.state, dtSec);
    const cust = updateCustomers(this.state, dtSec, this.bus);
    for (const pos of cust.leftPos) {
      if (maybeSpawnTrash(this.state, pos.gx, pos.gy)) {
        recomputeReputation(this.state);
        this.uiDirty = true;
      }
    }
    if (this.state.level !== this.lastKnownLevel) {
      this.lastKnownLevel = this.state.level;
      recomputeReputation(this.state);
      this.uiDirty = true;
    }

    this.autoSaveTimer += dtSec;
    if (this.autoSaveTimer >= AUTO_SAVE_INTERVAL_SEC) {
      this.autoSaveTimer = 0;
      saveGameState(this.state);
    }

    this.uiTimer += dtSec;
    if (this.uiDirty || this.uiTimer >= 0.12) {
      this.renderUI();
    }

    const placementValid = this.hoverTile
      ? checkPlacementValid(this.state, this.hoverTile.gx, this.hoverTile.gy)
      : null;
    this.renderer.render(this.state, this.camera, this.elapsedSec, dtSec, this.hoverTile, placementValid);
  }

  private renderUI(): void {
    this.uiDirty = false;
    this.uiTimer = 0;
    for (const v of this.views) v.render(this.state);
  }

  private fitCameraToViewport(): void {
    const { width, height } = this.renderer.getSize();
    // Entire 8x8 isometric cottage + walls spans ~790px wide x ~550px tall at zoom 1
    const zx = (width - 36) / 790;
    const zy = (height - 170) / 530;
    this.camera.zoom = clampZoom(Math.min(1.08, zx, zy));
  }

  private onResize = (): void => {
    this.renderer.resize();
    this.fitCameraToViewport();
  };
  private onBeforeUnload = (): void => { saveGameState(this.state); };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    this.audio.startAmbient();
    this.dragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragCamX = this.camera.offsetX;
    this.dragCamY = this.camera.offsetY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const size = this.renderer.getSize();
    const g = screenToGrid(sx, sy, size.width, size.height, this.camera);
    this.hoverTile = isInBounds(g.gx, g.gy) ? g : null;

    if (!this.dragging) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (Math.hypot(dx, dy) > 6) {
      this.dragMoved = true;
      this.camera.offsetX = Math.max(-260, Math.min(260, this.dragCamX + dx));
      this.camera.offsetY = Math.max(-200, Math.min(200, this.dragCamY + dy));
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.dragging) return;
    this.dragging = false;
    if (this.dragMoved) return;
    const rect = this.canvas.getBoundingClientRect();
    handleSceneClick(this.state, this.renderer, e.clientX - rect.left, e.clientY - rect.top, this.camera, this.bus);
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    this.camera.zoom = clampZoom(this.camera.zoom + delta);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      if (this.state.pendingPlacement) {
        this.state.pendingPlacement = null;
        this.uiDirty = true;
      } else if (this.state.activeModal !== 'none' && this.state.activeModal !== 'offline') {
        this.state.activeModal = 'none';
        this.uiDirty = true;
      } else if (this.state.decorateMode) {
        this.state.decorateMode = false;
        this.uiDirty = true;
      } else {
        this.state.selected = { kind: 'none', id: null };
        this.uiDirty = true;
      }
    } else if (e.code === 'Space' && this.state.activeModal === 'none') {
      const k = this.state.stations.find(
        (s) => s.type === 'kettle' && s.kettle && s.kettle.teaId && !s.kettle.ready && !s.kettle.mixAttempted,
      );
      if (k) {
        e.preventDefault();
        this.audio.unlock();
        tapMix(this.state, k.id, this.bus);
      } else {
        const readyK = this.state.stations.find((s) => s.type === 'kettle' && s.kettle?.ready);
        if (readyK) {
          e.preventDefault();
          collectBrew(this.state, readyK.id, this.bus);
        }
      }
    }
  };

  private onPointerCancel = (): void => {
    this.dragging = false;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onPointerCancel);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.audio.stopAmbient();
    saveGameState(this.state);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onPointerCancel);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    for (const v of this.views) v.destroy();
    this.bus.clear();
  }
}
