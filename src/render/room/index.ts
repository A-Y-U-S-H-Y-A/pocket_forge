import { FLOOR_SLAB_HEIGHT, TILE_H, TILE_W } from '../../contracts/constants';
import type { EdgeStyleId, FloorStyleId, WallStyleId } from '../../contracts/ids';
import type { CameraState, GridPos, StationEntity, SurfaceTarget } from '../../contracts/types';
import { getTileDiamond, gridToScreen, isInBounds } from '../../core/iso-math';
import { getDecor } from '../../data/decor';
import {
  DEFAULT_EDGE_STYLE,
  DEFAULT_FLOOR_STYLE,
  DEFAULT_WALL_STYLE,
  getEdgeStyle,
  getFloorStyle,
  getWallStyle,
} from '../../data/surfaces';
import { drawTexturedParallelogram, getSurfaceTexture } from './textures';
import {
  createWallFrame,
  drawExtrudedApothecaryCabinet,
  drawExtrudedDoor,
  drawExtrudedMenuBoard,
  drawExtrudedWindow,
} from './wall-furniture';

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
  wallDecor: StationEntity[] = [],
  selectedStationId: string | null = null,
  draggedStationId: string | null = null,
): void {
  const z = camera.zoom;
  const hw = TILE_W * 0.5 * z;
  const hh = TILE_H * 0.5 * z;
  const wallH = 142 * z;
  const wainH = 44 * z;
  // Perpendicular thickness of the outer cut-away shell matching the wall & floor edges
  const shellT = FLOOR_SLAB_HEIGHT * z;
  const isoSlope = TILE_H / TILE_W;
  const slabDrop = shellT * Math.hypot(1, isoSlope);

  const backCorner = gridToScreen(0, 0, viewWidth, viewHeight, camera);
  const topPt = { x: backCorner.x, y: backCorner.y - hh };
  const leftEdge = gridToScreen(0, gridH - 1, viewWidth, viewHeight, camera);
  const leftCorner = { x: leftEdge.x - hw, y: leftEdge.y };
  const rightEdge = gridToScreen(gridW - 1, 0, viewWidth, viewHeight, camera);
  const rightCorner = { x: rightEdge.x + hw, y: rightEdge.y };
  const frontEdge = gridToScreen(gridW - 1, gridH - 1, viewWidth, viewHeight, camera);
  const frontCorner = { x: frontEdge.x, y: frontEdge.y + hh };

  // Sharp mitered outer vertices offset strictly outside the wall & floor faces
  const outerLeftTop = { x: leftCorner.x - shellT, y: leftCorner.y - wallH - slabDrop + isoSlope * shellT };
  const outerTop = { x: topPt.x, y: topPt.y - wallH - slabDrop };
  const outerRightTop = { x: rightCorner.x + shellT, y: rightCorner.y - wallH - slabDrop + isoSlope * shellT };
  const outerRightCorner = { x: rightCorner.x + shellT, y: rightCorner.y + slabDrop - isoSlope * shellT };
  const outerFrontCorner = { x: frontCorner.x, y: frontCorner.y + slabDrop };
  const outerLeftCorner = { x: leftCorner.x - shellT, y: leftCorner.y + slabDrop - isoSlope * shellT };

  // ---- Seamless mitered outer cut-away shell (wraps strictly outside walls & floor) ----
  const shellColor = getWallStyle(surfaces.wallSegments['L:0'] ?? DEFAULT_WALL_STYLE).beamColor;
  ctx.save();
  ctx.fillStyle = shellColor;
  ctx.beginPath();
  ctx.moveTo(outerLeftTop.x, outerLeftTop.y);
  ctx.lineTo(outerTop.x, outerTop.y);
  ctx.lineTo(outerRightTop.x, outerRightTop.y);
  ctx.lineTo(outerRightCorner.x, outerRightCorner.y);
  ctx.lineTo(outerFrontCorner.x, outerFrontCorner.y);
  ctx.lineTo(outerLeftCorner.x, outerLeftCorner.y);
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

    // Molded chair rail (round caps close the miter gap cleanly at the back corner)
    ctx.save();
    ctx.strokeStyle = ws.railColor;
    ctx.lineWidth = 3 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - wainH);
    ctx.lineTo(b.x, b.y - wainH);
    ctx.stroke();
    ctx.restore();

    // Bottom baseboard stroke
    ctx.strokeStyle = ws.beamColor;
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Paint-mode or wall-decor placement highlight on hovered wall line
    if (isHovered) {
      ctx.fillStyle = placementValid === true
        ? 'rgba(116, 214, 98, 0.42)'
        : placementValid === false
          ? 'rgba(218, 68, 58, 0.45)'
          : 'rgba(255, 244, 175, 0.32)';
      ctx.strokeStyle = placementValid === true
        ? '#d8ffbd'
        : placementValid === false
          ? '#ffc4bf'
          : '#fff5b8';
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

  // ---- Wrapped SVG Wall Decorations (windows, menu boards, shelves, etc.) ----
  const getWallSegCorners = (side: 'left' | 'right', index: number) => {
    if (side === 'left') {
      const c = gridToScreen(0, index, viewWidth, viewHeight, camera);
      const pts = getTileDiamond(c.x, c.y, z);
      return { a: pts[3], b: pts[0] };
    }
    const c = gridToScreen(index, 0, viewWidth, viewHeight, camera);
    const pts = getTileDiamond(c.x, c.y, z);
    return { a: pts[0], b: pts[1] };
  };

  for (const st of wallDecor) {
    if (!st.decorId || !st.wallSide || st.wallIndex === undefined) continue;
    const def = getDecor(st.decorId);
    // While being dragged, a wall item follows the hovered wall segment and lightens/flashes.
    const isDraggedWall = st.id === draggedStationId;
    const seg =
      isDraggedWall && hoverSurface?.slot === 'wall' && hoverSurface.side && hoverSurface.index !== undefined
        ? getWallSegCorners(hoverSurface.side, hoverSurface.index)
        : getWallSegCorners(st.wallSide, st.wallIndex);
    let { a, b } = seg;
    const frameSide =
      isDraggedWall && hoverSurface?.slot === 'wall' && hoverSurface.side ? hoverSurface.side : st.wallSide;
    if (isDraggedWall) {
      ctx.save();
      ctx.globalAlpha = 0.68 + 0.22 * (0.5 + 0.5 * Math.sin(timeSec * 10));
    }
    const p0 = { x: a.x, y: a.y - wallH };
    const p1 = { x: b.x, y: b.y - wallH };
    const p3 = a;

    // Subtle animated sconce halo behind wall sconces
    if (def.lightEffect === 'glow') {
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5 + wallH * 0.4;
      const pulse = 0.22 + Math.sin(timeSec * 2.8 + st.wallIndex) * 0.06;
      const g = ctx.createRadialGradient(mx, my, 2 * z, mx, my, 46 * z);
      g.addColorStop(0, `rgba(255, 232, 150, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, 46 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render 3D extruded geometry for furniture that projects outward from the wall
    if (st.decorId === 'menu_board') {
      drawExtrudedMenuBoard(ctx, createWallFrame(a, b, wallH, frameSide, z));
    } else if (st.decorId === 'apothecary_shelf') {
      drawExtrudedApothecaryCabinet(ctx, createWallFrame(a, b, wallH, frameSide, z));
    } else if (st.decorId === 'arched_window') {
      drawExtrudedWindow(ctx, createWallFrame(a, b, wallH, frameSide, z), 'arched');
    } else if (st.decorId === 'stained_window') {
      drawExtrudedWindow(ctx, createWallFrame(a, b, wallH, frameSide, z), 'stained');
    } else if (st.decorId === 'cottage_door') {
      drawExtrudedDoor(ctx, createWallFrame(a, b, wallH, frameSide, z), 'cottage', st.doorOpen !== false);
    } else if (st.decorId === 'fairy_door') {
      drawExtrudedDoor(ctx, createWallFrame(a, b, wallH, frameSide, z), 'fairy', st.doorOpen !== false);
    } else {
      const texUrl = def.isDoor && st.doorOpen !== false && def.textureUrlOpen
        ? def.textureUrlOpen
        : def.textureUrl;
      if (texUrl) {
        const tex = getSurfaceTexture(texUrl, 512);
        if (tex) {
          drawTexturedParallelogram(ctx, tex, p0, p1, p3, 1, 1);
        }
      }
    }

    // Highlight selected wall decor in decorate mode (flashing)
    if (selectedStationId === st.id) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(timeSec * 6);
      ctx.strokeStyle = 'rgba(255, 224, 112, 0.95)';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y - wallH);
      ctx.lineTo(a.x, a.y - wallH);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    if (isDraggedWall) ctx.restore();
  }

  // ---- Per-tile affine-wrapped seamless floor ----
  for (let gy = 0; gy < gridH; gy += 1) {
    for (let gx = 0; gx < gridW; gx += 1) {
      const c = gridToScreen(gx, gy, viewWidth, viewHeight, camera);
      const pts = getTileDiamond(c.x, c.y, z);
      const even = (gx + gy) % 2 === 0;
      const floorStyle = getFloorStyle(surfaces.floorTiles[`${gx},${gy}`] ?? DEFAULT_FLOOR_STYLE);
      const tileTex = getSurfaceTexture(even ? floorStyle.textures.tileA : floorStyle.textures.tileB, 512);

      // Base fill underneath the texture prevents subpixel diagonal hairline seams
      ctx.fillStyle = even ? floorStyle.fallbackLight : floorStyle.fallbackDark;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill();

      if (tileTex) {
        // Map flat square tile onto the isometric diamond: top -> right, top -> left
        drawTexturedParallelogram(ctx, tileTex, pts[0], pts[1], pts[3], 1, 1);
      }

      // Soft contact shadow gradient hugging the base of back walls (no full-tile darkening)
      if (gx === 0) {
        const s0x = (pts[3].x + pts[0].x) * 0.5;
        const s0y = (pts[3].y + pts[0].y) * 0.5;
        const s1x = (pts[2].x + pts[1].x) * 0.5;
        const s1y = (pts[2].y + pts[1].y) * 0.5;
        const ao = ctx.createLinearGradient(
          s0x, s0y,
          s0x + (s1x - s0x) * 0.34,
          s0y + (s1y - s0y) * 0.34,
        );
        ao.addColorStop(0, 'rgba(42, 18, 6, 0.18)');
        ao.addColorStop(1, 'rgba(42, 18, 6, 0)');
        ctx.fillStyle = ao;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.closePath();
        ctx.fill();
      }
      if (gy === 0) {
        const s0x = (pts[0].x + pts[1].x) * 0.5;
        const s0y = (pts[0].y + pts[1].y) * 0.5;
        const s1x = (pts[3].x + pts[2].x) * 0.5;
        const s1y = (pts[3].y + pts[2].y) * 0.5;
        const ao = ctx.createLinearGradient(
          s0x, s0y,
          s0x + (s1x - s0x) * 0.34,
          s0y + (s1y - s0y) * 0.34,
        );
        ao.addColorStop(0, 'rgba(42, 18, 6, 0.18)');
        ao.addColorStop(1, 'rgba(42, 18, 6, 0)');
        ctx.fillStyle = ao;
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

      // Floor slab edge trim: the default style uses the seamless outer shell directly;
      // non-default painted styles or hover highlights draw cleanly inside the slab region.
      if (gy === gridH - 1) {
        const edgeKey = `L:${gx}`;
        const edgeStyle = getEdgeStyle(surfaces.edgeSegments[edgeKey] ?? DEFAULT_EDGE_STYLE);
        const isCustomEdge = edgeStyle.id !== DEFAULT_EDGE_STYLE;
        const isEdgeHov = hoverSurface?.slot === 'edge' && hoverSurface.key === edgeKey;
        if (isCustomEdge || isEdgeHov) {
          const botLeft = gx === 0 ? outerLeftCorner : { x: pts[3].x, y: pts[3].y + slabDrop };
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(pts[3].x, pts[3].y);
          ctx.lineTo(pts[2].x, pts[2].y);
          ctx.lineTo(pts[2].x, pts[2].y + slabDrop);
          ctx.lineTo(botLeft.x, botLeft.y);
          ctx.closePath();
          ctx.clip();
          if (isCustomEdge) {
            ctx.fillStyle = edgeStyle.fallbackLeft;
            ctx.fill();
            const edgeTex = getSurfaceTexture(edgeStyle.textures.trim, 512);
            if (edgeTex) {
              drawTexturedParallelogram(
                ctx,
                edgeTex,
                pts[3],
                pts[2],
                { x: pts[3].x, y: pts[3].y + slabDrop },
                1,
                1,
              );
            }
          }
          if (isEdgeHov) {
            ctx.fillStyle = 'rgba(255, 244, 175, 0.36)';
            ctx.fill();
          }
          ctx.restore();
        }
      }
      if (gx === gridW - 1) {
        const edgeKey = `R:${gy}`;
        const edgeStyle = getEdgeStyle(surfaces.edgeSegments[edgeKey] ?? DEFAULT_EDGE_STYLE);
        const isCustomEdge = edgeStyle.id !== DEFAULT_EDGE_STYLE;
        const isEdgeHov = hoverSurface?.slot === 'edge' && hoverSurface.key === edgeKey;
        if (isCustomEdge || isEdgeHov) {
          const botRight = gy === 0 ? outerRightCorner : { x: pts[1].x, y: pts[1].y + slabDrop };
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(pts[2].x, pts[2].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.lineTo(botRight.x, botRight.y);
          ctx.lineTo(pts[2].x, pts[2].y + slabDrop);
          ctx.closePath();
          ctx.clip();
          if (isCustomEdge) {
            ctx.fillStyle = edgeStyle.fallbackRight;
            ctx.fill();
            const edgeTex = getSurfaceTexture(edgeStyle.textures.trim, 512);
            if (edgeTex) {
              drawTexturedParallelogram(
                ctx,
                edgeTex,
                pts[2],
                pts[1],
                { x: pts[2].x, y: pts[2].y + slabDrop },
                1,
                1,
              );
              ctx.fillStyle = 'rgba(20, 10, 4, 0.24)';
              ctx.fill();
            }
          }
          if (isEdgeHov) {
            ctx.fillStyle = 'rgba(255, 244, 175, 0.36)';
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }
  }

  // ---- Golden sunbeams pouring from any placed windows ----
  for (const st of wallDecor) {
    if (!st.decorId || !st.wallSide || st.wallIndex === undefined) continue;
    const def = getDecor(st.decorId);
    if (def.lightEffect !== 'sunbeam' && def.lightEffect !== 'stained') continue;
    const { a, b } = getWallSegCorners(st.wallSide, st.wallIndex);
    const wx = (a.x + b.x) * 0.5;
    const wy = (a.y + b.y) * 0.5 - wallH * 0.42;
    const dir = st.wallSide === 'left' ? 1 : -1;
    const beam = ctx.createLinearGradient(wx, wy + 18 * z, wx + dir * 145 * z, wy + 195 * z);
    if (def.lightEffect === 'stained') {
      beam.addColorStop(0, 'rgba(242, 165, 200, 0.24)');
      beam.addColorStop(0.5, 'rgba(130, 212, 198, 0.14)');
      beam.addColorStop(1, 'rgba(130, 212, 198, 0)');
    } else {
      beam.addColorStop(0, 'rgba(255, 240, 178, 0.24)');
      beam.addColorStop(1, 'rgba(255, 240, 178, 0)');
    }
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wx - 18 * z, wy + 18 * z);
    ctx.lineTo(wx + 18 * z, wy + 18 * z);
    ctx.lineTo(wx + dir * 165 * z, wy + 190 * z);
    ctx.lineTo(wx + dir * 58 * z, wy + 205 * z);
    ctx.closePath();
    ctx.fill();
  }

  // ---- Ornate burgundy & gold welcome mat on the floor tile in front of the door ----
  const doorSt = wallDecor.find((s) => s.decorId && getDecor(s.decorId).isDoor);
  if (doorSt) {
    const mat = gridToScreen(doorSt.gx, doorSt.gy, viewWidth, viewHeight, camera);
    const mp = getTileDiamond(mat.x, mat.y, z * 0.72);
    ctx.fillStyle = doorSt.doorOpen === false ? '#694048' : '#99283e';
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
  }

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
