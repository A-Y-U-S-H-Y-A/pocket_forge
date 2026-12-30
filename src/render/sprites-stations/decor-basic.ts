import type { DecorId } from '../../contracts/ids';

export function drawBasicDecor(
  ctx: CanvasRenderingContext2D,
  decorId: DecorId,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
): boolean {
  switch (decorId) {
    case 'pastel_rug': {
      ctx.fillStyle = '#cf7f98';
      ctx.strokeStyle = '#5c2838';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 20 * z);
      ctx.lineTo(cx + 40 * z, cy);
      ctx.lineTo(cx, cy + 20 * z);
      ctx.lineTo(cx - 40 * z, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cream & gold embroidered inner border
      ctx.strokeStyle = '#fff0cc';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 15 * z);
      ctx.lineTo(cx + 30 * z, cy);
      ctx.lineTo(cx, cy + 15 * z);
      ctx.lineTo(cx - 30 * z, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#e5a4b8';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9 * z);
      ctx.lineTo(cx + 18 * z, cy);
      ctx.lineTo(cx, cy + 9 * z);
      ctx.lineTo(cx - 18 * z, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8b648';
      ctx.lineWidth = 1.6 * z;
      ctx.stroke();
      return true;
    }
    case 'paper_lantern': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5 * z, 15 * z, 6.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      // Base & pole
      ctx.fillStyle = '#6b3918';
      ctx.strokeStyle = '#381b09';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2 * z, 9 * z, 4.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#4f2810';
      ctx.lineWidth = 4 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2 * z);
      ctx.lineTo(cx, cy - 50 * z);
      ctx.lineTo(cx + 13 * z, cy - 50 * z);
      ctx.stroke();

      // Warm radial glow
      const glow = 0.28 + Math.sin(timeSec * 3) * 0.08;
      const g = ctx.createRadialGradient(cx + 13 * z, cy - 34 * z, 2 * z, cx + 13 * z, cy - 34 * z, 24 * z);
      g.addColorStop(0, `rgba(255, 224, 130, ${glow})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx + 13 * z, cy - 34 * z, 24 * z, 0, Math.PI * 2);
      ctx.fill();

      // Ribbed paper lantern body
      const lGrad = ctx.createRadialGradient(cx + 10 * z, cy - 38 * z, 2 * z, cx + 13 * z, cy - 35 * z, 13 * z);
      lGrad.addColorStop(0, '#fff7cc');
      lGrad.addColorStop(0.65, '#f2b852');
      lGrad.addColorStop(1, '#c96f28');
      ctx.fillStyle = lGrad;
      ctx.strokeStyle = '#5c2a0d';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath();
      ctx.ellipse(cx + 13 * z, cy - 35 * z, 10 * z, 12.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Caps & tassel
      ctx.fillStyle = '#5c2a0d';
      ctx.fillRect(cx + 8 * z, cy - 48 * z, 10 * z, 3 * z);
      ctx.fillRect(cx + 8 * z, cy - 23 * z, 10 * z, 3 * z);
      ctx.strokeStyle = '#c93848';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(cx + 13 * z, cy - 20 * z);
      ctx.lineTo(cx + 13 * z, cy - 13 * z);
      ctx.stroke();
      return true;
    }
    case 'tea_bookshelf': {
      // Ground ambient occlusion shadow aligned with the isometric cabinet footprint
      ctx.fillStyle = 'rgba(38, 16, 6, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx + 2 * z, cy + 7 * z, 32 * z, 13 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      const lw = Math.max(1.2, 1.8 * z);
      const outline = '#381b09';
      // 2:1 isometric box vectors from base center
      // Front-left face faces down-left (+y/+x shelf opening), right face faces down-right (dark side)
      const dxL = -24 * z;
      const dyL = -12 * z;
      const dxR = 14 * z;
      const dyR = -7 * z;
      const h = 56 * z;

      const bMid = { x: cx + 6 * z, y: cy + 8 * z };
      const bLeft = { x: bMid.x + dxL, y: bMid.y + dyL };
      const bRight = { x: bMid.x + dxR, y: bMid.y + dyR };
      const bBack = { x: bLeft.x + dxR, y: bLeft.y + dyR };

      const tMid = { x: bMid.x, y: bMid.y - h };
      const tLeft = { x: bLeft.x, y: bLeft.y - h };
      const tRight = { x: bRight.x, y: bRight.y - h };
      const tBack = { x: bBack.x, y: bBack.y - h };

      const poly = (pts: Array<{ x: number; y: number }>, fill: string | CanvasGradient, stroke?: string) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      };

      // Right shaded cabinet side face (darkest tone)
      poly([bMid, bRight, tRight, tMid], '#4e2711', outline);
      // Subtle inset wood panel on right side
      poly([
        { x: bMid.x + dxR * 0.2, y: bMid.y + dyR * 0.2 - 8 * z },
        { x: bMid.x + dxR * 0.82, y: bMid.y + dyR * 0.82 - 8 * z },
        { x: bMid.x + dxR * 0.82, y: bMid.y + dyR * 0.82 - h + 8 * z },
        { x: bMid.x + dxR * 0.2, y: bMid.y + dyR * 0.2 - h + 8 * z },
      ], '#43210e', '#2c1406');

      // Left main cabinet face (medium tone)
      poly([bLeft, bMid, tMid, tLeft], '#854a22', outline);

      // Helper for mapping (u, v) on left face [0..1] x [0..1 (top->bot)]
      const lf = (u: number, v: number, depthIn = 0) => ({
        x: tLeft.x + (tMid.x - tLeft.x) * u + dxR * depthIn,
        y: tLeft.y + (tMid.y - tLeft.y) * u + h * v + dyR * depthIn,
      });

      // Two deep recessed shelf cubbies with back AO shadow & inner side wall
      const cubbies: Array<{ v0: number; v1: number; row: number }> = [
        { v0: 0.14, v1: 0.44, row: 0 },
        { v0: 0.52, v1: 0.82, row: 1 },
      ];
      const bookCols = ['#d95978', '#5ba895', '#e6b84c', '#8e6fc2'];
      for (const cub of cubbies) {
        const u0 = 0.1;
        const u1 = 0.9;
        // Back wall of recessed cubby
        poly([lf(u0, cub.v0, 0.26), lf(u1, cub.v0, 0.26), lf(u1, cub.v1, 0.26), lf(u0, cub.v1, 0.26)], '#331708');
        // Visible inner far side wall of cubby
        poly([lf(u0, cub.v0, 0), lf(u0, cub.v0, 0.26), lf(u0, cub.v1, 0.26), lf(u0, cub.v1, 0)], '#542a10');
        // Bright top surface of the shelf plank inside the cubby
        poly([lf(u0, cub.v1, 0), lf(u1, cub.v1, 0), lf(u1, cub.v1, 0.26), lf(u0, cub.v1, 0.26)], '#b8763e');
        // Top inner cast shadow strip
        poly([lf(u0, cub.v0, 0), lf(u1, cub.v0, 0), lf(u1, cub.v0 + 0.08, 0.22), lf(u0, cub.v0 + 0.08, 0.22)], 'rgba(18, 7, 2, 0.5)');

        // 3D upright books & tea jars resting on the recessed shelf
        for (let i = 0; i < 4; i += 1) {
          const bu0 = u0 + 0.08 + i * 0.18;
          const bu1 = bu0 + 0.14;
          const bvTop = cub.v0 + (cub.row === 0 ? 0.06 + (i % 2) * 0.04 : 0.08 + ((i + 1) % 2) * 0.04);
          // Spine (front face)
          poly([lf(bu0, bvTop, 0.06), lf(bu1, bvTop, 0.06), lf(bu1, cub.v1 - 0.01, 0.06), lf(bu0, cub.v1 - 0.01, 0.06)], bookCols[(i + cub.row) % bookCols.length], '#2b1306');
          // Top edge of book (lighter highlight)
          poly([lf(bu0, bvTop, 0.06), lf(bu1, bvTop, 0.06), lf(bu1, bvTop, 0.18), lf(bu0, bvTop, 0.18)], '#fff1d0');
        }

        // Outer border crisp rim of cubby
        poly([lf(u0, cub.v0), lf(u1, cub.v0), lf(u1, cub.v1), lf(u0, cub.v1)], 'rgba(0,0,0,0)', '#381b09');
      }

      // Bright top surface & overhanging cornice molding
      const pad = 2.5 * z;
      const cMid = { x: tMid.x, y: tMid.y + pad * 0.4 };
      const cLeft = { x: tLeft.x - pad, y: tLeft.y };
      const cRight = { x: tRight.x + pad, y: tRight.y };
      const cBack = { x: tBack.x, y: tBack.y - pad * 0.4 };
      const ch = 6 * z;

      poly([cMid, cRight, { x: cRight.x, y: cRight.y - ch }, { x: cMid.x, y: cMid.y - ch }], '#5c2e13', outline);
      poly([cLeft, cMid, { x: cMid.x, y: cMid.y - ch }, { x: cLeft.x, y: cLeft.y - ch }], '#a86431', outline);
      poly([
        { x: cMid.x, y: cMid.y - ch },
        { x: cRight.x, y: cRight.y - ch },
        { x: cBack.x, y: cBack.y - ch },
        { x: cLeft.x, y: cLeft.y - ch },
      ], '#d9985a', outline);
      return true;
    }
    case 'herb_barrel': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5 * z, 21 * z, 9.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      const bGrad = ctx.createLinearGradient(cx - 17 * z, cy, cx + 17 * z, cy);
      bGrad.addColorStop(0, '#c2834c');
      bGrad.addColorStop(0.5, '#a16432');
      bGrad.addColorStop(1, '#6b3b17');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#381b09';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 12 * z, 16.5 * z, 18.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iron hoops
      ctx.strokeStyle = '#4f4640';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 18 * z, 15.5 * z, 4 * z, 0, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy - 5 * z, 15.5 * z, 4 * z, 0, 0, Math.PI);
      ctx.stroke();

      // Lush overflowing herbs
      ctx.fillStyle = '#5ba15c';
      ctx.strokeStyle = '#244726';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.arc(cx - 6 * z, cy - 26 * z, 9 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78c973';
      ctx.beginPath();
      ctx.arc(cx + 6 * z, cy - 27 * z, 8.5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return true;
    }
    case 'flower_arch': {
      ctx.fillStyle = 'rgba(38, 16, 6, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx - 24 * z, cy + 2 * z, 8 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 24 * z, cy + 2 * z, 8 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      // Thick dark vine outline + green inner vine
      ctx.strokeStyle = '#294a28';
      ctx.lineWidth = 10 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy - 6 * z, 26 * z, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#6eb065';
      ctx.lineWidth = 6 * z;
      ctx.stroke();

      for (let i = 0; i <= 6; i += 1) {
        const a = Math.PI + (i / 6) * Math.PI;
        const fx = cx + Math.cos(a) * 26 * z;
        const fy = cy - 6 * z + Math.sin(a) * 26 * z;
        ctx.fillStyle = i % 2 === 0 ? '#f598b5' : '#ffe1ec';
        ctx.strokeStyle = '#78324a';
        ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.arc(fx, fy, 6 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe57a';
        ctx.beginPath();
        ctx.arc(fx, fy, 2 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    default:
      return false;
  }
}
