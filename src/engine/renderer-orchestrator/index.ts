import type { CameraState, GameState, GridPos, ParticleKind, SurfaceTarget } from '../../contracts/types';
import { MIX_GAME_ENABLED } from '../../contracts/constants';
import { depthKey, gridToScreen } from '../../core/iso-math';
import { getDecor } from '../../data/decor';
import { isWallDecorStation } from '../../systems/economy';
import { FxLayer } from '../../render/fx';
import { drawMixBarOverlay, getMixBarRect, isPointInMixBar } from '../../render/minigame-overlay';
import { drawRoomBackdrop, drawRoomFloorAndWalls } from '../../render/room';
import { drawCustomer, drawDoober, drawPet, drawTrash } from '../../render/sprites-entities';
import { drawStation } from '../../render/sprites-stations';

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private fx = new FxLayer();
  private viewWidth = 800;
  private viewHeight = 600;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.resize();
  }

  resize(): { width: number; height: number } {
    const rect = this.canvas.getBoundingClientRect();
    const parent = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, rect.width || parent?.width || window.innerWidth);
    const h = Math.max(240, rect.height || parent?.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.viewWidth = w;
    this.viewHeight = h;
    return { width: w, height: h };
  }

  getSize(): { width: number; height: number } {
    return { width: this.viewWidth, height: this.viewHeight };
  }

  spawnBurstAtGrid(gx: number, gy: number, camera: CameraState, kind: ParticleKind, color: string, count = 8): void {
    const p = gridToScreen(gx, gy, this.viewWidth, this.viewHeight, camera);
    this.fx.spawnBurst(p.x, p.y - 24 * camera.zoom, kind, color, count);
  }

  spawnTextAtGrid(gx: number, gy: number, camera: CameraState, text: string, color: string, scale = 1): void {
    const p = gridToScreen(gx, gy, this.viewWidth, this.viewHeight, camera);
    this.fx.spawnText(p.x, p.y - 44 * camera.zoom, text, color, scale);
  }

  hitTestMixBars(state: GameState, sx: number, sy: number, camera: CameraState): string | null {
    if (!MIX_GAME_ENABLED) return null;
    for (const st of state.stations) {
      const k = st.type === 'kettle' ? st.kettle : undefined;
      if (!k || !k.teaId || k.ready || k.mixAttempted) continue;
      const p = gridToScreen(st.gx, st.gy, this.viewWidth, this.viewHeight, camera);
      if (isPointInMixBar(sx, sy, getMixBarRect(p.x, p.y, camera.zoom))) {
        return st.id;
      }
    }
    return null;
  }

  render(
    state: GameState,
    camera: CameraState,
    timeSec: number,
    dtSec: number,
    hoverTile: GridPos | null,
    placementValid: boolean | null,
    hoverSurface: SurfaceTarget | null = null,
  ): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const wallDecor = state.stations.filter((st) => isWallDecorStation(st));
    const selectedStationId = state.selected.kind === 'station' ? state.selected.id : null;
    const hasBottledTea = state.teaInventory.length > 0 && !state.decorateMode;
    // Item being moved (long-press drag, Decorate drag, or shop Place): follows the cursor.
    const pending = state.pendingPlacement;
    const draggedStationId = pending?.kind === 'move_station' ? (pending.movingStationId ?? null) : null;
    const draggedPetId = pending?.kind === 'move_pet' ? (pending.movingPetId ?? null) : null;
    const dragAlpha = 0.68 + 0.22 * (0.5 + 0.5 * Math.sin(timeSec * 10));

    drawRoomBackdrop(ctx, this.viewWidth, this.viewHeight, timeSec);
    drawRoomFloorAndWalls(
      ctx,
      this.viewWidth,
      this.viewHeight,
      camera,
      timeSec,
      hoverTile,
      placementValid,
      state.decorateMode || state.pendingPlacement !== null,
      {
        floorTiles: state.floorTiles,
        wallSegments: state.wallSegments,
        edgeSegments: state.edgeSegments,
      },
      state.gridW,
      state.gridH,
      hoverSurface,
      wallDecor,
      selectedStationId,
      draggedStationId,
    );

    const drawables: Array<{ key: number; draw: () => void }> = [];
    for (const st of state.stations) {
      if (isWallDecorStation(st)) continue;
      const walkable = st.type === 'decor' && !!st.decorId && getDecor(st.decorId).walkable;
      const isSel = state.selected.kind === 'station' && state.selected.id === st.id;
      const isDragged = st.id === draggedStationId;
      const drawGx = isDragged && hoverTile ? hoverTile.gx : st.gx;
      const drawGy = isDragged && hoverTile ? hoverTile.gy : st.gy;
      drawables.push({
        key: depthKey(drawGx, drawGy, walkable ? -10 : 0),
        draw: () => {
          const p = gridToScreen(drawGx, drawGy, this.viewWidth, this.viewHeight, camera);
          if (isDragged) {
            // Lifted, lightened and flashing while it follows the cursor.
            ctx.save();
            ctx.globalAlpha = dragAlpha;
            drawStation(ctx, st, p.x, p.y - 12 * camera.zoom, camera.zoom, timeSec, true);
            ctx.restore();
          } else {
            drawStation(ctx, st, p.x, p.y, camera.zoom, timeSec, isSel, hasBottledTea, state.registerPendingCoins ?? 0);
          }
        },
      });
    }
    for (const tr of state.trash) {
      drawables.push({
        key: depthKey(tr.gx, tr.gy, -5),
        draw: () => {
          const p = gridToScreen(tr.gx, tr.gy, this.viewWidth, this.viewHeight, camera);
          drawTrash(ctx, tr, p.x, p.y, camera.zoom, timeSec);
        },
      });
    }
    for (const db of state.doobers) {
      drawables.push({
        key: depthKey(db.gx, db.gy, -3),
        draw: () => {
          const p = gridToScreen(db.gx, db.gy, this.viewWidth, this.viewHeight, camera);
          drawDoober(ctx, db, p.x, p.y, camera.zoom, timeSec);
        },
      });
    }
    for (const pet of state.pets) {
      const isSel = state.selected.kind === 'pet' && state.selected.id === pet.id;
      const isDragged = pet.id === draggedPetId;
      const drawGx = isDragged && hoverTile ? hoverTile.gx : pet.gx;
      const drawGy = isDragged && hoverTile ? hoverTile.gy : pet.gy;
      drawables.push({
        key: depthKey(drawGx, drawGy, 2),
        draw: () => {
          const p = gridToScreen(drawGx, drawGy, this.viewWidth, this.viewHeight, camera);
          if (isDragged) {
            ctx.save();
            ctx.globalAlpha = dragAlpha;
            drawPet(ctx, pet, p.x, p.y - 12 * camera.zoom, camera.zoom, timeSec, true);
            ctx.restore();
          } else {
            drawPet(ctx, pet, p.x, p.y, camera.zoom, timeSec, isSel);
          }
        },
      });
    }
    for (const cust of state.customers) {
      const isSel = state.selected.kind === 'customer' && state.selected.id === cust.id;
      drawables.push({
        key: depthKey(cust.gx, cust.gy, 4),
        draw: () => {
          const p = gridToScreen(cust.gx, cust.gy, this.viewWidth, this.viewHeight, camera);
          drawCustomer(ctx, cust, p.x, p.y, camera.zoom, timeSec, isSel);
        },
      });
    }

    drawables.sort((a, b) => a.key - b.key);
    for (const d of drawables) d.draw();

    // Active kettle mix bars always render on top
    for (const st of state.stations) {
      if (st.type !== 'kettle') continue;
      const p = gridToScreen(st.gx, st.gy, this.viewWidth, this.viewHeight, camera);
      drawMixBarOverlay(ctx, st, p.x, p.y, camera.zoom, timeSec);
    }

    this.fx.update(dtSec);
    this.fx.draw(ctx);
  }
}
