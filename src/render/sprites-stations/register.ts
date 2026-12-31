import { REGISTER_TIERS } from '../../contracts/constants';
import type { StationEntity } from '../../contracts/types';
import { formatCoins } from '../../core/id-gen';

export function drawRegisterSprite(
  ctx: CanvasRenderingContext2D,
  station: StationEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  pendingCoins: number,
): void {
  const tier = REGISTER_TIERS.find((t) => t.id === station.variant) ?? REGISTER_TIERS[0];
  const pending = Math.max(0, Math.round(pendingCoins));

  // Ground shadow
  ctx.fillStyle = 'rgba(38, 16, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 7 * z, 28 * z, 11 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Counter body
  ctx.fillStyle = tier.color;
  ctx.strokeStyle = '#3b1e0d';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.roundRect(cx - 24 * z, cy - 20 * z, 48 * z, 26 * z, [3 * z, 3 * z, 5 * z, 5 * z]);
  ctx.fill();
  ctx.stroke();

  // Top surface
  ctx.fillStyle = tier.accent;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 20 * z, 24 * z, 7 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front panel + trim
  ctx.fillStyle = 'rgba(255, 250, 238, 0.18)';
  ctx.beginPath();
  ctx.roundRect(cx - 18 * z, cy - 13 * z, 36 * z, 15 * z, [2 * z, 2 * z, 3 * z, 3 * z]);
  ctx.fill();
  ctx.strokeStyle = tier.accent;
  ctx.lineWidth = 1.6 * z;
  ctx.stroke();

  // Display screen
  ctx.fillStyle = '#2e1a0c';
  ctx.beginPath();
  ctx.roundRect(cx - 13 * z, cy - 34 * z, 26 * z, 13 * z, [2 * z, 2 * z, 3 * z, 3 * z]);
  ctx.fill();
  ctx.strokeStyle = '#3b1e0d';
  ctx.lineWidth = 1.8 * z;
  ctx.stroke();
  ctx.fillStyle = pending > 0 ? '#ffe66b' : tier.accent;
  const label = pending > 0 ? `+${formatCoins(pending)}` : '$$$';
  ctx.font = `800 ${Math.max(9, Math.round(10 * z))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy - 27 * z);

  // Key dots
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.beginPath();
      ctx.arc(cx + (-10.5 + col * 7) * z, cy - 8 * z + row * 5 * z, 1.8 * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (pending > 0) {
    // Coin stack on the counter
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = '#f0b84d';
      ctx.strokeStyle = '#7a4613';
      ctx.lineWidth = 1.4 * z;
      ctx.beginPath();
      ctx.ellipse(cx + 16 * z, cy - 22 * z - i * 3 * z, 6 * z, 2.6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bobbing coin badge: tap me!
    const bob = Math.sin(timeSec * 4.5) * 3.5 * z;
    const by = cy - 50 * z + bob;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 232, 130, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, by, 13 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = '#7a4613';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.arc(cx, by, 9.5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a4613';
    ctx.font = `900 ${Math.max(11, Math.round(13 * z))}px system-ui, sans-serif`;
    ctx.fillText('c', cx, by + 0.5 * z);
    ctx.restore();
  }
}
