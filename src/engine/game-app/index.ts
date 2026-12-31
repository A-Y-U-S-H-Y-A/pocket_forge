import { TeaAudioSynth } from '../../audio/synth';
import { AUTO_SAVE_INTERVAL_SEC, MIX_GAME_ENABLED } from '../../contracts/constants';
import type { CameraState, GameState, GridPos, SurfaceTarget, UIAction } from '../../contracts/types';
import { EventBus } from '../../core/event-bus';
import { clampZoom, isInBounds, screenToGrid } from '../../core/iso-math';
import { enterFullscreenLandscape, isCoarsePointer, toggleFullscreenLandscape } from '../../core/display';
import { loadGameState, saveGameState } from '../../core/storage';
import { CUSTOMER_LIST } from '../../data/customers';
import { DECOR_LIST } from '../../data/decor';
import { INGREDIENT_LIST } from '../../data/ingredients';
import { PET_LIST } from '../../data/pets';
import { STATION_VARIANTS } from '../../data/stations';
import { TEA_LIST } from '../../data/teas';
import { hitTestScene } from '../../render/hit-test';
import { hitTestSurfaceTarget } from '../../render/room/hit';
import { preloadSurfaceTextures } from '../../render/room/textures';
import { createInitialState } from '../../state/factory';
import { collectBrew, drainBlockedKettles, tapMix, updateBrewing } from '../../systems/brewing';
import { updateCustomers } from '../../systems/customers';
import { maybeSpawnDoober, updateDoobers } from '../../systems/doobers';
import { isWallDecorStation, moveStation, moveWallDecor, recomputeReputation } from '../../systems/economy';
import { applyOfflineProgress } from '../../systems/offline';
import { movePet, updatePets } from '../../systems/pets';
import { updatePlanters } from '../../systems/planters';
import { recordQuestEvent } from '../../systems/quests';
import { collectRegister } from '../../systems/register';
import { maybeSpawnTrash, spawnTrashRandomly } from '../../systems/trash';
import { TRASH_SPAWN_INTERVAL_SEC } from '../../contracts/constants';
import { BottomBarView } from '../../ui/bottom-bar';
import { HudBarView } from '../../ui/hud-bar';
import { InventoryQuestsModalView } from '../../ui/modal-inventory-quests';
import { SeedBrewModalView } from '../../ui/modal-seed-brew';
import { SettingsModalView } from '../../ui/modal-settings';
import { ShopModalView } from '../../ui/modal-shop';
import { ToastsTooltipView } from '../../ui/toasts-tooltip';
import { GameRenderer } from '../renderer-orchestrator';
import { dispatchUIAction } from './actions';
import { checkPlacementValid, checkWallPlacementValid, handleSceneClick, isPendingWallPlacement } from './pointer';

// Holding an item this long (without moving much) enters Decorate Mode drag-move.
const LONG_PRESS_MS = 450;
const LONG_PRESS_SLOP_PX = 12;
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_SLOP_PX = 24;

interface LongPressCandidate {
  pointerId: number;
  kind: 'station' | 'pet';
  id: string;
  isWall: boolean;
  x: number;
  y: number;
}

export class GameApp {
  private canvas: HTMLCanvasElement;
  private state: GameState;
  private bus = new EventBus();
  private audio = new TeaAudioSynth();
  private renderer: GameRenderer;
  private camera: CameraState = { offsetX: 0, offsetY: 0, zoom: 1 };
  private hoverTile: GridPos | null = null;
  private hoverSurface: SurfaceTarget | null = null;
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
  private decorateDrag: { kind: 'station' | 'pet'; id: string; isWall: boolean; fromLongPress?: boolean } | null = null;
  private decorateDragActive = false;
  private longPressTimer: number | null = null;
  private longPressCandidate: LongPressCandidate | null = null;
  private downItemCandidate: LongPressCandidate | null = null;
  private lastItemTap: (LongPressCandidate & { time: number }) | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinching = false;
  private pinchStartDist = 0;
  private pinchStartMidX = 0;
  private pinchStartMidY = 0;
  private pinchStartZoom = 1;
  private pinchStartCamX = 0;
  private pinchStartCamY = 0;
  private lastSize = { width: 0, height: 0 };
  private resizeRaf = 0;
  private autoFullscreenTried = false;
  private rotateBtn: HTMLButtonElement | null = null;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.state = loadGameState() ?? createInitialState();
    recomputeReputation(this.state);
    this.lastKnownLevel = this.state.level;
    this.audio.setMuted(this.state.muted);

    const summary = applyOfflineProgress(this.state);
    if (summary) {
      this.lastKnownLevel = this.state.level;
      this.state.offlineSummary = summary;
      this.state.activeModal = 'offline';
    }

    this.renderer = new GameRenderer(canvas);
    // Preload all SVG sprites immediately so customers never flash legacy placeholders on spawn
    preloadSurfaceTextures(
      CUSTOMER_LIST.map((c) => c.textureUrl ?? '').filter(Boolean),
      320,
    );
    preloadSurfaceTextures(
      [
        ...PET_LIST.map((p) => p.textureUrl ?? ''),
        ...INGREDIENT_LIST.map((i) => i.textureUrl ?? ''),
        ...STATION_VARIANTS.map((v) => v.textureUrl),
        ...DECOR_LIST.map((d) => d.textureUrl ?? ''),
        ...TEA_LIST.map((t) => t.textureUrl ?? ''),
        './textures/plants/pot_dry.svg',
        './textures/plants/pot_wet.svg',
        './textures/trash/spill.svg',
        './textures/trash/cup.svg',
        './textures/trash/crumbs.svg',
      ].filter(Boolean),
      256,
    );
    this.fitCameraToViewport();
    this.lastSize = this.renderer.getSize();
    const onAction = (action: UIAction) => dispatchUIAction(this.state, action, this.bus, this.audio);

    this.toasts = new ToastsTooltipView(uiRoot, onAction);
    this.views = [
      new HudBarView(uiRoot, onAction),
      new BottomBarView(uiRoot, onAction),
      new SeedBrewModalView(uiRoot, onAction),
      new ShopModalView(uiRoot, onAction),
      new SettingsModalView(uiRoot, onAction),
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
    // Place brews waiting in blocked kettles onto any table space that just freed up.
    drainBlockedKettles(this.state, this.bus);
    for (const pos of cust.leftPos) {
      if (maybeSpawnTrash(this.state, pos.gx, pos.gy)) {
        recomputeReputation(this.state);
        this.uiDirty = true;
      }
      if (maybeSpawnDoober(this.state, pos.gx, pos.gy)) {
        this.uiDirty = true;
      }
    }
    updateDoobers(this.state, dtSec, this.bus);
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

    if (this.state.customers.length > 0) {
      this.state.nextTrashTimer += dtSec;
      if (this.state.nextTrashTimer >= TRASH_SPAWN_INTERVAL_SEC) {
        this.state.nextTrashTimer = 0;
        if (spawnTrashRandomly(this.state, this.bus)) recomputeReputation(this.state);
      }
    }

    this.uiTimer += dtSec;
    if (this.uiDirty || this.uiTimer >= 0.12) {
      this.renderUI();
    }

    const placementValid = this.hoverSurface?.side && this.hoverSurface.index !== undefined && isPendingWallPlacement(this.state)
      ? checkWallPlacementValid(this.state, this.hoverSurface.side, this.hoverSurface.index)
      : this.hoverTile
        ? checkPlacementValid(this.state, this.hoverTile.gx, this.hoverTile.gy)
        : null;
    this.renderer.render(
      this.state,
      this.camera,
      this.elapsedSec,
      dtSec,
      this.hoverTile,
      placementValid,
      this.hoverSurface,
    );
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
    // Coalesce bursts (rotation / fullscreen / URL-bar animations fire many).
    if (this.resizeRaf) return;
    this.resizeRaf = requestAnimationFrame(() => {
      this.resizeRaf = 0;
      const prev = this.lastSize;
      const { width, height } = this.renderer.resize();
      // A height-only change with unchanged width is the mobile URL bar
      // showing/hiding: keep the player's zoom/pan. Real rotation or
      // fullscreen changes refit only the zoom, clamped to pan limits.
      const heightOnly = prev.width !== 0 && Math.abs(width - prev.width) <= 2
        && Math.abs(height - prev.height) < 180;
      if (!heightOnly) {
        this.fitCameraToViewport();
        this.camera.offsetX = Math.max(-260, Math.min(260, this.camera.offsetX));
        this.camera.offsetY = Math.max(-200, Math.min(200, this.camera.offsetY));
      }
      this.lastSize = { width, height };
    });
  };
  private onBeforeUnload = (): void => { saveGameState(this.state); };
  private onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') saveGameState(this.state);
  };
  private onContextMenu = (e: Event): void => { e.preventDefault(); };
  private onGestureStart = (e: Event): void => { e.preventDefault(); };
  private onAnyPointerDown = (): void => { this.audio.unlock(); };
  private onRotateBtnClick = (): void => { void toggleFullscreenLandscape(); };

  /** First touch on a coarse-pointer device: go fullscreen + landscape (once). */
  private maybeEnterFullscreenOnce(pointerType: string): void {
    if (this.autoFullscreenTried || pointerType === 'mouse') return;
    this.autoFullscreenTried = true;
    if (isCoarsePointer()) void enterFullscreenLandscape();
  }

  private clampPan(offX: number, offY: number): void {
    this.camera.offsetX = Math.max(-260, Math.min(260, offX));
    this.camera.offsetY = Math.max(-200, Math.min(200, offY));
  }

  private pinchMetrics(): { dist: number; midX: number; midY: number } | null {
    const pts = [...this.activePointers.values()];
    if (pts.length < 2) return null;
    const [a, b] = pts;
    return {
      dist: Math.hypot(b.x - a.x, b.y - a.y),
      midX: (a.x + b.x) / 2,
      midY: (a.y + b.y) / 2,
    };
  }

  private cancelLongPress(): void {
    if (this.longPressTimer !== null) {
      window.clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    this.longPressCandidate = null;
  }

  // Enter Decorate Mode drag-move for an item (fired by tap+hold timer or double-tap).
  // Release places it and closes Decorate Mode when the square is valid (see onPointerUp).
  private activateItemDrag(candidate: LongPressCandidate): void {
    this.lastItemTap = null;
    this.downItemCandidate = null;
    this.state.decorateMode = true;
    this.decorateDrag = { kind: candidate.kind, id: candidate.id, isWall: candidate.isWall, fromLongPress: true };
    this.decorateDragActive = true;
    this.dragMoved = true;
    this.state.selected = { kind: candidate.kind, id: candidate.id };
    this.state.pendingPlacement = candidate.kind === 'station'
      ? { kind: 'move_station', movingStationId: candidate.id }
      : { kind: 'move_pet', movingPetId: candidate.id };
    this.bus.emit({ type: 'sfx', sfx: 'pop' });
    this.uiDirty = true;
  }

  // Long-press on a placed item: enter Decorate Mode and turn the still-held
  // pointer into a drag of that item (release places it, see onPointerUp).
  private scheduleLongPress(candidate: LongPressCandidate): void {
    this.cancelLongPress();
    this.longPressCandidate = candidate;
    this.longPressTimer = window.setTimeout(() => {
      this.longPressTimer = null;
      const c = this.longPressCandidate;
      this.longPressCandidate = null;
      if (!c || !this.dragging || this.dragMoved || this.activePointers.size !== 1) return;
      const pos = this.activePointers.get(c.pointerId);
      if (!pos || Math.hypot(pos.x - c.x, pos.y - c.y) > LONG_PRESS_SLOP_PX) return;
      if (this.state.decorateMode || this.state.pendingPlacement || this.state.activeModal !== 'none') return;
      this.activateItemDrag(c);
    }, LONG_PRESS_MS);
  }

  // Outside Decorate Mode, start move-dragging an item by the chosen gesture:
  // tap+hold (timer) or double-tap (second tap down activates immediately).
  private beginItemGesture(candidate: LongPressCandidate): void {
    if (this.state.moveGesture === 'doubleTap') {
      this.downItemCandidate = candidate;
      const last = this.lastItemTap;
      if (
        last &&
        last.kind === candidate.kind &&
        last.id === candidate.id &&
        Date.now() - last.time <= DOUBLE_TAP_MS &&
        Math.hypot(candidate.x - last.x, candidate.y - last.y) <= DOUBLE_TAP_SLOP_PX
      ) {
        this.activateItemDrag(candidate);
      }
    } else {
      this.scheduleLongPress(candidate);
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    this.audio.startAmbient();
    this.maybeEnterFullscreenOnce(e.pointerType);
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* implicit capture fallback */ }

    if (this.activePointers.size >= 2) {
      this.cancelLongPress();
      this.downItemCandidate = null;
      this.lastItemTap = null;
      const m = this.pinchMetrics();
      if (m && m.dist > 0) {
        this.pinching = true;
        this.dragging = false;
        this.dragMoved = true; // a pinch must never end as a tap
        this.pinchStartDist = m.dist;
        this.pinchStartMidX = m.midX;
        this.pinchStartMidY = m.midY;
        this.pinchStartZoom = this.camera.zoom;
        this.pinchStartCamX = this.camera.offsetX;
        this.pinchStartCamY = this.camera.offsetY;
      }
      return;
    }

    this.dragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragCamX = this.camera.offsetX;
    this.dragCamY = this.camera.offsetY;
    this.decorateDrag = null;
    this.decorateDragActive = false;

    // In Decorate Mode, dragging works right away. Outside it, holding an item
    // (long-press) schedules entry into Decorate Mode drag-move (see scheduleLongPress).
    if (!this.state.pendingPlacement && this.state.activeModal === 'none') {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const size = this.renderer.getSize();
      const hit = hitTestScene(this.state, sx, sy, size.width, size.height, this.camera);
      if (hit.kind === 'station' && hit.id) {
        const st = this.state.stations.find((s) => s.id === hit.id);
        if (st) {
          if (this.state.decorateMode) {
            this.decorateDrag = { kind: 'station', id: st.id, isWall: isWallDecorStation(st) };
          } else {
            this.beginItemGesture({
              pointerId: e.pointerId,
              kind: 'station',
              id: st.id,
              isWall: isWallDecorStation(st),
              x: e.clientX,
              y: e.clientY,
            });
          }
        }
      } else if (hit.kind === 'pet' && hit.id) {
        if (this.state.decorateMode) {
          this.decorateDrag = { kind: 'pet', id: hit.id, isWall: false };
        } else {
          this.beginItemGesture({
            pointerId: e.pointerId,
            kind: 'pet',
            id: hit.id,
            isWall: false,
            x: e.clientX,
            y: e.clientY,
          });
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch: zoom around the gesture + pan with its midpoint.
    if (this.pinching && this.activePointers.size >= 2) {
      const m = this.pinchMetrics();
      if (m && this.pinchStartDist > 0) {
        this.camera.zoom = clampZoom(this.pinchStartZoom * (m.dist / this.pinchStartDist));
        this.clampPan(
          this.pinchStartCamX + (m.midX - this.pinchStartMidX),
          this.pinchStartCamY + (m.midY - this.pinchStartMidY),
        );
      }
      this.hoverTile = null;
      this.hoverSurface = null;
      return;
    }

    // Moving away before the long-press fires cancels it (becomes a pan drag instead).
    if (
      this.longPressCandidate &&
      e.pointerId === this.longPressCandidate.pointerId &&
      Math.hypot(e.clientX - this.longPressCandidate.x, e.clientY - this.longPressCandidate.y) > LONG_PRESS_SLOP_PX
    ) {
      this.cancelLongPress();
    }

    // Hover highlight is a mouse/pen affordance; update live target while dragging in Decorate Mode too.
    if (e.pointerType === 'touch' && !this.decorateDragActive) {
      this.hoverTile = null;
      this.hoverSurface = null;
    } else {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const size = this.renderer.getSize();
      const g = screenToGrid(sx, sy, size.width, size.height, this.camera);
      this.hoverTile = isInBounds(g.gx, g.gy, this.state.gridW, this.state.gridH) ? g : null;
      if (this.state.pendingPlacement?.kind === 'paint_surface' && this.state.pendingPlacement.surfaceSlot) {
        this.hoverSurface = hitTestSurfaceTarget(
          this.state.pendingPlacement.surfaceSlot,
          sx,
          sy,
          size.width,
          size.height,
          this.camera,
          this.state.gridW,
          this.state.gridH,
        );
        if (this.state.pendingPlacement.surfaceSlot !== 'floor') {
          this.hoverTile = null;
        }
      } else if (isPendingWallPlacement(this.state)) {
        this.hoverSurface = hitTestSurfaceTarget(
          'wall',
          sx,
          sy,
          size.width,
          size.height,
          this.camera,
          this.state.gridW,
          this.state.gridH,
        );
        // Also highlight the floor tile directly below the hovered wall segment
        this.hoverTile = this.hoverSurface ? { gx: this.hoverSurface.gx, gy: this.hoverSurface.gy } : null;
      } else {
        this.hoverSurface = null;
      }
    }

    if (!this.dragging || this.activePointers.size !== 1) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    // Fingers drift more than a mouse, so taps need a larger stillness slop.
    const threshold = e.pointerType === 'touch' ? 12 : 6;
    if (Math.hypot(dx, dy) > threshold) {
      this.dragMoved = true;
      if (this.decorateDrag) {
        if (!this.decorateDragActive) {
          this.decorateDragActive = true;
          this.state.selected = { kind: this.decorateDrag.kind, id: this.decorateDrag.id };
          this.state.pendingPlacement = this.decorateDrag.kind === 'station'
            ? { kind: 'move_station', movingStationId: this.decorateDrag.id }
            : { kind: 'move_pet', movingPetId: this.decorateDrag.id };
          this.uiDirty = true;
        }
        // Keep updating hovered tile/wall under touch drags as well
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const size = this.renderer.getSize();
        if (this.decorateDrag.isWall) {
          this.hoverSurface = hitTestSurfaceTarget(
            'wall',
            sx,
            sy,
            size.width,
            size.height,
            this.camera,
            this.state.gridW,
            this.state.gridH,
          );
          this.hoverTile = this.hoverSurface ? { gx: this.hoverSurface.gx, gy: this.hoverSurface.gy } : null;
        } else {
          const g = screenToGrid(sx, sy, size.width, size.height, this.camera);
          this.hoverTile = isInBounds(g.gx, g.gy, this.state.gridW, this.state.gridH) ? g : null;
          this.hoverSurface = null;
        }
      } else {
        this.clampPan(this.dragCamX + dx, this.dragCamY + dy);
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.cancelLongPress();
    const wasPinching = this.pinching;
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) this.pinching = false;
    if (wasPinching) {
      // Gesture ended in a pinch: never fire the tap underneath it, and
      // cancel the remaining finger's drag so its lift doesn't tap either.
      this.dragging = false;
      this.dragMoved = true;
      this.decorateDrag = null;
      this.decorateDragActive = false;
      return;
    }
    if (!this.dragging) return;
    this.dragging = false;

    if (this.decorateDrag && this.decorateDragActive) {
      const dd = this.decorateDrag;
      this.decorateDrag = null;
      this.decorateDragActive = false;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const size = this.renderer.getSize();
      let placed = false;
      if (dd.isWall) {
        const target = hitTestSurfaceTarget(
          'wall',
          sx,
          sy,
          size.width,
          size.height,
          this.camera,
          this.state.gridW,
          this.state.gridH,
        );
        if (target && target.side && target.index !== undefined) {
          placed = moveWallDecor(this.state, dd.id, target.side, target.index, this.bus);
        }
      } else {
        const g = screenToGrid(sx, sy, size.width, size.height, this.camera);
        if (isInBounds(g.gx, g.gy, this.state.gridW, this.state.gridH)) {
          placed = dd.kind === 'station'
            ? moveStation(this.state, dd.id, g.gx, g.gy, this.bus)
            : movePet(this.state, dd.id, g.gx, g.gy, this.bus);
        }
      }
      this.state.pendingPlacement = null;
      this.hoverSurface = null;
      // A long-press drag that lands on a valid square finishes by leaving Decorate Mode.
      // (Invalid drop: item stays put and Decorate Mode remains so it can be dragged again.)
      if (dd.fromLongPress && placed) {
        this.state.decorateMode = false;
        this.state.selected = { kind: 'none', id: null };
      }
      this.uiDirty = true;
      return;
    }

    this.decorateDrag = null;
    this.decorateDragActive = false;
    if (this.dragMoved) {
      this.downItemCandidate = null;
      return;
    }
    // Record a completed tap on an item so a quick second tap can start drag-move.
    if (this.state.moveGesture === 'doubleTap' && this.downItemCandidate) {
      this.lastItemTap = { ...this.downItemCandidate, time: Date.now() };
    }
    this.downItemCandidate = null;
    const rect = this.canvas.getBoundingClientRect();
    handleSceneClick(this.state, this.renderer, e.clientX - rect.left, e.clientY - rect.top, this.camera, this.bus);
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0012);
    this.camera.zoom = clampZoom(this.camera.zoom * factor);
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
      const k = MIX_GAME_ENABLED
        ? this.state.stations.find(
            (s) => s.type === 'kettle' && s.kettle && s.kettle.teaId && !s.kettle.ready && !s.kettle.mixAttempted,
          )
        : undefined;
      if (k) {
        e.preventDefault();
        this.audio.unlock();
        tapMix(this.state, k.id, this.bus);
      } else {
        const readyK = this.state.stations.find((s) => s.type === 'kettle' && s.kettle?.ready);
        if (readyK) {
          e.preventDefault();
          collectBrew(this.state, readyK.id, this.bus);
        } else if ((this.state.registerPendingCoins ?? 0) > 0) {
          e.preventDefault();
          collectRegister(this.state, this.bus);
        }
      }
    }
  };

  private onBlur = (): void => { this.onPointerCancel(); };

  private onPointerCancel = (e?: PointerEvent): void => {
    this.cancelLongPress();
    this.downItemCandidate = null;
    this.lastItemTap = null;
    if (e) this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) this.pinching = false;
    this.dragging = false;
    if (this.decorateDragActive) {
      this.state.pendingPlacement = null;
      this.hoverSurface = null;
      this.uiDirty = true;
    }
    this.decorateDrag = null;
    this.decorateDragActive = false;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.addEventListener('fullscreenchange', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    try { screen.orientation?.addEventListener('change', this.onResize); } catch { /* unsupported */ }
    window.addEventListener('beforeunload', this.onBeforeUnload);
    window.addEventListener('pagehide', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pointerdown', this.onAnyPointerDown);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    // iOS Safari page-zoom gestures (mouse/trackpad pinch goes through wheel).
    document.addEventListener('gesturestart', this.onGestureStart, { passive: false });
    this.rotateBtn = document.getElementById('rotate-fullscreen-btn') as HTMLButtonElement | null;
    this.rotateBtn?.addEventListener('click', this.onRotateBtnClick);
  }

  destroy(): void {
    this.cancelLongPress();
    cancelAnimationFrame(this.rafId);
    if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
    this.audio.stopAmbient();
    saveGameState(this.state);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.removeEventListener('fullscreenchange', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    try { screen.orientation?.removeEventListener('change', this.onResize); } catch { /* unsupported */ }
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    window.removeEventListener('pagehide', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointerdown', this.onAnyPointerDown);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('gesturestart', this.onGestureStart);
    this.rotateBtn?.removeEventListener('click', this.onRotateBtnClick);
    this.activePointers.clear();
    for (const v of this.views) v.destroy();
    this.bus.clear();
  }
}
