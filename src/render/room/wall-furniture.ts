import { TILE_H, TILE_W } from '../../contracts/constants';
import type { ScreenPos } from '../../contracts/types';

export interface WallFrame {
  a: ScreenPos;
  b: ScreenPos;
  wallH: number;
  side: 'left' | 'right';
  zoom: number;
  pt: (u: number, v: number, d?: number) => ScreenPos;
}

export function createWallFrame(
  a: ScreenPos,
  b: ScreenPos,
  wallH: number,
  side: 'left' | 'right',
  zoom: number,
): WallFrame {
  const hw = TILE_W * 0.5 * zoom;
  const hh = TILE_H * 0.5 * zoom;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  // Outward wall normal into the room (1 tile unit)
  const nx = side === 'left' ? hw : -hw;
  const ny = hh;
  return {
    a,
    b,
    wallH,
    side,
    zoom,
    pt: (u: number, v: number, d = 0): ScreenPos => ({
      x: a.x + ux * u + nx * d,
      y: a.y + uy * u - wallH * (1 - v) + ny * d,
    }),
  };
}

function quad(
  ctx: CanvasRenderingContext2D,
  p0: ScreenPos,
  p1: ScreenPos,
  p2: ScreenPos,
  p3: ScreenPos,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.4,
): void {
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

interface BoxColors {
  top: string;
  front: string;
  side: string;
  stroke?: string;
  highlight?: string;
}

/**
 * Draws a solid 3D isometric box extruded outward from a wall segment.
 * Uses the 3-tone lighting rule: brightest top, medium front, darkest side.
 */
function drawWallBox(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  d0: number,
  d1: number,
  colors: BoxColors,
): void {
  const z = wf.zoom;
  const lw = Math.max(1, 1.5 * z);
  const stroke = colors.stroke ?? '#381b09';
  const nearU = wf.side === 'left' ? u0 : u1;

  // Visible outer side face (darkest tone)
  quad(
    ctx,
    wf.pt(nearU, v0, d0),
    wf.pt(nearU, v0, d1),
    wf.pt(nearU, v1, d1),
    wf.pt(nearU, v1, d0),
    colors.side,
    stroke,
    lw,
  );

  // Visible top face (brightest tone — catches overhead light)
  quad(
    ctx,
    wf.pt(u0, v0, d0),
    wf.pt(u1, v0, d0),
    wf.pt(u1, v0, d1),
    wf.pt(u0, v0, d1),
    colors.top,
    stroke,
    lw,
  );

  // Front face (medium tone)
  quad(
    ctx,
    wf.pt(u0, v0, d1),
    wf.pt(u1, v0, d1),
    wf.pt(u1, v1, d1),
    wf.pt(u0, v1, d1),
    colors.front,
    stroke,
    lw,
  );

  // Crisp beveled highlight along the top-front lip
  if (colors.highlight !== 'none') {
    const pA = wf.pt(u0, v0, d1);
    const pB = wf.pt(u1, v0, d1);
    ctx.strokeStyle = colors.highlight ?? 'rgba(255, 224, 168, 0.45)';
    ctx.lineWidth = Math.max(0.8, 1.2 * z);
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
  }
}

/**
 * Draws a soft directional contact shadow / ambient occlusion strip on the wall.
 */
function drawWallAOShadow(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  alpha = 0.3,
): void {
  const top = wf.pt((u0 + u1) * 0.5, v0, 0);
  const bot = wf.pt((u0 + u1) * 0.5, v1, 0);
  const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y);
  g.addColorStop(0, `rgba(26, 11, 4, ${alpha})`);
  g.addColorStop(0.65, `rgba(26, 11, 4, ${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(26, 11, 4, 0)');
  quad(ctx, wf.pt(u0, v0, 0), wf.pt(u1, v0, 0), wf.pt(u1, v1, 0), wf.pt(u0, v1, 0), g);
}

/**
 * 3D extruded Menu Chalkboard with recessed inner slate cavity,
 * beveled walnut frame, hanging brass pin, and protruding 3D chalk ledge.
 */
export function drawExtrudedMenuBoard(ctx: CanvasRenderingContext2D, wf: WallFrame): void {
  const z = wf.zoom;
  const shade = wf.side === 'right';
  const u0 = 0.12;
  const u1 = 0.88;
  const v0 = 0.27;
  const v1 = 0.62;
  const depth = 0.09;

  // Ambient occlusion & directional cast shadow beneath & behind the board
  const su = shade ? -0.02 : 0.02;
  drawWallAOShadow(ctx, wf, u0 + su, u1 + su + 0.03, v0 + 0.02, v1 + 0.09, 0.34);

  // Hanging twine anchored at a brass wall nail
  const nail = wf.pt(0.5, 0.185, 0.02);
  const leftHook = wf.pt(0.28, v0, depth * 0.5);
  const rightHook = wf.pt(0.72, v0, depth * 0.5);
  ctx.strokeStyle = '#6f4c28';
  ctx.lineWidth = Math.max(1.2, 1.8 * z);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(leftHook.x, leftHook.y);
  ctx.lineTo(nail.x, nail.y);
  ctx.lineTo(rightHook.x, rightHook.y);
  ctx.stroke();

  // Brass pin head protruding slightly from the wall
  ctx.fillStyle = '#e5b54f';
  ctx.strokeStyle = '#4a280e';
  ctx.lineWidth = Math.max(1, 1.2 * z);
  ctx.beginPath();
  ctx.arc(nail.x, nail.y, 3.2 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outer 3D extruded walnut board body
  const frameTop = shade ? '#be7c42' : '#cf8c50';
  const frameFront = shade ? '#733e1c' : '#854922';
  const frameSide = shade ? '#45220c' : '#4f2810';
  drawWallBox(ctx, wf, u0, u1, v0, v1, 0, depth, {
    top: frameTop,
    front: frameFront,
    side: frameSide,
  });

  // Recessed slate chalkboard cavity (stepped inward from front face!)
  const su0 = u0 + 0.07;
  const su1 = u1 - 0.07;
  const sv0 = v0 + 0.036;
  const sv1 = v1 - 0.03;
  const slateD = depth - 0.038;

  // Slate surface with soft chalk-dust gradient
  const sTop = wf.pt((su0 + su1) * 0.5, sv0, slateD);
  const sBot = wf.pt((su0 + su1) * 0.5, sv1, slateD);
  const sGrad = ctx.createLinearGradient(sTop.x, sTop.y, sBot.x, sBot.y);
  sGrad.addColorStop(0, '#2a3a32');
  sGrad.addColorStop(0.55, '#3a5045');
  sGrad.addColorStop(1, '#2f4238');
  quad(
    ctx,
    wf.pt(su0, sv0, slateD),
    wf.pt(su1, sv0, slateD),
    wf.pt(su1, sv1, slateD),
    wf.pt(su0, sv1, slateD),
    sGrad,
    '#1f2c26',
    Math.max(1, 1.3 * z),
  );

  // Inner wood reveal lip (top inner underside casts shadow onto slate)
  quad(
    ctx,
    wf.pt(su0, sv0, depth),
    wf.pt(su1, sv0, depth),
    wf.pt(su1, sv0, slateD),
    wf.pt(su0, sv0, slateD),
    '#3e1e0a',
  );
  // Inner wood reveal lip (far vertical side visible inside the frame!)
  const farU = wf.side === 'left' ? su1 : su0;
  quad(
    ctx,
    wf.pt(farU, sv0, depth),
    wf.pt(farU, sv1, depth),
    wf.pt(farU, sv1, slateD),
    wf.pt(farU, sv0, slateD),
    '#5c3114',
  );
  // Subtle inner cast shadow strip directly underneath top frame overhang
  const shBot = sv0 + 0.04;
  quad(
    ctx,
    wf.pt(su0, sv0, slateD),
    wf.pt(su1, sv0, slateD),
    wf.pt(su1, shBot, slateD),
    wf.pt(su0, shBot, slateD),
    'rgba(10, 18, 14, 0.34)',
  );

  // Crisp chalk artwork mapped onto the recessed slate plane
  const drawChalkLine = (cu0: number, cu1: number, cv: number, color: string, width: number) => {
    const pA = wf.pt(cu0, cv, slateD);
    const pB = wf.pt(cu1, cv, slateD);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width * z);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
  };

  // Title + golden dashed divider
  drawChalkLine(0.30, 0.70, 0.345, 'rgba(255, 246, 214, 0.92)', 2.4);
  const dA = wf.pt(0.25, 0.38, slateD);
  const dB = wf.pt(0.75, 0.38, slateD);
  ctx.save();
  ctx.setLineDash([2.5 * z, 2.5 * z]);
  ctx.strokeStyle = 'rgba(242, 200, 107, 0.85)';
  ctx.lineWidth = Math.max(0.8, 1.3 * z);
  ctx.beginPath();
  ctx.moveTo(dA.x, dA.y);
  ctx.lineTo(dB.x, dB.y);
  ctx.stroke();
  ctx.restore();

  // Tiny chalk teacup doodle mapped cleanly in wall-local (u, v) plane
  const t0 = wf.pt(0.43, 0.415, slateD);
  const t1 = wf.pt(0.56, 0.415, slateD);
  const t2 = wf.pt(0.54, 0.46, slateD);
  const t3 = wf.pt(0.45, 0.46, slateD);
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.88)';
  ctx.lineWidth = Math.max(0.9, 1.3 * z);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(t0.x, t0.y);
  ctx.lineTo(t1.x, t1.y);
  ctx.lineTo(t2.x, t2.y);
  ctx.lineTo(t3.x, t3.y);
  ctx.closePath();
  ctx.stroke();
  // Handle & saucer mapped along wall slope
  const h0 = wf.pt(0.555, 0.422, slateD);
  const h1 = wf.pt(0.60, 0.435, slateD);
  const h2 = wf.pt(0.548, 0.45, slateD);
  ctx.beginPath();
  ctx.moveTo(h0.x, h0.y);
  ctx.quadraticCurveTo(h1.x, h1.y, h2.x, h2.y);
  ctx.stroke();
  drawChalkLine(0.40, 0.59, 0.466, 'rgba(255, 246, 214, 0.72)', 1.2);
  // Subtle steam curls
  const st1a = wf.pt(0.465, 0.405, slateD);
  const st1b = wf.pt(0.475, 0.39, slateD);
  const st2a = wf.pt(0.515, 0.405, slateD);
  const st2b = wf.pt(0.525, 0.39, slateD);
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.55)';
  ctx.lineWidth = Math.max(0.8, 1.0 * z);
  ctx.beginPath();
  ctx.moveTo(st1a.x, st1a.y);
  ctx.lineTo(st1b.x, st1b.y);
  ctx.moveTo(st2a.x, st2a.y);
  ctx.lineTo(st2b.x, st2b.y);
  ctx.stroke();

  // Menu items + yellow price ticks
  const rows = [0.495, 0.532, 0.568];
  const lens = [0.58, 0.54, 0.61];
  rows.forEach((rv, i) => {
    drawChalkLine(0.25, lens[i], rv, 'rgba(255, 248, 224, 0.84)', 1.9);
    drawChalkLine(0.67, 0.75, rv, 'rgba(255, 216, 122, 0.92)', 2.0);
  });

  // Inner bright bevel along lower-front lip of outer walnut frame
  const lipA = wf.pt(su0, sv1, depth);
  const lipB = wf.pt(su1, sv1, depth);
  ctx.strokeStyle = 'rgba(255, 218, 152, 0.42)';
  ctx.lineWidth = Math.max(0.8, 1.1 * z);
  ctx.beginPath();
  ctx.moveTo(lipA.x, lipA.y);
  ctx.lineTo(lipB.x, lipB.y);
  ctx.stroke();

  // Protruding 3D chalk ledge / tray along the bottom edge
  const trayDepth = 0.17;
  drawWallAOShadow(ctx, wf, u0 - 0.03, u1 + 0.03, v1 + 0.015, v1 + 0.095, 0.38);
  drawWallBox(ctx, wf, u0 - 0.04, u1 + 0.04, v1 - 0.018, v1 + 0.024, 0, trayDepth, {
    top: '#d49354',
    front: shade ? '#7e451f' : '#945326',
    side: '#43210b',
  });

  // Tiny 3D chalk sticks resting on top of the chalk ledge
  const c1 = wf.pt(0.32, v1 - 0.018, trayDepth * 0.55);
  const c2 = wf.pt(0.66, v1 - 0.018, trayDepth * 0.55);
  ctx.lineWidth = Math.max(1.5, 2.4 * z);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff8e0';
  ctx.beginPath();
  ctx.moveTo(c1.x - 4 * z, c1.y - 1.5 * z);
  ctx.lineTo(c1.x + 3 * z, c1.y + 1 * z);
  ctx.stroke();
  ctx.strokeStyle = '#f09ba3';
  ctx.beginPath();
  ctx.moveTo(c2.x - 3 * z, c2.y + 0.5 * z);
  ctx.lineTo(c2.x + 3.5 * z, c2.y - 1.5 * z);
  ctx.stroke();
}

function drawShelfJar(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  z: number,
  w: number,
  h: number,
  bodyColor: string,
  darkColor: string,
  lidColor: string,
): void {
  // Elliptical contact shadow resting on shelf top plane
  ctx.fillStyle = 'rgba(26, 12, 4, 0.38)';
  ctx.beginPath();
  ctx.ellipse(bx, by + 1.2 * z, w * 0.62 * z, 2.4 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jar cylindrical body with shaded gradient
  const g = ctx.createLinearGradient(bx - w * 0.5 * z, by, bx + w * 0.5 * z, by);
  g.addColorStop(0, bodyColor);
  g.addColorStop(0.7, bodyColor);
  g.addColorStop(1, darkColor);
  ctx.fillStyle = g;
  ctx.strokeStyle = '#3b1d0b';
  ctx.lineWidth = Math.max(1, 1.3 * z);
  ctx.beginPath();
  ctx.roundRect(bx - w * 0.5 * z, by - h * z, w * z, h * z, 3 * z);
  ctx.fill();
  ctx.stroke();

  // Tiny cream apothecary label
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(bx - w * 0.34 * z, by - h * 0.62 * z, w * 0.68 * z, h * 0.32 * z);

  // Specular glass sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fillRect(bx - w * 0.32 * z, by - h * 0.88 * z, Math.max(1, 1.6 * z), h * 0.72 * z);

  // Cork / brass lid cap
  ctx.fillStyle = lidColor;
  ctx.beginPath();
  ctx.roundRect(bx - w * 0.36 * z, by - (h + 3.2) * z, w * 0.72 * z, 3.6 * z, 1.2 * z);
  ctx.fill();
  ctx.stroke();
}

/**
 * 3D extruded wall-mounted Apothecary Cabinet / Tea Shelf with:
 * - recessed hollow cubby interior (back beadboard + visible far inner wall + AO shadows)
 * - protruding top cornice crown molding
 * - thick upper & lower 3D shelf planks with bright top planes and dark end-caps
 * - carved mounting brackets beneath
 * - grounded 3D tea jars, porcelain teapot, blue canister & stacked teacups inside!
 */
export function drawExtrudedApothecaryCabinet(ctx: CanvasRenderingContext2D, wf: WallFrame): void {
  const z = wf.zoom;
  const shade = wf.side === 'right';
  const u0 = 0.08;
  const u1 = 0.92;
  const vTop = 0.16;
  const vMid = 0.385;
  const vBot = 0.61;
  const depth = 0.21;
  const plankH = 0.036;
  const farU = wf.side === 'left' ? u1 : u0;
  const nearU = wf.side === 'left' ? u0 : u1;

  // 1. Grounded wall cast shadow & AO beneath and beside the cabinet
  drawWallAOShadow(ctx, wf, u0 - 0.03, u1 + 0.05, vBot + 0.005, vBot + 0.11, 0.42);
  drawWallAOShadow(ctx, wf, u0 - 0.02, u1 + 0.04, vTop + 0.02, vBot + 0.03, 0.22);

  // 2. Carved wooden mounting brackets flush against the wall underneath
  for (const bu of [0.22, 0.78]) {
    ctx.fillStyle = '#47240f';
    ctx.strokeStyle = '#2c1406';
    ctx.lineWidth = Math.max(0.9, 1.2 * z);
    ctx.beginPath();
    const bp0 = wf.pt(bu, vBot + 0.005, depth * 0.85);
    const bp1 = wf.pt(bu, vBot + 0.005, 0);
    const bp2 = wf.pt(bu, vBot + 0.08, 0);
    ctx.moveTo(bp0.x, bp0.y);
    ctx.lineTo(bp1.x, bp1.y);
    ctx.lineTo(bp2.x, bp2.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 3. Recessed dark beadboard back panel (d = 0)
  quad(
    ctx,
    wf.pt(u0, vTop, 0),
    wf.pt(u1, vTop, 0),
    wf.pt(u1, vBot, 0),
    wf.pt(u0, vBot, 0),
    shade ? '#3a1d0d' : '#44220f',
    '#2c1406',
    Math.max(1, 1.3 * z),
  );
  // Subtle vertical beadboard plank seams
  ctx.strokeStyle = 'rgba(20, 8, 2, 0.42)';
  ctx.lineWidth = Math.max(0.7, 1 * z);
  for (let i = 1; i <= 4; i += 1) {
    const su = u0 + ((u1 - u0) * i) / 5;
    const pA = wf.pt(su, vTop, 0);
    const pB = wf.pt(su, vBot, 0);
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
  }

  // 4. Visible far interior side wall (proves hollow 3D cabinet depth!)
  quad(
    ctx,
    wf.pt(farU, vTop, 0),
    wf.pt(farU, vTop, depth),
    wf.pt(farU, vBot, depth),
    wf.pt(farU, vBot, 0),
    shade ? '#592e14' : '#633417',
    '#2e1507',
    Math.max(1, 1.3 * z),
  );

  // Soft interior ambient occlusion inside top of upper cubby & top of lower cubby
  drawWallAOShadow(ctx, wf, u0 + 0.02, u1 - 0.02, vTop, vTop + 0.09, 0.5);
  drawWallAOShadow(ctx, wf, u0 + 0.02, u1 - 0.02, vMid + plankH, vMid + plankH + 0.09, 0.52);

  // 5. Lower shelf plank (bright top surface where lower props stand)
  drawWallBox(ctx, wf, u0 - 0.015, u1 + 0.015, vBot - plankH, vBot, 0, depth + 0.02, {
    top: '#c9874b',
    front: shade ? '#78401b' : '#8d4d23',
    side: '#45220c',
  });

  // 6. Lower cubby 3D props sitting on the middle of the lower shelf plane (d = 0.12)
  const propD = depth * 0.56;
  // Porcelain teapot
  const tp = wf.pt(0.28, vBot - plankH, propD);
  ctx.fillStyle = 'rgba(26, 12, 4, 0.36)';
  ctx.beginPath();
  ctx.ellipse(tp.x, tp.y + 1 * z, 7.5 * z, 2.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff5e0';
  ctx.strokeStyle = '#47240f';
  ctx.lineWidth = Math.max(1, 1.3 * z);
  ctx.beginPath();
  ctx.ellipse(tp.x, tp.y - 6.5 * z, 6.8 * z, 5.8 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(tp.x - 2.3 * z, tp.y - 8.5 * z, 2.2 * z, 1.3 * z, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Spout & handle
  ctx.strokeStyle = '#47240f';
  ctx.lineWidth = Math.max(1.2, 1.8 * z);
  ctx.beginPath();
  ctx.moveTo(tp.x - 6 * z, tp.y - 6.5 * z);
  ctx.lineTo(tp.x - 10 * z, tp.y - 9.5 * z);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tp.x + 6.5 * z, tp.y - 6.5 * z, 2.6 * z, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  // Brass finial knob
  ctx.fillStyle = '#e0b052';
  ctx.beginPath();
  ctx.arc(tp.x, tp.y - 12.8 * z, 1.9 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glazed teal tea canister
  const can = wf.pt(0.52, vBot - plankH, propD);
  drawShelfJar(ctx, can.x, can.y, z, 9.5, 13.5, '#6cb8cc', '#3f8396', '#e0b052');

  // Stacked teacups
  const cup = wf.pt(0.75, vBot - plankH, propD);
  ctx.fillStyle = 'rgba(26, 12, 4, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cup.x, cup.y + 1 * z, 6.2 * z, 2.2 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5b2c6';
  ctx.strokeStyle = '#5c2838';
  ctx.lineWidth = Math.max(1, 1.2 * z);
  ctx.beginPath();
  ctx.roundRect(cup.x - 5 * z, cup.y - 6.5 * z, 10 * z, 6.5 * z, [1, 1, 3.5 * z, 3.5 * z]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3d4';
  ctx.strokeStyle = '#5c3c1e';
  ctx.beginPath();
  ctx.roundRect(cup.x - 4.4 * z, cup.y - 12.2 * z, 8.8 * z, 6 * z, [1, 1, 3.2 * z, 3.2 * z]);
  ctx.fill();
  ctx.stroke();

  // 7. Middle divider shelf plank (bright top face where upper jars stand)
  drawWallBox(ctx, wf, u0 - 0.01, u1 + 0.01, vMid, vMid + plankH, 0, depth + 0.015, {
    top: '#cf8e52',
    front: shade ? '#7e441d' : '#945226',
    side: '#47230d',
  });

  // 8. Upper cubby 3D apothecary tea jars sitting on top of the middle shelf
  const jars: Array<{ u: number; w: number; h: number; c: string; dk: string; lid: string }> = [
    { u: 0.25, w: 8.5, h: 13.5, c: '#ea6c88', dk: '#b03c58', lid: '#d9a54c' },
    { u: 0.43, w: 8.5, h: 16.5, c: '#7ac489', dk: '#468a54', lid: '#e3b760' },
    { u: 0.61, w: 8.5, h: 12, c: '#a28bd9', dk: '#6e56a8', lid: '#ffe59c' },
    { u: 0.78, w: 8.5, h: 15, c: '#f2bf4c', dk: '#bd851e', lid: '#fff2c9' },
  ];
  for (const j of jars) {
    const jp = wf.pt(j.u, vMid, propD);
    drawShelfJar(ctx, jp.x, jp.y, z, j.w, j.h, j.c, j.dk, j.lid);
  }

  // 9. Exterior near side panel (solid dark walnut end wall facing viewer)
  quad(
    ctx,
    wf.pt(nearU, vTop, 0),
    wf.pt(nearU, vTop, depth),
    wf.pt(nearU, vBot, depth),
    wf.pt(nearU, vBot, 0),
    shade ? '#47230d' : '#522910',
    '#2c1406',
    Math.max(1, 1.4 * z),
  );

  // Subtle front stile trim on the exposed near & far front edges
  for (const su of [u0, u1 - 0.035]) {
    quad(
      ctx,
      wf.pt(su, vTop, depth),
      wf.pt(su + 0.035, vTop, depth),
      wf.pt(su + 0.035, vBot, depth),
      wf.pt(su, vBot, depth),
      shade ? '#7b431d' : '#8f4f24',
      '#331808',
      Math.max(0.8, 1.1 * z),
    );
  }

  // 10. Protruding top cornice crown molding (brightest top face!)
  drawWallBox(ctx, wf, u0 - 0.04, u1 + 0.04, vTop - 0.038, vTop + 0.005, 0, depth + 0.045, {
    top: '#dca064',
    front: shade ? '#8a4c22' : '#9f592a',
    side: '#47230d',
  });
}

function traceArchPath(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  vSpring: number,
  vBot: number,
  archH: number,
  d: number,
  steps = 16,
): void {
  const uMid = (u0 + u1) * 0.5;
  const uRad = (u1 - u0) * 0.5;
  const bl = wf.pt(u0, vBot, d);
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  const sl = wf.pt(u0, vSpring, d);
  ctx.lineTo(sl.x, sl.y);
  for (let i = 0; i <= steps; i += 1) {
    const theta = Math.PI - (i / steps) * Math.PI;
    const u = uMid + Math.cos(theta) * uRad;
    const v = vSpring - Math.sin(theta) * archH;
    const p = wf.pt(u, v, d);
    ctx.lineTo(p.x, p.y);
  }
  const br = wf.pt(u1, vBot, d);
  ctx.lineTo(br.x, br.y);
  ctx.closePath();
}

function drawArchRibbon(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  vSpring: number,
  archH: number,
  d0: number,
  d1: number,
  fill: string,
  steps = 14,
): void {
  const uMid = (u0 + u1) * 0.5;
  const uRad = (u1 - u0) * 0.5;
  for (let i = 0; i < steps; i += 1) {
    const t0 = Math.PI - (i / steps) * Math.PI;
    const t1 = Math.PI - ((i + 1) / steps) * Math.PI;
    const ua = uMid + Math.cos(t0) * uRad;
    const va = vSpring - Math.sin(t0) * archH;
    const ub = uMid + Math.cos(t1) * uRad;
    const vb = vSpring - Math.sin(t1) * archH;
    quad(ctx, wf.pt(ua, va, d0), wf.pt(ub, vb, d0), wf.pt(ub, vb, d1), wf.pt(ua, va, d1), fill);
  }
}

/**
 * Draws the arched outer casing frame as a solid 3D extruded ring
 * (front face + visible exterior side thickness + arch top highlight).
 */
function drawExtrudedArchCasing(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  vSpring: number,
  vBot: number,
  archH: number,
  frameU: number,
  frameV: number,
  d0: number,
  d1: number,
  colors: { front: string; side: string; top: string; jamb: string; stroke: string; trim?: string },
): void {
  const z = wf.zoom;
  const lw = Math.max(1.1, 1.8 * z);
  const ou0 = u0 - frameU;
  const ou1 = u1 + frameU;
  const oArchH = archH + frameV;
  const nearOuterU = wf.side === 'left' ? ou0 : ou1;
  const farInnerU = wf.side === 'left' ? u1 : u0;

  // 1. Visible exterior side thickness wall (darkest)
  quad(
    ctx,
    wf.pt(nearOuterU, vSpring, d0),
    wf.pt(nearOuterU, vSpring, d1),
    wf.pt(nearOuterU, vBot, d1),
    wf.pt(nearOuterU, vBot, d0),
    colors.side,
    colors.stroke,
    Math.max(1, 1.4 * z),
  );
  // Exterior curved arch thickness cap (brightest top catching light)
  drawArchRibbon(ctx, wf, ou0, ou1, vSpring, oArchH, d0, d1, colors.top);

  // 2. Deep recessed inner doorway/window jamb (far vertical side + curved soffit)
  quad(
    ctx,
    wf.pt(farInnerU, vSpring, d0),
    wf.pt(farInnerU, vSpring, d1),
    wf.pt(farInnerU, vBot, d1),
    wf.pt(farInnerU, vBot, d0),
    colors.jamb,
    colors.stroke,
    Math.max(0.8, 1.1 * z),
  );
  drawArchRibbon(ctx, wf, u0, u1, vSpring, archH, d0, d1, colors.jamb);

  // 3. Front face of the casing ring (outer arch minus inner arch opening using even-odd rule)
  ctx.save();
  ctx.beginPath();
  // Outer path
  const oMid = (ou0 + ou1) * 0.5;
  const oRad = (ou1 - ou0) * 0.5;
  const obl = wf.pt(ou0, vBot, d1);
  ctx.moveTo(obl.x, obl.y);
  const osl = wf.pt(ou0, vSpring, d1);
  ctx.lineTo(osl.x, osl.y);
  for (let i = 0; i <= 16; i += 1) {
    const theta = Math.PI - (i / 16) * Math.PI;
    const p = wf.pt(oMid + Math.cos(theta) * oRad, vSpring - Math.sin(theta) * oArchH, d1);
    ctx.lineTo(p.x, p.y);
  }
  const obr = wf.pt(ou1, vBot, d1);
  ctx.lineTo(obr.x, obr.y);
  ctx.closePath();

  // Inner cutout path (wound opposite or evenodd)
  const iMid = (u0 + u1) * 0.5;
  const iRad = (u1 - u0) * 0.5;
  const ibl = wf.pt(u0, vBot, d1);
  ctx.moveTo(ibl.x, ibl.y);
  const isl = wf.pt(u0, vSpring, d1);
  ctx.lineTo(isl.x, isl.y);
  for (let i = 0; i <= 16; i += 1) {
    const theta = Math.PI - (i / 16) * Math.PI;
    const p = wf.pt(iMid + Math.cos(theta) * iRad, vSpring - Math.sin(theta) * archH, d1);
    ctx.lineTo(p.x, p.y);
  }
  const ibr = wf.pt(u1, vBot, d1);
  ctx.lineTo(ibr.x, ibr.y);
  ctx.closePath();

  ctx.fillStyle = colors.front;
  ctx.fill('evenodd');
  ctx.strokeStyle = colors.stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Optional metallic inlay line along outer arch casing
  if (colors.trim) {
    traceArchPath(ctx, wf, ou0 + frameU * 0.45, ou1 - frameU * 0.45, vSpring, vBot, oArchH - frameV * 0.45, d1, 14);
    ctx.strokeStyle = colors.trim;
    ctx.lineWidth = Math.max(0.8, 1.1 * z);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArchAOShadow(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  u0: number,
  u1: number,
  vSpring: number,
  vBot: number,
  archH: number,
  alpha = 0.24,
): void {
  const shiftU = wf.side === 'left' ? 0.025 : -0.025;
  ctx.save();
  traceArchPath(ctx, wf, u0 + shiftU, u1 + shiftU, vSpring + 0.012, vBot, archH + 0.012, 0, 16);
  ctx.fillStyle = `rgba(26, 11, 4, ${alpha})`;
  ctx.fill();
  ctx.restore();
}

/**
 * 3D extruded Arched Window (sunlit meadow) or Rose Window (stained glass)
 * with deep recessed wall reveal, glass sheen, arched mullions,
 * protruding 3D window sill, and wall cast shadow.
 */
export function drawExtrudedWindow(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  variant: 'arched' | 'stained',
): void {
  const z = wf.zoom;
  const shade = wf.side === 'right';
  const u0 = 0.22;
  const u1 = 0.78;
  const vSpring = 0.36;
  const vBot = 0.62;
  const archH = 0.145;
  const frameU = 0.065;
  const frameV = 0.04;
  const casingD = 0.068;

  // 1. Arch-shaped wall contact shadow hugging the curved casing (no square box on top!)
  drawArchAOShadow(ctx, wf, u0 - frameU, u1 + frameU, vSpring, vBot, archH + frameV, 0.22);

  // 2. Recessed window glass content sitting deep inside the wall (d = 0)
  ctx.save();
  traceArchPath(ctx, wf, u0, u1, vSpring, vBot, archH, 0, 16);
  ctx.clip();

  const pTop = wf.pt(0.5, vSpring - archH, 0);
  const pBot = wf.pt(0.5, vBot, 0);

  if (variant === 'arched') {
    // Sunlit cottage meadow sky gradient
    const sky = ctx.createLinearGradient(pTop.x, pTop.y, pBot.x, pBot.y);
    sky.addColorStop(0, '#62b8e8');
    sky.addColorStop(0.62, '#ffeab0');
    sky.addColorStop(1, '#ffd0a0');
    ctx.fillStyle = sky;
    ctx.fillRect(Math.min(pTop.x, pBot.x) - 80 * z, pTop.y - 20 * z, 160 * z, pBot.y - pTop.y + 45 * z);

    // Sun glow & fluffy cloud
    const sun = wf.pt(0.36, 0.33, 0);
    ctx.fillStyle = 'rgba(255, 248, 200, 0.7)';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 11 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 5.5 * z, 0, Math.PI * 2);
    ctx.fill();

    const cl = wf.pt(0.62, 0.36, 0);
    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.arc(cl.x, cl.y, 7.5 * z, 0, Math.PI * 2);
    ctx.arc(cl.x + 8 * z, cl.y + 2 * z, 5.8 * z, 0, Math.PI * 2);
    ctx.fill();

    // Rolling emerald hills
    const h1 = wf.pt(0.34, 0.65, 0);
    const h2 = wf.pt(0.68, 0.66, 0);
    ctx.fillStyle = '#6db36b';
    ctx.beginPath();
    ctx.arc(h1.x, h1.y, 26 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e9150';
    ctx.beginPath();
    ctx.arc(h2.x, h2.y, 25 * z, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Jewel-toned Rose stained glass
    const rg = ctx.createRadialGradient(
      (pTop.x + pBot.x) * 0.5,
      (pTop.y + pBot.y) * 0.5 - 4 * z,
      3 * z,
      (pTop.x + pBot.x) * 0.5,
      (pTop.y + pBot.y) * 0.5,
      46 * z,
    );
    rg.addColorStop(0, '#fff4b8');
    rg.addColorStop(0.5, '#f29cb8');
    rg.addColorStop(1, '#4d6f9e');
    ctx.fillStyle = rg;
    ctx.fillRect(Math.min(pTop.x, pBot.x) - 80 * z, pTop.y - 20 * z, 160 * z, pBot.y - pTop.y + 45 * z);

    // Lower jewel panes
    quad(ctx, wf.pt(u0, 0.45, 0), wf.pt(0.41, 0.45, 0), wf.pt(0.41, vBot, 0), wf.pt(u0, vBot, 0), 'rgba(82, 120, 168, 0.72)');
    quad(ctx, wf.pt(0.59, 0.45, 0), wf.pt(u1, 0.45, 0), wf.pt(u1, vBot, 0), wf.pt(0.59, vBot, 0), 'rgba(82, 120, 168, 0.72)');
    quad(ctx, wf.pt(0.41, 0.45, 0), wf.pt(0.59, 0.45, 0), wf.pt(0.59, vBot, 0), wf.pt(0.41, vBot, 0), 'rgba(247, 207, 106, 0.82)');

    // Center diamond & glowing rose medallion
    quad(
      ctx,
      wf.pt(0.5, 0.25, 0),
      wf.pt(0.71, 0.37, 0),
      wf.pt(0.5, 0.49, 0),
      wf.pt(0.29, 0.37, 0),
      'rgba(89, 184, 168, 0.76)',
      '#3c2618',
      Math.max(1, 1.4 * z),
    );
    const mc = wf.pt(0.5, 0.37, 0);
    ctx.fillStyle = '#ffe68a';
    ctx.strokeStyle = '#3c2618';
    ctx.lineWidth = Math.max(1, 1.5 * z);
    ctx.beginPath();
    ctx.arc(mc.x, mc.y, 8.5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e86f8c';
    ctx.beginPath();
    ctx.arc(mc.x, mc.y, 4.2 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Diagonal glass reflection sheen
  quad(
    ctx,
    wf.pt(0.22, 0.44, 0),
    wf.pt(0.44, 0.22, 0),
    wf.pt(0.54, 0.22, 0),
    wf.pt(0.28, 0.52, 0),
    'rgba(255, 255, 255, 0.22)',
  );

  // Subtle recessed inner shadow along the top of the glass from the wall thickness
  quad(
    ctx,
    wf.pt(u0, vSpring - archH, 0),
    wf.pt(u1, vSpring - archH, 0),
    wf.pt(u1, vSpring - 0.03, 0),
    wf.pt(u0, vSpring - 0.03, 0),
    'rgba(24, 14, 6, 0.22)',
  );
  ctx.restore();

  // 3. Wooden/lead mullions set slightly forward inside the recess (d = 0.025)
  const mulD = 0.025;
  ctx.strokeStyle = variant === 'stained' ? '#2c1e14' : '#522a11';
  ctx.lineWidth = Math.max(1.4, (variant === 'stained' ? 2.1 : 2.6) * z);
  const mv0 = wf.pt(0.5, vSpring - archH, mulD);
  const mv1 = wf.pt(0.5, vBot, mulD);
  ctx.beginPath();
  ctx.moveTo(mv0.x, mv0.y);
  ctx.lineTo(mv1.x, mv1.y);
  ctx.stroke();

  const mhRows = variant === 'stained' ? [0.45] : [0.40, 0.52];
  for (const r of mhRows) {
    const a0 = wf.pt(u0, r, mulD);
    const a1 = wf.pt(u1, r, mulD);
    ctx.beginPath();
    ctx.moveTo(a0.x, a0.y);
    ctx.lineTo(a1.x, a1.y);
    ctx.stroke();
  }

  // 4. Solid 3D extruded arch casing frame with recessed inner jamb
  drawExtrudedArchCasing(ctx, wf, u0, u1, vSpring, vBot, archH, frameU, frameV, 0, casingD, {
    front: variant === 'stained' ? (shade ? '#4a2c18' : '#57341d') : (shade ? '#78411d' : '#8d4d23'),
    side: variant === 'stained' ? '#2b180c' : '#43210b',
    top: variant === 'stained' ? '#8f5e36' : '#c9874b',
    jamb: variant === 'stained' ? '#331d10' : '#4f2810',
    stroke: '#2e1607',
    trim: variant === 'stained' ? 'rgba(220, 178, 86, 0.78)' : undefined,
  });

  // 5. Protruding 3D Window Sill anchored beneath opening with deep wall AO shadow
  const sillDepth = 0.165;
  drawWallAOShadow(ctx, wf, u0 - frameU - 0.05, u1 + frameU + 0.05, vBot + 0.02, vBot + 0.115, 0.42);
  drawWallBox(ctx, wf, u0 - frameU - 0.055, u1 + frameU + 0.055, vBot - 0.008, vBot + 0.036, 0, sillDepth, {
    top: variant === 'stained' ? '#8a5934' : '#d69758',
    front: variant === 'stained' ? '#4a2c18' : (shade ? '#7c431d' : '#945326'),
    side: variant === 'stained' ? '#261408' : '#401f0a',
    highlight: variant === 'stained' ? 'rgba(232, 190, 96, 0.65)' : undefined,
  });

  // 6. Tiny 3D potted herb resting on the protruding sill top plane (arched window)
  if (variant === 'arched') {
    const pot = wf.pt(0.32, vBot - 0.008, sillDepth * 0.56);
    ctx.fillStyle = 'rgba(26, 12, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pot.x, pot.y + 1 * z, 5 * z, 1.9 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cf724d';
    ctx.strokeStyle = '#47210f';
    ctx.lineWidth = Math.max(0.9, 1.2 * z);
    ctx.beginPath();
    ctx.moveTo(pot.x - 4 * z, pot.y - 6.5 * z);
    ctx.lineTo(pot.x + 4 * z, pot.y - 6.5 * z);
    ctx.lineTo(pot.x + 2.8 * z, pot.y);
    ctx.lineTo(pot.x - 2.8 * z, pot.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5da85e';
    ctx.strokeStyle = '#244726';
    ctx.beginPath();
    ctx.arc(pot.x - 2.2 * z, pot.y - 8.5 * z, 3.2 * z, 0, Math.PI * 2);
    ctx.arc(pot.x + 2.2 * z, pot.y - 8.8 * z, 2.9 * z, 0, Math.PI * 2);
    ctx.arc(pot.x, pot.y - 11.2 * z, 3.1 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * 3D extruded Arched Door (Cottage Door or Fairy Door) with:
 * - thick extruded timber arch casing & deep inner wall jamb
 * - raised 3D threshold step seated on the floor
 * - CLOSED: recessed paneled door slab with upper arched window, brass hinges & doorknob
 * - OPEN: sunlit outdoor meadow view inside the deep recess + a real 3D swung-open door leaf!
 */
export function drawExtrudedDoor(
  ctx: CanvasRenderingContext2D,
  wf: WallFrame,
  variant: 'cottage' | 'fairy',
  isOpen: boolean,
): void {
  const z = wf.zoom;
  const shade = wf.side === 'right';
  const u0 = 0.20;
  const u1 = 0.80;
  const vSpring = 0.44;
  const vBot = 0.965;
  const archH = 0.145;
  const frameU = 0.085;
  const frameV = 0.045;
  const casingD = 0.082;
  const isFairy = variant === 'fairy';

  // 1. Arch-shaped wall contact shadow hugging the curved door casing (no square box on top!)
  drawArchAOShadow(ctx, wf, u0 - frameU, u1 + frameU, vSpring, 1.0, archH + frameV, 0.22);

  // 2. Doorway opening interior at d = 0 (outdoor meadow when open, paneled door slab when closed)
  ctx.save();
  traceArchPath(ctx, wf, u0, u1, vSpring, vBot, archH, 0, 16);
  ctx.clip();

  const pTop = wf.pt(0.5, vSpring - archH, 0);
  const pBot = wf.pt(0.5, vBot, 0);

  if (isOpen) {
    // Bright sunlit outdoor meadow sky & garden path
    const sky = ctx.createLinearGradient(pTop.x, pTop.y, pBot.x, pBot.y);
    sky.addColorStop(0, '#62b8e8');
    sky.addColorStop(0.55, '#fff0b8');
    sky.addColorStop(1, isFairy ? '#ccf5d8' : '#ffd8a8');
    ctx.fillStyle = sky;
    ctx.fillRect(Math.min(pTop.x, pBot.x) - 90 * z, pTop.y - 20 * z, 180 * z, pBot.y - pTop.y + 45 * z);

    const sun = wf.pt(isFairy ? 0.56 : 0.40, 0.47, 0);
    ctx.fillStyle = 'rgba(255, 248, 200, 0.72)';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 12 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 6 * z, 0, Math.PI * 2);
    ctx.fill();

    // Rolling emerald hills
    const h1 = wf.pt(0.32, 0.87, 0);
    const h2 = wf.pt(0.72, 0.89, 0);
    ctx.fillStyle = '#70b86b';
    ctx.beginPath();
    ctx.arc(h1.x, h1.y, 32 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e9652';
    ctx.beginPath();
    ctx.arc(h2.x, h2.y, 30 * z, 0, Math.PI * 2);
    ctx.fill();

    // Winding cobblestone/dirt path leading out
    quad(ctx, wf.pt(0.45, 0.78, 0), wf.pt(0.55, 0.78, 0), wf.pt(0.68, vBot, 0), wf.pt(0.32, vBot, 0), '#ebd6aa');

    if (isFairy) {
      // Soft floating fairy sparkles in the open doorway
      const sp1 = wf.pt(0.64, 0.56, 0);
      const sp2 = wf.pt(0.46, 0.68, 0);
      ctx.fillStyle = '#fff9ba';
      ctx.beginPath();
      ctx.arc(sp1.x, sp1.y, 2.4 * z, 0, Math.PI * 2);
      ctx.arc(sp2.x, sp2.y, 1.8 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top inner arch cast shadow inside open doorway
    quad(
      ctx,
      wf.pt(u0, vSpring - archH, 0),
      wf.pt(u1, vSpring - archH, 0),
      wf.pt(u1, vSpring - 0.02, 0),
      wf.pt(u0, vSpring - 0.02, 0),
      'rgba(24, 14, 6, 0.2)',
    );
  } else {
    // Closed recessed door slab (sits slightly recessed behind outer casing at d = 0.02)
    const slabFill = isFairy ? (shade ? '#266156' : '#2e7366') : (shade ? '#945a2f' : '#a86a3a');
    quad(ctx, wf.pt(u0, vSpring - archH, 0), wf.pt(u1, vSpring - archH, 0), wf.pt(u1, vBot, 0), wf.pt(u0, vBot, 0), slabFill);

    // Subtle vertical wood planks
    ctx.strokeStyle = isFairy ? '#1a473e' : '#6c3c19';
    ctx.lineWidth = Math.max(0.8, 1.2 * z);
    for (const pu of [0.35, 0.5, 0.65]) {
      const pA = wf.pt(pu, vSpring - archH, 0);
      const pB = wf.pt(pu, vBot, 0);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }

    // Raised lower decorative panel with 3-tone inner bevel
    quad(
      ctx,
      wf.pt(0.28, 0.66, 0),
      wf.pt(0.72, 0.66, 0),
      wf.pt(0.72, 0.90, 0),
      wf.pt(0.28, 0.90, 0),
      isFairy ? '#21544b' : '#854c24',
      isFairy ? '#e6c15c' : '#4f2810',
      Math.max(1, 1.4 * z),
    );

    if (isFairy) {
      // Glowing circular fairy door window
      const wc = wf.pt(0.5, 0.51, 0);
      ctx.fillStyle = '#ffe699';
      ctx.strokeStyle = '#e6c15c';
      ctx.lineWidth = Math.max(1.5, 2.2 * z);
      ctx.beginPath();
      ctx.arc(wc.x, wc.y, 10 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8ee0d8';
      ctx.strokeStyle = '#1f4d44';
      ctx.lineWidth = Math.max(1, 1.3 * z);
      ctx.beginPath();
      ctx.arc(wc.x, wc.y, 7.2 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny crescent emblem on lower panel
      const cc = wf.pt(0.5, 0.78, 0);
      ctx.fillStyle = '#ffe899';
      ctx.beginPath();
      ctx.arc(cc.x, cc.y, 5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#21544b';
      ctx.beginPath();
      ctx.arc(cc.x + 2 * z, cc.y - 1.2 * z, 4.2 * z, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Upper arched cottage door glass pane
      traceArchPath(ctx, wf, 0.31, 0.69, 0.49, 0.59, 0.08, 0, 12);
      ctx.fillStyle = '#8fd0eb';
      ctx.fill();
      ctx.strokeStyle = '#47240f';
      ctx.lineWidth = Math.max(1.1, 1.7 * z);
      ctx.stroke();
      const m0 = wf.pt(0.5, 0.41, 0);
      const m1 = wf.pt(0.5, 0.59, 0);
      ctx.beginPath();
      ctx.moveTo(m0.x, m0.y);
      ctx.lineTo(m1.x, m1.y);
      ctx.stroke();
      const h0 = wf.pt(0.31, 0.51, 0);
      const h1 = wf.pt(0.69, 0.51, 0);
      ctx.beginPath();
      ctx.moveTo(h0.x, h0.y);
      ctx.lineTo(h1.x, h1.y);
      ctx.stroke();
    }

    // Brass doorknob on the non-hinge side
    const knobU = wf.side === 'left' ? 0.70 : 0.30;
    const kn = wf.pt(knobU, 0.72, 0.015);
    ctx.fillStyle = '#f7cf68';
    ctx.strokeStyle = '#4a260b';
    ctx.lineWidth = Math.max(0.9, 1.3 * z);
    ctx.beginPath();
    ctx.arc(kn.x, kn.y, 3.2 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Recessed inner shadow from casing overhang
    quad(
      ctx,
      wf.pt(u0, vSpring - archH, 0),
      wf.pt(u1, vSpring - archH, 0),
      wf.pt(u1, vSpring - 0.01, 0),
      wf.pt(u0, vSpring - 0.01, 0),
      'rgba(20, 10, 4, 0.28)',
    );
  }
  ctx.restore();

  // 3. Solid 3D extruded arch casing & deep inner doorway jamb
  drawExtrudedArchCasing(ctx, wf, u0, u1, vSpring, vBot, archH, frameU, frameV, 0, casingD, {
    front: isFairy ? (shade ? '#472a18' : '#54321d') : (shade ? '#6e3a19' : '#80441f'),
    side: isFairy ? '#24130a' : '#3a1c09',
    top: isFairy ? '#8c5d36' : '#bf7e42',
    jamb: isFairy ? '#2d1a0e' : '#4a240e',
    stroke: '#241206',
    trim: isFairy ? 'rgba(230, 193, 92, 0.8)' : undefined,
  });

  // 4. When OPEN: real 3D swung-open door leaf projecting outward into the room!
  if (isOpen) {
    const hingeU = wf.side === 'left' ? u0 : u1;
    const tipU = wf.side === 'left' ? u0 + 0.14 : u1 - 0.14;
    const leafD0 = casingD * 0.45;
    const leafD1 = 0.31;
    const edgeThick = wf.side === 'left' ? 0.028 : -0.028;

    const leafFill = isFairy ? '#2a6b5f' : '#8f5429';
    const leafEdge = isFairy ? '#19423a' : '#4a240d';
    const leafTop = isFairy ? '#489988' : '#c28046';

    // Door leaf front face angled outward into the room
    quad(
      ctx,
      wf.pt(hingeU, vSpring - 0.03, leafD0),
      wf.pt(tipU, vSpring - 0.03, leafD1),
      wf.pt(tipU, vBot, leafD1),
      wf.pt(hingeU, vBot, leafD0),
      leafFill,
      '#241206',
      Math.max(1, 1.5 * z),
    );
    // Door leaf outer thickness edge
    quad(
      ctx,
      wf.pt(tipU, vSpring - 0.03, leafD1),
      wf.pt(tipU + edgeThick, vSpring - 0.03, leafD1 - 0.01),
      wf.pt(tipU + edgeThick, vBot, leafD1 - 0.01),
      wf.pt(tipU, vBot, leafD1),
      leafEdge,
      '#241206',
      Math.max(0.9, 1.2 * z),
    );
    // Door leaf top thickness edge
    quad(
      ctx,
      wf.pt(hingeU, vSpring - 0.03, leafD0),
      wf.pt(tipU, vSpring - 0.03, leafD1),
      wf.pt(tipU + edgeThick, vSpring - 0.03, leafD1 - 0.01),
      wf.pt(hingeU + edgeThick, vSpring - 0.03, leafD0 - 0.01),
      leafTop,
      '#241206',
      Math.max(0.9, 1.1 * z),
    );

    // Tiny brass doorknob on the swung-open door leaf
    const knobPos = wf.pt(hingeU + (tipU - hingeU) * 0.78, 0.72, leafD0 + (leafD1 - leafD0) * 0.78);
    ctx.fillStyle = '#f7cf68';
    ctx.strokeStyle = '#47240f';
    ctx.lineWidth = Math.max(0.8, 1.1 * z);
    ctx.beginPath();
    ctx.arc(knobPos.x, knobPos.y, 2.3 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute hanging "OPEN" sign tag mounted on the upper arch frame (cottage door)
    if (!isFairy) {
      const su0 = wf.side === 'left' ? 0.56 : 0.22;
      const su1 = su0 + 0.22;
      drawWallBox(ctx, wf, su0, su1, 0.34, 0.39, casingD, casingD + 0.025, {
        top: '#f28fa3',
        front: '#e05875',
        side: '#8c283e',
        stroke: '#4a1420',
      });
      const sc0 = wf.pt(su0 + 0.04, 0.366, casingD + 0.026);
      const sc1 = wf.pt(su1 - 0.04, 0.366, casingD + 0.026);
      ctx.strokeStyle = '#fff8e0';
      ctx.lineWidth = Math.max(1, 1.6 * z);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sc0.x, sc0.y);
      ctx.lineTo(sc1.x, sc1.y);
      ctx.stroke();
    }
  }

  // 5. Raised 3D threshold step seated firmly on the floor baseboard
  drawWallBox(ctx, wf, u0 - frameU - 0.025, u1 + frameU + 0.025, vBot, 1.0, 0, 0.14, {
    top: isFairy ? '#7d5230' : '#a86b3a',
    front: isFairy ? '#3a2212' : '#572d12',
    side: '#261206',
  });
}
