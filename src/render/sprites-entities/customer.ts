import { PALETTE } from '../../contracts/constants';
import type { CustomerEntity } from '../../contracts/types';
import { dist2D } from '../../core/id-gen';
import { getCustomerDef } from '../../data/customers';
import { getTea } from '../../data/teas';
import { drawItemAnimation } from '../room/item-animation';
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
  const custTex = def.textureUrl ? getSurfaceTexture(def.textureUrl, 320) : null;
  if (!custTex && !def.animation) return; // All SVGs are preloaded at startup — never flash legacy placeholders

  const effect = customer.activeEffect;
  const isMoving = dist2D(customer.gx, customer.gy, customer.targetGx, customer.targetGy) > 0.04;
  const levitating = effect === 'levitate';
  const dashing = effect === 'dash_fast';
  const sleepy = effect === 'sleepy_zzz';
  const dragon = effect === 'dragon_steam';
  const boba = effect === 'boba_bubble';
  const sparkly = effect === 'sparkle' || effect === 'rose_glow' || effect === 'rainbow_aura';

  // ---- Compute expressive walk / idle / tea-effect animation transform ----
  let lift = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let drawX = cx;

  if (levitating) {
    // Dreamy cloud float
    lift = (22 + Math.sin(timeSec * 3.6 + customer.bobSeed) * 6.5) * z;
    rotation = Math.sin(timeSec * 2 + customer.bobSeed) * 0.07;
    scaleX = 1 + Math.sin(timeSec * 3.6 + customer.bobSeed) * 0.03;
    scaleY = 1 - Math.sin(timeSec * 3.6 + customer.bobSeed) * 0.03;
  } else if (isMoving) {
    // Energetic chibi waddle walk with squash-and-stretch hop
    const walkFreq = dashing ? 18 : 11;
    const w = timeSec * walkFreq + customer.bobSeed;
    const hop = Math.abs(Math.sin(w));
    lift = hop * (dashing ? 7.5 : 5.2) * z;
    rotation = Math.sin(w) * (dashing ? 0.14 : 0.095) + (dashing ? customer.facing * 0.12 : 0);
    // Squash wider near ground (hop ≈ 0), stretch taller at apex (hop ≈ 1)
    const squash = (hop - 0.5) * 0.11;
    scaleY = 1 + squash;
    scaleX = 1 - squash * 0.8;
  } else if (sleepy) {
    // Slow drowsy sway
    const s = Math.sin(timeSec * 2.2 + customer.bobSeed);
    rotation = s * 0.09;
    scaleY = 0.96 + Math.abs(s) * 0.03;
    scaleX = 1.03 - Math.abs(s) * 0.02;
  } else if (dragon) {
    // Excited fiery kettle-steam jitter
    drawX += Math.sin(timeSec * 34 + customer.bobSeed) * 2.2 * z;
    lift = Math.abs(Math.sin(timeSec * 14 + customer.bobSeed)) * 3.5 * z;
    scaleX = 1.02;
    scaleY = 0.99;
  } else if (boba || sparkly) {
    // Joyful celebratory double-bounce
    const b = Math.abs(Math.sin(timeSec * 8.5 + customer.bobSeed));
    lift = b * 6.5 * z;
    scaleY = 1 + (b - 0.5) * 0.14;
    scaleX = 1 - (b - 0.5) * 0.11;
    rotation = Math.sin(timeSec * 4.2 + customer.bobSeed) * 0.06;
  } else {
    // Gentle idle breathing
    const breath = Math.sin(timeSec * 2.8 + customer.bobSeed);
    scaleY = 1 + breath * 0.03;
    scaleX = 1 - breath * 0.022;
  }

  // Smooth step-in pop when walking out of the doorway
  const alpha = customer.phase === 'entering' ? 0.96 : 1;
  const bodyY = cy - lift;

  // Dynamic ground shadow shrinks softly as the character hops or levitates
  const shadowScale = Math.max(0.45, 1 - lift / (44 * z));
  ctx.fillStyle = `rgba(38, 16, 6, ${levitating ? 0.24 : 0.2})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3 * z, 18 * shadowScale * z, 6.5 * shadowScale * z, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected) {
    ctx.strokeStyle = PALETTE.highlightSelect;
    ctx.lineWidth = 3.5 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3 * z, 23 * z, 10.5 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Back layer of tea effect (auras, rainbow rings, speed lines, levitation cloud)
  if (effect) {
    drawCustomerEffect(ctx, effect, drawX, bodyY, z, timeSec, 'back', customer.facing);
  }

  // Animated chibi sprite (pivot anchored neatly at boots for realistic squash/stretch & tilt).
  // Flipbook frames (when the customer type defines them) play under the same
  // walk/idle transforms; otherwise the static sprite is drawn as before.
  const drewAnim = drawItemAnimation(ctx, {
    animation: def.animation,
    happy: !!effect,
    cx: drawX,
    cy: bodyY + 4 * z,
    width: 64 * z,
    height: 80 * z,
    anchorY: 0.91,
    flipX: customer.facing < 0,
    alpha,
    scaleX,
    scaleY,
    rotation,
    timeSec,
    phase: customer.bobSeed,
  });
  if (!drewAnim && custTex) {
    drawCenteredSprite(ctx, custTex, drawX, bodyY + 4 * z, 64 * z, 80 * z, 0.91, customer.facing < 0, {
      scaleX,
      scaleY,
      rotation,
      alpha,
    });
  }

  // Front layer of tea effect (stars, petals, Zzz, boba bubble, steam, halo)
  if (effect) {
    drawCustomerEffect(ctx, effect, drawX, bodyY, z, timeSec, 'front', customer.facing);
  }

  // Parchment thought bubble with painted mini teacup (zero OS emojis)
  if (customer.desiredTeaId && (customer.phase === 'browsing' || customer.phase === 'waiting_order')) {
    const tea = getTea(customer.desiredTeaId);
    const bx = cx;
    const by = bodyY - 76 * z;
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = '#633517';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.arc(bx, by, 14 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(bx - 3 * z, by + 16 * z, 3 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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

  // Brass-framed patience gauge (sits cleanly above hats/crowns)
  if (customer.phase === 'browsing' || customer.phase === 'waiting_order') {
    const pRatio = Math.max(0, Math.min(1, customer.patienceLeft / Math.max(1, customer.maxPatience)));
    const barY = bodyY - 82 * z;
    const bw = 28 * z;
    ctx.fillStyle = '#47240f';
    ctx.fillRect(cx - bw * 0.5 - 1 * z, barY, bw + 2 * z, 5.5 * z);
    ctx.fillStyle = pRatio > 0.5 ? '#75d65c' : pRatio > 0.25 ? '#f2b838' : '#db4639';
    ctx.fillRect(cx - bw * 0.5, barY + 1 * z, bw * pRatio, 3.5 * z);
  }
}
