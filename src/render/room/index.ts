import { DOOR_GRID_X, DOOR_GRID_Y, TILE_H, TILE_W } from '../../contracts/constants';
import type { EdgeStyleId, FloorStyleId, WallStyleId } from '../../contracts/ids';
import type { CameraState, GridPos, SurfaceTarget } from '../../contracts/types';
import { getTileDiamond, gridToScreen, isInBounds } from '../../core/iso-math';
import {
  DEFAULT_EDGE_STYLE,
  DEFAULT_FLOOR_STYLE,
  DEFAULT_WALL_STYLE,
  getEdgeStyle,
  getFloorStyle,
  getWallStyle,
} from '../../data/surfaces';
import { drawTexturedParallelogram, getSurfaceTexture } from './textures';

export function drawRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  timeSec: number,
): void {
  // Golden-hour enchanted meadow sky surrounding the floating cottage room
  const sky = ctx.createLinearGradient(0, 0, 0, viewHeight);
  sky.addColorStop(0, '#5a3f68');
  sky.addColorStop(0.32, '#8b5c78');
  sky.addColorStop(0.62, '#c98878');
  sky.addColorStop(1, '#4b2f24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Soft twilight stars in upper sky
  for (let i = 0; i < 24; i += 1) {
    const sx = (i * 173.7) % viewWidth;
    const sy = ((i * 89.3) % (viewHeight * 0.42)) + 12;
    const twinkle = 0.25 + Math.sin(timeSec * 1.8 + i * 1.3) * 0.22;
    ctx.fillStyle = `rgba(255, 244, 200, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling storybook hills silhouette behind the cottage
  ctx.fillStyle = 'rgba(62, 74, 58, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, viewHeight);
  ctx.quadraticCurveTo(viewWidth * 0.25, viewHeight * 0.58, viewWidth * 0.52, viewHeight * 0.72);
  ctx.quadraticCurveTo(viewWidth * 0.78, viewHeight * 0.52, viewWidth, viewHeight * 0.7);
  ctx.lineTo(viewWidth, viewHeight);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(46, 56, 42, 0.65)';
  ctx.beginPath();
  ctx.moveTo(0, viewHeight);
  ctx.quadraticCurveTo(viewWidth * 0.18, viewHeight * 0.74, viewWidth * 0.46, viewHeight * 0.8);
  ctx.quadraticCurveTo(viewWidth * 0.8, viewHeight * 0.66, viewWidth, viewHeight * 0.82);
  ctx.lineTo(viewWidth, viewHeight);
  ctx.closePath();
  ctx.fill();

  // Warm ambient vignette around edges for rich storybook framing
  const vig = ctx.createRadialGradient(
    viewWidth * 0.5, viewHeight * 0.5, Math.min(viewWidth, viewHeight) * 0.25,
    viewWidth * 0.5, viewHeight * 0.5, Math.max(viewWidth, viewHeight) * 0.75,
  );
  vig.addColorStop(0, 'rgba(255, 232, 185, 0.08)');
  vig.addColorStop(1, 'rgba(20, 10, 8, 0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Drifting golden firefly motes
  for (let i = 0; i < 8; i += 1) {
    const x = ((i * 211 + timeSec * (9 + i * 1.8)) % (viewWidth + 60)) - 30;
    const spanY = Math.max(120, viewHeight * 0.82);
    const y = ((((i * 137 + Math.sin(timeSec * 0.8 + i) * 36) % spanY) + spanY) % spanY) + 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
    g.addColorStop(0, 'rgba(255, 240, 165, 0.65)');
    g.addColorStop(1, 'rgba(255, 240, 165, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

export interface RoomSurfaceMaps {
  floorTiles: Record<string, FloorStyleId>;
  wallSegments: Record<string, WallStyleId>;
  edgeSegments: Record<string, EdgeStyleId>;
}

export function drawRoomFloorAndWalls(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  camera: CameraState,
  timeSec: number,
  hoverTile: GridPos | null,
  placementValid: boolean | null,
  showGridLines: boolean,
  surfaces: RoomSurfaceMaps,
  gridW: number,
  gridH: number,
  hoverSurface: SurfaceTarget | null = null,
): void {
  const z = camera.zoom;
  const hw = TILE_W * 0.5 * z;
  const hh = TILE_H * 0.5 * z;
  const wallH = 142 * z;
  const wainH = 44 * z;
  const thick = 20 * z;

  const backCorner = gridToScreen(0, 0, viewWidth, viewHeight, camera);
  const topPt = { x: backCorner.x, y: backCorner.y - hh };
  const leftEdge = gridToScreen(0, gridH - 1, viewWidth, viewHeight, camera);
  const leftCorner = { x: leftEdge.x - hw, y: leftEdge.y };
  const rightEdge = gridToScreen(gridW - 1, 0, viewWidth, viewHeight, camera);
  const rightCorner = { x: rightEdge.x + hw, y: rightEdge.y };
  const frontEdge = gridToScreen(gridW - 1, gridH - 1, viewWidth, viewHeight, camera);
  const frontCorner = { x: frontEdge.x, y: frontEdge.y + hh };

  // Soft ground shadow beneath the floating cottage diorama
  ctx.save();
  ctx.fillStyle = 'rgba(18, 8, 4, 0.45)';
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y + 34 * z);
  ctx.lineTo(frontCorner.x, frontCorner.y + 42 * z);
  ctx.lineTo(rightCorner.x, rightCorner.y + 34 * z);
  ctx.lineTo(topPt.x, topPt.y + 20 * z);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Helper to draw one individual wall line segment (wallpaper + wainscoting + rail)
  const drawWallSegment = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    styleId: WallStyleId,
    shade: boolean,
    isHovered: boolean,
  ) => {
    const ws = getWallStyle(styleId);
    const wpTex = getSurfaceTexture(ws.textures.wallpaper, 512);
    const wnTex = getSurfaceTexture(ws.textures.wainscot, 512);

    // Upper wallpaper band
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, b.y - wallH);
    ctx.lineTo(a.x, a.y - wallH);
    ctx.closePath();
    ctx.clip();

    if (wpTex) {
      drawTexturedParallelogram(
        ctx,
        wpTex,
        { x: a.x, y: a.y - wallH },
        { x: b.x, y: b.y - wallH },
        a,
        0.5,
        2,
      );
    } else {
      ctx.fillStyle = shade ? ws.fallbackRight : ws.fallbackLeft;
      ctx.fill();
    }
    if (shade) {
      ctx.fillStyle = 'rgba(32, 18, 8, 0.14)';
      ctx.fill();
    }
    ctx.restore();

    // Lower wainscoting band
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, b.y - wainH);
    ctx.lineTo(a.x, a.y - wainH);
    ctx.closePath();
    ctx.clip();

    if (wnTex) {
      drawTexturedParallelogram(
        ctx,
        wnTex,
        { x: a.x, y: a.y - wainH },
        { x: b.x, y: b.y - wainH },
        a,
        0.5,
        1,
      );
      if (shade) {
        ctx.fillStyle = 'rgba(24, 12, 6, 0.18)';
        ctx.fill();
      }
    } else {
      ctx.fillStyle = shade ? ws.wainscotRight : ws.wainscotLeft;
      ctx.fill();
    }
    ctx.restore();

    // Subtle divider seam when showing grid lines
    if (showGridLines) {
      ctx.strokeStyle = 'rgba(255, 240, 195, 0.36)';
      ctx.lineWidth = 1.2 * z;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x, a.y - wallH);
      ctx.stroke();
    }

    // Molded chair rail
    ctx.strokeStyle = ws.railColor;
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - wainH);
    ctx.lineTo(b.x, b.y - wainH);
    ctx.stroke();

    // Bottom baseboard stroke
    ctx.strokeStyle = ws.beamColor;
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Paint-mode highlight on hovered wall line
    if (isHovered) {
      ctx.fillStyle = 'rgba(255, 244, 175, 0.32)';
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y - wallH);
      ctx.lineTo(a.x, a.y - wallH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };

  // ---- Back-left wall: individually customizable wall line segments ----
  for (let gy = 0; gy < gridH; gy += 1) {
    const c = gridToScreen(0, gy, viewWidth, viewHeight, camera);
    const pts = getTileDiamond(c.x, c.y, z);
    const key = `L:${gy}`;
    const styleId = surfaces.wallSegments[key] ?? DEFAULT_WALL_STYLE;
    const isHov = hoverSurface?.slot === 'wall' && hoverSurface.key === key;
    drawWallSegment(pts[3], pts[0], styleId, false, isHov);
  }

  // ---- Back-right wall: individually customizable wall line segments ----
  for (let gx = 0; gx < gridW; gx += 1) {
    const c = gridToScreen(gx, 0, viewWidth, viewHeight, camera);
    const pts = getTileDiamond(c.x, c.y, z);
    const key = `R:${gx}`;
    const styleId = surfaces.wallSegments[key] ?? DEFAULT_WALL_STYLE;
    const isHov = hoverSurface?.slot === 'wall' && hoverSurface.key === key;
    drawWallSegment(pts[0], pts[1], styleId, true, isHov);
  }

  // ---- Timber wall beams & crown molding ----
  ctx.strokeStyle = getWallStyle(surfaces.wallSegments['L:0'] ?? DEFAULT_WALL_STYLE).beamColor;
  ctx.lineWidth = 7 * z;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y - wallH);
  ctx.moveTo(topPt.x, topPt.y);
  ctx.lineTo(topPt.x, topPt.y - wallH);
  ctx.moveTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y - wallH);
  ctx.lineTo(topPt.x, topPt.y - wallH);
  ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
  ctx.stroke();

  // ---- Arched Fairy Window on left wall ----
  const wx = (leftCorner.x + topPt.x) * 0.5;
  const wy = (leftCorner.y + topPt.y) * 0.5 - wallH * 0.56;
  ctx.save();
  ctx.beginPath();
  ctx.arc(wx, wy - 14 * z, 31 * z, Math.PI, 0);
  ctx.lineTo(wx + 31 * z, wy + 28 * z);
  ctx.lineTo(wx - 31 * z, wy + 28 * z);
  ctx.closePath();
  const wSky = ctx.createLinearGradient(wx, wy - 45 * z, wx, wy + 28 * z);
  wSky.addColorStop(0, '#72c2eb');
  wSky.addColorStop(0.65, '#ffeab0');
  wSky.addColorStop(1, '#ffcfa0');
  ctx.fillStyle = wSky;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Distant emerald meadow hill & clouds outside window
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.arc(wx + 12 * z, wy - 16 * z, 11 * z, 0, Math.PI * 2);
  ctx.arc(wx + 22 * z, wy - 13 * z, 9 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6db36b';
  ctx.beginPath();
  ctx.arc(wx - 10 * z, wy + 34 * z, 28 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4e9150';
  ctx.beginPath();
  ctx.arc(wx + 22 * z, wy + 36 * z, 26 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Wooden mullions & arched frame
  ctx.strokeStyle = '#5c3014';
  ctx.lineWidth = 4.5 * z;
  ctx.stroke();
  ctx.lineWidth = 2.8 * z;
  ctx.beginPath();
  ctx.moveTo(wx, wy - 45 * z);
  ctx.lineTo(wx, wy + 28 * z);
  ctx.moveTo(wx - 31 * z, wy + 2 * z);
  ctx.lineTo(wx + 31 * z, wy + 2 * z);
  ctx.stroke();
  ctx.restore();

  // ---- Hanging apothecary shelf & menu board on right wall ----
  const dxR = rightCorner.x - topPt.x;
  const dyR = rightCorner.y - topPt.y;
  const slopeR = dxR !== 0 ? dyR / dxR : 0.5;

  const drawWallPanel = (frac: number, width: number, height: number, yOff: number, bg: string, border: string) => {
    const cx = topPt.x + dxR * frac;
    const cy = topPt.y + dyR * frac - yOff * z;
    const x0 = cx - width * 0.5 * z;
    const y0 = cy - width * 0.5 * z * slopeR - height * 0.5 * z;
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + width * z, y0 + width * z * slopeR);
    ctx.lineTo(x0 + width * z, y0 + width * z * slopeR + height * z);
    ctx.lineTo(x0, y0 + height * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return { x0, y0 };
  };

  // Menu chalkboard
  const board = drawWallPanel(0.32, 62, 44, 92, '#3c4c42', '#5b3115');
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
  ctx.lineWidth = 1.6 * z;
  for (let row = 0; row < 3; row += 1) {
    const oy = (12 + row * 10) * z;
    ctx.beginPath();
    ctx.moveTo(board.x0 + 8 * z, board.y0 + oy + 8 * z * slopeR);
    ctx.lineTo(board.x0 + 52 * z, board.y0 + oy + 52 * z * slopeR);
    ctx.stroke();
  }

  // Hanging shelf with tiny tea jars
  const shX = topPt.x + dxR * 0.72;
  const shY = topPt.y + dyR * 0.72 - 82 * z;
  ctx.strokeStyle = '#5b3115';
  ctx.lineWidth = 5 * z;
  ctx.beginPath();
  ctx.moveTo(shX - 30 * z, shY - 30 * z * slopeR);
  ctx.lineTo(shX + 30 * z, shY + 30 * z * slopeR);
  ctx.stroke();
  const jarColors = ['#e86480', '#7cc48b', '#9e88d4', '#f2be4c'];
  jarColors.forEach((jc, idx) => {
    const ox = (-20 + idx * 13) * z;
    const jx = shX + ox;
    const jy = shY + ox * slopeR - 4 * z;
    ctx.fillStyle = jc;
    ctx.strokeStyle = '#47240f';
    ctx.lineWidth = 1.5 * z;
    ctx.beginPath();
    ctx.roundRect(jx - 4.5 * z, jy - 12 * z, 9 * z, 11 * z, 3 * z);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe59c';
    ctx.fillRect(jx - 3.5 * z, jy - 15 * z, 7 * z, 3 * z);
  });

  // ---- Garland of warm brass fairy lights ----
  ctx.strokeStyle = 'rgba(72, 36, 16, 0.65)';
  ctx.lineWidth = 1.6 * z;
  for (let side = 0; side < 2; side += 1) {
    const a = side === 0 ? leftCorner : topPt;
    const b = side === 0 ? topPt : rightCorner;
    ctx.beginPath();
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      const lx = a.x + (b.x - a.x) * t;
      const ly = a.y + (b.y - a.y) * t - wallH + (12 + Math.sin(t * Math.PI) * 18) * z;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    for (let i = 1; i < 8; i += 1) {
      const t = i / 8;
      const lx = a.x + (b.x - a.x) * t;
      const ly = a.y + (b.y - a.y) * t - wallH + (14 + Math.sin(t * Math.PI) * 18) * z;
      const pulse = 0.55 + Math.sin(timeSec * 2.4 + i + side * 3) * 0.35;
      const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12 * z);
      halo.addColorStop(0, `rgba(255, 240, 155, ${pulse})`);
      halo.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, 12 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2 * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Per-tile affine-wrapped seamless floor ----
  for (let gy = 0; gy < gridH; gy += 1) {
    for (let gx = 0; gx < gridW; gx += 1) {
      const c = gridToScreen(gx, gy, viewWidth, viewHeight, camera);
      const pts = getTileDiamond(c.x, c.y, z);
      const even = (gx + gy) % 2 === 0;
      const floorStyle = getFloorStyle(surfaces.floorTiles[`${gx},${gy}`] ?? DEFAULT_FLOOR_STYLE);
      const tileTex = getSurfaceTexture(even ? floorStyle.textures.tileA : floorStyle.textures.tileB, 512);

      if (tileTex) {
        // Map flat square tile onto the isometric diamond: top -> right, top -> left
        drawTexturedParallelogram(ctx, tileTex, pts[0], pts[1], pts[3], 1, 1);
      } else {
        ctx.fillStyle = even ? floorStyle.fallbackLight : floorStyle.fallbackDark;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.closePath();
        ctx.fill();
      }

      // Ambient occlusion shadow along back walls
      if (gx === 0 || gy === 0) {
        ctx.fillStyle = 'rgba(42, 18, 6, 0.14)';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.closePath();
        ctx.fill();
      }

      // Optional placement grid outline (subtle normally, bright in decorate mode)
      ctx.strokeStyle = showGridLines ? 'rgba(255, 240, 195, 0.58)' : 'rgba(54, 28, 12, 0.18)';
      ctx.lineWidth = (showGridLines ? 1.8 : 0.9) * z;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.stroke();

      // Floor tile hover highlight when painting floors
      const isFloorHov = hoverSurface?.slot === 'floor' && hoverSurface.key === `${gx},${gy}`;
      if (isFloorHov) {
        ctx.fillStyle = 'rgba(255, 244, 175, 0.45)';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff5b8';
        ctx.lineWidth = 2.6 * z;
        ctx.stroke();
      }

      // Floor slab edge trim (individually customizable per front segment)
      if (gy === gridH - 1) {
        const edgeKey = `L:${gx}`;
        const edgeStyle = getEdgeStyle(surfaces.edgeSegments[edgeKey] ?? DEFAULT_EDGE_STYLE);
        const edgeTex = getSurfaceTexture(edgeStyle.textures.trim, 512);
        const isEdgeHov = hoverSurface?.slot === 'edge' && hoverSurface.key === edgeKey;
        if (edgeTex) {
          drawTexturedParallelogram(
            ctx,
            edgeTex,
            pts[3],
            pts[2],
            { x: pts[3].x, y: pts[3].y + thick },
            1,
            1,
          );
        } else {
          ctx.fillStyle = edgeStyle.fallbackLeft;
          ctx.beginPath();
          ctx.moveTo(pts[3].x, pts[3].y);
          ctx.lineTo(pts[2].x, pts[2].y);
          ctx.lineTo(pts[2].x, pts[2].y + thick);
          ctx.lineTo(pts[3].x, pts[3].y + thick);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = isEdgeHov ? '#fff5b8' : edgeStyle.strokeColor;
        ctx.lineWidth = (isEdgeHov ? 2.6 : 1.2) * z;
        ctx.beginPath();
        ctx.moveTo(pts[3].x, pts[3].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[2].x, pts[2].y + thick);
        ctx.lineTo(pts[3].x, pts[3].y + thick);
        ctx.closePath();
        if (isEdgeHov) {
          ctx.fillStyle = 'rgba(255, 244, 175, 0.36)';
          ctx.fill();
        }
        ctx.stroke();
      }
      if (gx === gridW - 1) {
        const edgeKey = `R:${gy}`;
        const edgeStyle = getEdgeStyle(surfaces.edgeSegments[edgeKey] ?? DEFAULT_EDGE_STYLE);
        const edgeTex = getSurfaceTexture(edgeStyle.textures.trim, 512);
        const isEdgeHov = hoverSurface?.slot === 'edge' && hoverSurface.key === edgeKey;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[1].x, pts[1].y + thick);
        ctx.lineTo(pts[2].x, pts[2].y + thick);
        ctx.closePath();
        ctx.clip();
        if (edgeTex) {
          drawTexturedParallelogram(
            ctx,
            edgeTex,
            pts[2],
            pts[1],
            { x: pts[2].x, y: pts[2].y + thick },
            1,
            1,
          );
          // Shade right edge for 3D depth
          ctx.fillStyle = 'rgba(20, 10, 4, 0.24)';
          ctx.fill();
        } else {
          ctx.fillStyle = edgeStyle.fallbackRight;
          ctx.fill();
        }
        if (isEdgeHov) {
          ctx.fillStyle = 'rgba(255, 244, 175, 0.36)';
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = isEdgeHov ? '#fff5b8' : edgeStyle.strokeColor;
        ctx.lineWidth = (isEdgeHov ? 2.6 : 1.2) * z;
        ctx.beginPath();
        ctx.moveTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[1].x, pts[1].y + thick);
        ctx.lineTo(pts[2].x, pts[2].y + thick);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  // ---- Golden sunbeam pouring from the arched window ----
  const beam = ctx.createLinearGradient(wx, wy + 24 * z, wx + 185 * z, wy + 225 * z);
  beam.addColorStop(0, 'rgba(255, 240, 178, 0.24)');
  beam.addColorStop(1, 'rgba(255, 240, 178, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(wx - 26 * z, wy + 26 * z);
  ctx.lineTo(wx + 26 * z, wy + 26 * z);
  ctx.lineTo(wx + 210 * z, wy + 220 * z);
  ctx.lineTo(wx + 80 * z, wy + 230 * z);
  ctx.closePath();
  ctx.fill();

  // ---- Ornate burgundy & gold welcome mat at front door ----
  const mat = gridToScreen(DOOR_GRID_X, DOOR_GRID_Y, viewWidth, viewHeight, camera);
  const mp = getTileDiamond(mat.x, mat.y, z * 0.72);
  ctx.fillStyle = '#99283e';
  ctx.beginPath();
  ctx.moveTo(mp[0].x, mp[0].y);
  ctx.lineTo(mp[1].x, mp[1].y);
  ctx.lineTo(mp[2].x, mp[2].y);
  ctx.lineTo(mp[3].x, mp[3].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e6b145';
  ctx.lineWidth = 2.6 * z;
  ctx.stroke();

  // Hover / placement tile highlight
  if (hoverTile && isInBounds(hoverTile.gx, hoverTile.gy)) {
    const hc = gridToScreen(hoverTile.gx, hoverTile.gy, viewWidth, viewHeight, camera);
    const hp = getTileDiamond(hc.x, hc.y, z);
    ctx.fillStyle = placementValid === true
      ? 'rgba(116, 214, 98, 0.5)'
      : placementValid === false
        ? 'rgba(218, 68, 58, 0.5)'
        : 'rgba(255, 246, 200, 0.25)';
    ctx.strokeStyle = placementValid === true
      ? '#d8ffbd'
      : placementValid === false
        ? '#ffc4bf'
        : 'rgba(255, 244, 195, 0.55)';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(hp[0].x, hp[0].y);
    ctx.lineTo(hp[1].x, hp[1].y);
    ctx.lineTo(hp[2].x, hp[2].y);
    ctx.lineTo(hp[3].x, hp[3].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
