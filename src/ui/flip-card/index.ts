import { ITEM_RIBBON_ENABLED } from '../../contracts/constants';
import type { ItemAnimationDef } from '../../contracts/types';

/** Shop-card flipbook preview props for any item whose def carries an animation. */
export function animationPreviewProps(
  animation?: ItemAnimationDef,
): { animatedFrames?: string[]; animatedFrameDurationSec?: number } {
  const clip = animation?.clips[animation.idleClip];
  return clip && clip.frames.length > 0
    ? { animatedFrames: clip.frames, animatedFrameDurationSec: clip.frameDurationSec }
    : {};
}

interface CardAnimation {
  el: HTMLElement;
  frames: string[];
  frameMs: number;
}
const cardAnimations = new Set<CardAnimation>();
let cardTickerStarted = false;

function registerCardAnimation(el: HTMLElement, frames: string[], frameDurationSec: number): void {
  for (const src of frames) {
    const img = new Image();
    img.src = src;
  }
  cardAnimations.add({ el, frames, frameMs: Math.max(16, frameDurationSec * 1000) });
  if (cardTickerStarted) return;
  cardTickerStarted = true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const loop = (t: number): void => {
    for (const a of [...cardAnimations]) {
      if (!a.el.isConnected) {
        cardAnimations.delete(a);
        continue;
      }
      const url = `url("${a.frames[Math.floor(t / a.frameMs) % a.frames.length]}")`;
      if (a.el.style.backgroundImage !== url) a.el.style.backgroundImage = url;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Shared shop-style item card: front = name + ⓘ row, large art, count row, one action button.
// Back (flip) = only a × button on the top row and the description filling the rest of the card.
export interface FlipCardOptions {
  name: string;
  artHtml: string;
  description: string;
  ownedText: string;
  ownedHtml?: string;
  ribbon: string;
  locked: boolean;
  actionLabelHtml: string;
  actionDisabled: boolean;
  actionClass: string;
  onActionButton: () => void;
  // Optional flipbook frames cycled as the card's art preview (see animationPreviewProps).
  animatedFrames?: string[];
  animatedFrameDurationSec?: number;
  // Optional second button shown next to the primary (e.g. Buy alongside Place when owned).
  secondaryAction?: {
    labelHtml: string;
    disabled: boolean;
    className: string;
    onActionButton: () => void;
  };
}

export function createFlipCard(opts: FlipCardOptions): HTMLDivElement {
  const card = document.createElement('div');
  card.className = `item-card shop-item${opts.locked ? ' is-locked' : ''}`;

  const infoBtns: HTMLButtonElement[] = [];
  const makeTopRow = (withTitle: boolean): HTMLDivElement => {
    const row = document.createElement('div');
    row.className = `item-top-row${withTitle ? '' : ' item-top-row-back'}`;
    const infoBtn = document.createElement('button');
    infoBtn.className = 'item-info-btn';
    infoBtn.type = 'button';
    infoBtn.textContent = 'i';
    infoBtn.title = `About ${opts.name}`;
    infoBtn.setAttribute('aria-label', `About ${opts.name}`);
    infoBtn.setAttribute('aria-expanded', 'false');
    infoBtn.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      for (const b of infoBtns) {
        b.textContent = flipped ? '×' : 'i';
        b.title = flipped ? 'Close' : `About ${opts.name}`;
        b.setAttribute('aria-label', flipped ? 'Close' : `About ${opts.name}`);
        b.setAttribute('aria-expanded', String(flipped));
      }
    });
    infoBtns.push(infoBtn);
    if (withTitle) {
      const title = document.createElement('div');
      title.className = 'item-title';
      title.textContent = opts.name;
      row.append(title, infoBtn);
    } else {
      row.append(infoBtn);
    }
    return row;
  };

  const flipInner = document.createElement('div');
  flipInner.className = 'flip-inner';

  const ownedRow = document.createElement('div');
  ownedRow.className = 'item-owned-row';
  if (opts.ownedHtml !== undefined) ownedRow.innerHTML = opts.ownedHtml;
  else ownedRow.textContent = opts.ownedText;

  const btn = document.createElement('button');
  btn.className = `ui-btn ${opts.actionClass}`;
  btn.innerHTML = opts.actionLabelHtml;
  btn.disabled = opts.actionDisabled;
  btn.addEventListener('click', opts.onActionButton);

  const actionsRow = document.createElement('div');
  actionsRow.className = 'item-actions';
  actionsRow.appendChild(btn);
  if (opts.secondaryAction) {
    btn.style.flex = '0 0 36%';
    const secondaryBtn = document.createElement('button');
    secondaryBtn.className = `ui-btn ${opts.secondaryAction.className}`;
    secondaryBtn.innerHTML = opts.secondaryAction.labelHtml;
    secondaryBtn.disabled = opts.secondaryAction.disabled;
    secondaryBtn.style.flex = '1';
    secondaryBtn.addEventListener('click', opts.secondaryAction.onActionButton);
    actionsRow.appendChild(secondaryBtn);
  }

  const front = document.createElement('div');
  front.className = 'flip-face flip-front';
  const art = document.createElement('div');
  art.className = 'item-art';
  art.innerHTML = opts.artHtml;
  if (ITEM_RIBBON_ENABLED) {
    const ribbon = document.createElement('div');
    ribbon.className = 'item-ribbon';
    ribbon.textContent = opts.ribbon;
    art.appendChild(ribbon);
  }
  if (opts.animatedFrames && opts.animatedFrames.length > 0) {
    const imgEl = art.querySelector('.item-art-img') as HTMLElement | null;
    if (imgEl) {
      registerCardAnimation(imgEl, opts.animatedFrames, opts.animatedFrameDurationSec ?? 0.1);
    }
  }
  front.append(makeTopRow(true), art, ownedRow, actionsRow);

  const back = document.createElement('div');
  back.className = 'flip-face flip-back';
  const desc = document.createElement('div');
  desc.className = 'item-back-desc';
  desc.textContent = opts.description;
  back.append(makeTopRow(false), desc);

  flipInner.append(front, back);
  card.append(flipInner);
  return card;
}

// Mouse/pen drag-to-scroll (touch uses native momentum scrolling). A real drag
// suppresses the click it ends on, so buttons/flip don't fire after scrolling.
// For an item row the actual scroller is the (recreated) card grid inside el.
export function attachDragScroll(el: HTMLElement, axis: 'x' | 'y'): void {
  let start = 0;
  let startScroll = 0;
  let dragging = false;
  let moved = false;
  let suppressClick = false;
  const scrollerOf = (): HTMLElement =>
    axis === 'x' ? ((el.querySelector('.card-grid') as HTMLElement | null) ?? el) : el;
  // Capture-phase click guard: only swallows the click that ends a real drag.
  // NOTE: never setPointerCapture on el here — capture retargets the click to el,
  // which would make every button inside the scroll area unclickable.
  el.addEventListener(
    'click',
    (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    },
    true,
  );
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    dragging = true;
    moved = false;
    suppressClick = false;
    start = axis === 'x' ? e.clientX : e.clientY;
    const sc = scrollerOf();
    startScroll = axis === 'x' ? sc.scrollLeft : sc.scrollTop;
  });
  // Track moves/ups on window so a drag keeps scrolling outside el without capture.
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const d = (axis === 'x' ? e.clientX : e.clientY) - start;
    if (Math.abs(d) > 6) moved = true;
    if (!moved) return;
    const sc = scrollerOf();
    if (axis === 'x') sc.scrollLeft = startScroll - d;
    else sc.scrollTop = startScroll - d;
  });
  const end = (): void => {
    if (moved) suppressClick = true;
    dragging = false;
    moved = false;
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}
