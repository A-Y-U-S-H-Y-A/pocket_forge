import { PALETTE } from '../../contracts/constants';
import type { CustomerEntity } from '../../contracts/types';
import { getCustomerDef } from '../../data/customers';
import { getTea } from '../../data/teas';
import { drawCenteredSprite, getSurfaceTexture } from '../room/textures';
import { drawCustomerEffect } from './effects';

export function drawCustomer(
  ctx: CanvasRenderingContext2D,
  customer: CustomerEntity,
  cx: number,
  cy: number,
  z: number,
  timeSec: number,
  isSelected: boolean,
): void {
  const def = getCustomerDef(customer.typeId);
  const levitating = customer.activeEffect === 'levitate';
  const lift = levitating
    ? (22 + Math.sin(timeSec * 4 + customer.bobSeed) * 6) * z
    : Math.abs(Math.sin(timeSec * 6 + customer.bobSeed)) * 3.5 * z;
  const bodyY = cy - lift;

  const custTex = def.textureUrl ? getSurfaceTexture(def.textureUrl, 320) : null;
  // Ground shadow (only draw procedural shadow when SVG hasn't loaded yet, or while levitating)
  if (!custTex || levitating) {
    ctx.fillStyle = 'rgba(38, 16, 6, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * z, (levitating ? 11 : 17) * z, (levitating ? 5 : 7.5) * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isSelected) {
    ctx.strokeStyle = PALETTE.highlightSelect;
    ctx.lineWidth = 3.5 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3 * z, 23 * z, 10.5 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (custTex) {
    drawCenteredSprite(ctx, custTex, cx, bodyY + 5 * z, 64 * z, 80 * z, 0.91, customer.facing < 0);
  } else {
  // Fairy translucent wings
  if (def.style === 'fairy') {
    const flap = Math.sin(timeSec * 14 + customer.bobSeed) * 3 * z;
    ctx.fillStyle = 'rgba(255, 226, 244, 0.85)';
    ctx.strokeStyle = '#c27ba0';
    ctx.lineWidth = 1.4 * z;
    ctx.beginPath();
    ctx.ellipse(cx - 13 * z, bodyY - 17 * z + flap, 10 * z, 5.5 * z, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 13 * z, bodyY - 17 * z + flap, 10 * z, 5.5 * z, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cloak / dress with soft vertical shading & gold trim
  const cGrad = ctx.createLinearGradient(cx - 12 * z, bodyY - 22 * z, cx + 12 * z, bodyY + 2 * z);
  cGrad.addColorStop(0, def.bodyColor);
  cGrad.addColorStop(1, '#5e4238');
  ctx.fillStyle = cGrad;
  ctx.strokeStyle = '#3d200d';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 9 * z, bodyY - 22 * z);
  ctx.lineTo(cx + 9 * z, bodyY - 22 * z);
  ctx.lineTo(cx + 13 * z, bodyY + 2 * z);
  ctx.lineTo(cx - 13 * z, bodyY + 2 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold ribbon collar trim
  ctx.strokeStyle = '#f2c252';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(cx - 8 * z, bodyY - 19 * z);
  ctx.quadraticCurveTo(cx, bodyY - 13 * z, cx + 8 * z, bodyY - 19 * z);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#ffe4d0';
  ctx.strokeStyle = '#3d200d';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.arc(cx, bodyY - 30 * z, 11.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap
  ctx.fillStyle = def.hairColor;
  ctx.beginPath();
  ctx.arc(cx, bodyY - 32 * z, 11.5 * z, Math.PI * 0.96, Math.PI * 0.04);
  ctx.fill();
  ctx.stroke();

  // Expressive eyes with white catchlights & rosy cheeks
  ctx.fillStyle = '#3d200d';
  ctx.beginPath();
  ctx.arc(cx - 4 * z, bodyY - 29 * z, 2 * z, 0, Math.PI * 2);
  ctx.arc(cx + 4 * z, bodyY - 29 * z, 2 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx - 4.7 * z, bodyY - 29.7 * z, 0.8 * z, 0, Math.PI * 2);
  ctx.arc(cx + 3.3 * z, bodyY - 29.7 * z, 0.8 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 128, 152, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - 7 * z, bodyY - 25.5 * z, 2.8 * z, 1.7 * z, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 7 * z, bodyY - 25.5 * z, 2.8 * z, 1.7 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature storybook headwear
  ctx.fillStyle = def.hatColor;
  ctx.strokeStyle = '#3d200d';
  ctx.lineWidth = 1.8 * z;
  if (def.style === 'wizard') {
    ctx.beginPath();
    ctx.ellipse(cx, bodyY - 37 * z, 16 * z, 4.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 10 * z, bodyY - 38 * z);
    ctx.lineTo(cx + 2 * z, bodyY - 59 * z);
    ctx.lineTo(cx + 11 * z, bodyY - 38 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.style === 'duchess') {
    ctx.beginPath();
    ctx.moveTo(cx - 9 * z, bodyY - 39 * z);
    ctx.lineTo(cx - 6 * z, bodyY - 49 * z);
    ctx.lineTo(cx, bodyY - 42 * z);
    ctx.lineTo(cx + 6 * z, bodyY - 49 * z);
    ctx.lineTo(cx + 9 * z, bodyY - 39 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.style === 'merchant' || def.style === 'nomad') {
    ctx.beginPath();
    ctx.ellipse(cx, bodyY - 39 * z, 13 * z, 5.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  }

  // Active whimsical effect
  if (customer.activeEffect) {
    drawCustomerEffect(ctx, customer.activeEffect, cx, bodyY, z, timeSec);
  }

  // Parchment thought bubble with painted mini teacup (zero OS emojis)
  if (customer.desiredTeaId && (customer.phase === 'browsing' || customer.phase === 'waiting_order')) {
    const tea = getTea(customer.desiredTeaId);
    const bx = cx;
    const by = bodyY - 66 * z;
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = '#633517';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.arc(bx, by, 14 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini bubble tail dot
    ctx.beginPath();
    ctx.arc(bx - 3 * z, by + 16 * z, 3 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini painted teacup inside bubble
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#5c3315';
    ctx.lineWidth = 1.4 * z;
    ctx.beginPath();
    ctx.roundRect(bx - 6.5 * z, by - 4 * z, 13 * z, 9 * z, [1 * z, 1 * z, 5 * z, 5 * z]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tea.color;
    ctx.beginPath();
    ctx.ellipse(bx, by - 3 * z, 5.5 * z, 2.2 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brass-framed patience gauge (shows neatly above hat/crown for waiting customers)
  if (customer.phase === 'browsing' || customer.phase === 'waiting_order') {
    const pRatio = Math.max(0, Math.min(1, customer.patienceLeft / Math.max(1, customer.maxPatience)));
    const barY = bodyY - 78 * z;
    const bw = 28 * z;
    ctx.fillStyle = '#47240f';
    ctx.fillRect(cx - bw * 0.5 - 1 * z, barY, bw + 2 * z, 5.5 * z);
    ctx.fillStyle = pRatio > 0.5 ? '#75d65c' : pRatio > 0.25 ? '#f2b838' : '#db4639';
    ctx.fillRect(cx - bw * 0.5, barY + 1 * z, bw * pRatio, 3.5 * z);
  }
}
