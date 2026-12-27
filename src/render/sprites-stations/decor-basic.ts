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
      ctx.fillStyle = 'rgba(38, 16, 6, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6 * z, 29 * z, 11 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7c4520';
      ctx.strokeStyle = '#381b09';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.roundRect(cx - 22 * z, cy - 54 * z, 44 * z, 56 * z, [5 * z, 5 * z, 2 * z, 2 * z]);
      ctx.fill();
      ctx.stroke();

      // Top cornice
      ctx.fillStyle = '#a36131';
      ctx.fillRect(cx - 25 * z, cy - 58 * z, 50 * z, 6 * z);
      ctx.strokeRect(cx - 25 * z, cy - 58 * z, 50 * z, 6 * z);

      // Recessed shelves
      ctx.fillStyle = '#47220d';
      ctx.fillRect(cx - 18 * z, cy - 46 * z, 36 * z, 14 * z);
      ctx.fillRect(cx - 18 * z, cy - 27 * z, 36 * z, 14 * z);

      const cols = ['#d95978', '#5ba895', '#e6b84c', '#8e6fc2'];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.strokeStyle = '#331708';
        ctx.lineWidth = 1.2 * z;
        ctx.fillRect(cx - 15.5 * z + i * 8.2 * z, cy - 44 * z, 6.5 * z, 11.5 * z);
        ctx.strokeRect(cx - 15.5 * z + i * 8.2 * z, cy - 44 * z, 6.5 * z, 11.5 * z);
        ctx.fillRect(cx - 14.5 * z + i * 8.2 * z, cy - 25 * z, 6.5 * z, 11.5 * z);
        ctx.strokeRect(cx - 14.5 * z + i * 8.2 * z, cy - 25 * z, 6.5 * z, 11.5 * z);
      });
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
