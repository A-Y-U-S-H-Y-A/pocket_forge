import type { DecorId, IngredientId, PetId, StationBuyId, TeaId } from '../../contracts/ids';
import { getIngredient } from '../../data/ingredients';
import { getPet } from '../../data/pets';
import { getTea } from '../../data/teas';

/**
 * Custom hand-crafted inline SVG icons replacing OS emojis
 * for an authentic 2011 Breaktime Studios (Pocket Potions / Sweet Shop) look.
 */

export function svgCoin(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <defs>
      <radialGradient id="ptCoinG" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#fff4b0"/>
        <stop offset="48%" stop-color="#f2b830"/>
        <stop offset="100%" stop-color="#a86510"/>
      </radialGradient>
    </defs>
    <circle cx="14" cy="14" r="12.5" fill="url(#ptCoinG)" stroke="#5c330a" stroke-width="2"/>
    <circle cx="14" cy="14" r="8.8" fill="none" stroke="#ffe88a" stroke-width="1.3" opacity="0.85"/>
    <path d="M14 8.5c2.9 2.3 3.6 6.2 0 10.2-3.6-4-2.9-7.9 0-10.2z" fill="#a86510" opacity="0.55"/>
    <ellipse cx="10.2" cy="9.2" rx="3.4" ry="1.8" transform="rotate(-32 10.2 9.2)" fill="#fff" opacity="0.65"/>
  </svg>`;
}

export function svgJade(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <defs>
      <linearGradient id="ptJadeG" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#c6fff0"/>
        <stop offset="45%" stop-color="#2ec4a3"/>
        <stop offset="100%" stop-color="#0f6b5a"/>
      </linearGradient>
    </defs>
    <polygon points="14,2 24,10 19,25 9,25 4,10" fill="url(#ptJadeG)" stroke="#0e453b" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="14,2 20,10 14,15 8,10" fill="#d9fff4" opacity="0.55"/>
    <polyline points="4,10 14,15 24,10" fill="none" stroke="#0f6b5a" stroke-width="1.2" opacity="0.7"/>
    <line x1="14" y1="15" x2="14" y2="25" stroke="#0f6b5a" stroke-width="1.1" opacity="0.6"/>
  </svg>`;
}

export function svgStar(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <defs>
      <linearGradient id="ptStarG" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fff4b5"/>
        <stop offset="55%" stop-color="#f5b82e"/>
        <stop offset="100%" stop-color="#b86b12"/>
      </linearGradient>
    </defs>
    <path d="M14 2.2l3.4 7 7.7 1.1-5.6 5.4 1.3 7.6L14 19.6 7.2 23.3l1.3-7.6-5.6-5.4 7.7-1.1z" fill="url(#ptStarG)" stroke="#5c330a" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M14 5.2l2.1 4.4 4.8.7-3.4 3.3.2.5" fill="none" stroke="#fffbe0" stroke-width="1.1" opacity="0.7"/>
  </svg>`;
}

export function svgLevelEmblem(level: number): string {
  return `<svg class="level-star-svg" width="52" height="52" viewBox="0 0 56 56" aria-hidden="true">
    <defs>
      <radialGradient id="ptLvG" cx="38%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#fff2ad"/>
        <stop offset="52%" stop-color="#e89e26"/>
        <stop offset="100%" stop-color="#8c470b"/>
      </radialGradient>
    </defs>
    <path d="M28 2.5l6.2 7.8 9.9-1.2 1.2 9.9 7.8 6.2-4.6 8.8 1.2 9.9-9.7 2.2-5 8.6-7-4.6-7 4.6-5-8.6-9.7-2.2 1.2-9.9-4.6-8.8 7.8-6.2 1.2-9.9 9.9 1.2z"
      fill="url(#ptLvG)" stroke="#47240a" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="28" cy="28" r="15.5" fill="#fff4d6" stroke="#8c470b" stroke-width="2"/>
    <circle cx="28" cy="28" r="13" fill="url(#ptLvG)" stroke="#fff7c9" stroke-width="1.1"/>
  </svg><span class="level-star-num">${level}</span>`;
}

export function svgSound(muted: boolean, size = 18): string {
  const wave = muted
    ? '<path d="M18 9l5 6M23 9l-5 6" stroke="#9e2a2b" stroke-width="2.4" stroke-linecap="round"/>'
    : '<path d="M17.5 8.5c2 2 2 5 0 7M20.5 6c3.4 3.4 3.4 8.6 0 12" fill="none" stroke="#fff4d6" stroke-width="2" stroke-linecap="round"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 26 24" aria-hidden="true">
    <path d="M3 9h4.5L13 4v16l-5.5-5H3z" fill="#fff4d6" stroke="#47240a" stroke-width="1.8" stroke-linejoin="round"/>
    ${wave}
  </svg>`;
}

export function svgSave(size = 18): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 4h12l4 4v12H4z" fill="#fff4d6" stroke="#47240a" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="7" y="4" width="7" height="5" fill="#c98e46" stroke="#47240a" stroke-width="1.3"/>
    <rect x="7" y="13" width="10" height="7" rx="1" fill="#e8cfa8" stroke="#47240a" stroke-width="1.3"/>
  </svg>`;
}

export function svgFullscreen(minimise = false, size = 19): string {
  const c = minimise
    ? '<path d="M9 3v5H4M15 3v5h5M9 21v-5H4M15 21v-5h5" fill="none" stroke="#fff4d6" stroke-width="2.2" stroke-linecap="round"/>'
    : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="#fff4d6" stroke-width="2.2" stroke-linecap="round"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="#47240a" stroke-width="1.6" opacity="0.65"/>
    ${c}
  </svg>`;
}

export function svgSettings(size = 19): string {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315]
    .map(
      (a) =>
        `<rect x="10.7" y="1.8" width="2.6" height="5" rx="1" transform="rotate(${a} 12 12)" fill="#fff4d6" stroke="#47240a" stroke-width="1.1"/>`,
    )
    .join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    ${teeth}
    <circle cx="12" cy="12" r="6.4" fill="#fff4d6" stroke="#47240a" stroke-width="1.6"/>
    <circle cx="12" cy="12" r="2.6" fill="#c98e46" stroke="#47240a" stroke-width="1.2"/>
  </svg>`;
}

export function svgClose(size = 16): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" stroke="#fff7e6" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function svgGrandmaPortrait(size = 44): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 56 56" aria-hidden="true">
    <defs>
      <radialGradient id="gwBg" cx="45%" cy="35%" r="70%">
        <stop offset="0%" stop-color="#f5e3ff"/>
        <stop offset="100%" stop-color="#b891d4"/>
      </radialGradient>
    </defs>
    <circle cx="28" cy="28" r="26" fill="url(#gwBg)" stroke="#4f2d14" stroke-width="2.5"/>
    <path d="M10 49c3-10 10-14 18-14s15 4 18 14" fill="#6f4d9e" stroke="#3b2010" stroke-width="2"/>
    <path d="M21 35l7 7 7-7" fill="#fff3e0" stroke="#3b2010" stroke-width="1.6"/>
    <circle cx="28" cy="14" r="7" fill="#e9e4ee" stroke="#3b2010" stroke-width="2"/>
    <circle cx="28" cy="25" r="11.5" fill="#ffd9c4" stroke="#3b2010" stroke-width="2"/>
    <path d="M16 24c0-9 5-13 12-13s12 4 12 13c-3-4-7-5-12-5s-9 1-12 5z" fill="#f3eff7" stroke="#3b2010" stroke-width="1.8"/>
    <circle cx="23.5" cy="25" r="3.4" fill="none" stroke="#b88424" stroke-width="1.5"/>
    <circle cx="32.5" cy="25" r="3.4" fill="none" stroke="#b88424" stroke-width="1.5"/>
    <line x1="26.9" y1="25" x2="29.1" y2="25" stroke="#b88424" stroke-width="1.5"/>
    <circle cx="23.5" cy="25" r="1.2" fill="#3d2212"/>
    <circle cx="32.5" cy="25" r="1.2" fill="#3d2212"/>
    <circle cx="20" cy="28.5" r="2.2" fill="#f29cae" opacity="0.55"/>
    <circle cx="36" cy="28.5" r="2.2" fill="#f29cae" opacity="0.55"/>
    <path d="M24.5 30.5c2 2.2 5 2.2 7 0" fill="none" stroke="#7d3b2c" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="43" cy="15" r="3" fill="#ffe878" stroke="#8a5a0c" stroke-width="1"/>
  </svg>`;
}

export function grandmaPortrait(size = 44, imageUrl = ''): string {
  return imageUrl
    ? `<img src="${imageUrl}" alt="" width="${size}" height="${size}" style="object-fit:contain">`
    : svgGrandmaPortrait(size);
}

export function svgHerb(id: IngredientId, size = 34): string {
  const ing = getIngredient(id);
  const c = ing.color;
  const a = ing.accentColor;
  if (id === 'mint' || id === 'matcha') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 30V13" stroke="#315e35" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M18 24C10 24 6 19 8 12c6 1 10 5 10 12z" fill="${c}" stroke="#274729" stroke-width="1.7"/>
      <path d="M18 22c8 0 12-5 10-12-6 1-10 5-10 12z" fill="${c}" stroke="#274729" stroke-width="1.7"/>
      <path d="M18 14c-4-4-4-9 0-11 4 2 4 7 0 11z" fill="${a}" stroke="#274729" stroke-width="1.6"/>
      <circle cx="25" cy="9" r="2" fill="#fff" opacity="0.75"/>
    </svg>`;
  }
  if (id === 'chamomile' || id === 'sakura' || id === 'lotus' || id === 'hibiscus') {
    const center = id === 'chamomile' ? '#e39a1c' : id === 'hibiscus' ? '#ffd34e' : id === 'sakura' ? '#ffd1df' : '#fff3b8';
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 31v-9" stroke="#3d6e40" stroke-width="2.4" stroke-linecap="round"/>
      <g transform="translate(18,16)">
        <ellipse rx="4.4" ry="8" cy="-7" fill="${c}" stroke="#4a281c" stroke-width="1.4"/>
        <ellipse rx="4.4" ry="8" cy="-7" transform="rotate(72)" fill="${c}" stroke="#4a281c" stroke-width="1.4"/>
        <ellipse rx="4.4" ry="8" cy="-7" transform="rotate(144)" fill="${a}" stroke="#4a281c" stroke-width="1.4"/>
        <ellipse rx="4.4" ry="8" cy="-7" transform="rotate(216)" fill="${a}" stroke="#4a281c" stroke-width="1.4"/>
        <ellipse rx="4.4" ry="8" cy="-7" transform="rotate(288)" fill="${c}" stroke="#4a281c" stroke-width="1.4"/>
        <circle r="4.6" fill="${center}" stroke="#593311" stroke-width="1.5"/>
      </g>
    </svg>`;
  }
  if (id === 'jasmine') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M22 6a12 12 0 1 0 8 20A10 10 0 0 1 22 6z" fill="${c}" stroke="#4a3869" stroke-width="1.8"/>
      <circle cx="15" cy="14" r="3" fill="${a}" opacity="0.8"/>
      <path d="M24 9l1.2 2.4L27.6 12l-2.4 1.2L24 15.6l-1.2-2.4-2.4-1.2 2.4-1.2z" fill="#fff"/>
    </svg>`;
  }
  // ginger
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M9 26c0-6 4-8 6-9 1-5 5-9 9-8 4 1 5 6 2 10 3 2 3 8-2 9-3 1-5-1-6 0-3 3-9 2-9-2z" fill="${c}" stroke="#54270d" stroke-width="1.8"/>
    <path d="M20 11c2-4 5-5 7-4" fill="none" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="16" cy="21" r="2.2" fill="${a}" opacity="0.7"/>
  </svg>`;
}

export function svgTeaCup(id: TeaId, size = 34): string {
  const tea = getTea(id);
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M13 11c-2-3 2-5 0-8M19 10c-2-3 2-4 0-7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
    <ellipse cx="17" cy="28" rx="13" ry="4" fill="#fff6e6" stroke="#5e3a1f" stroke-width="1.7"/>
    <path d="M25 18c4 0 5 6 0 7" fill="none" stroke="#fff6e6" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M25 18c4 0 5 6 0 7" fill="none" stroke="#5e3a1f" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M7 15h20v4c0 5.5-4.5 9-10 9S7 24.5 7 19z" fill="#fff8ec" stroke="#5e3a1f" stroke-width="1.8"/>
    <ellipse cx="17" cy="15" rx="10" ry="3.6" fill="${tea.color}" stroke="#5e3a1f" stroke-width="1.6"/>
    <path d="M11 19c1.5 4 4.5 6 8.5 6" fill="none" stroke="${tea.color}" stroke-width="2.2" opacity="0.45" stroke-linecap="round"/>
    <circle cx="13" cy="14.5" r="1.8" fill="${tea.sparkleColor}" opacity="0.85"/>
  </svg>`;
}

export function svgStation(kind: StationBuyId, size = 34): string {
  if (kind === 'planter') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M8 18h20l-3 12H11z" fill="#cf754f" stroke="#4a2612" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="6" y="14" width="24" height="5" rx="2" fill="#e6926c" stroke="#4a2612" stroke-width="1.7"/>
      <path d="M18 14V6M18 11c-5-1-7-5-5-8 4 0 6 4 5 8zm0 0c5-1 7-5 5-8-4 0-6 4-5 8z" fill="#68b56b" stroke="#2c542e" stroke-width="1.4"/>
    </svg>`;
  }
  if (kind === 'kettle') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M10 15c0-8 16-8 16 0" fill="none" stroke="#4a2612" stroke-width="2.6"/>
      <path d="M24 19l6-3" stroke="#9e6d21" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="17" cy="22" rx="10" ry="8.5" fill="#e3a942" stroke="#4a2612" stroke-width="1.8"/>
      <ellipse cx="13" cy="19" rx="3.4" ry="2" fill="#fff3b5" opacity="0.7"/>
      <circle cx="17" cy="12" r="2.6" fill="#f5c962" stroke="#4a2612" stroke-width="1.5"/>
    </svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M9 17v13M27 17v13" stroke="#5c361a" stroke-width="3" stroke-linecap="round"/>
    <path d="M4 13l14-6 14 6-14 6z" fill="#fff3df" stroke="#5c361a" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M4 13v5l14 6 14-6v-5" fill="#ebd6bc" stroke="#5c361a" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;
}

export function svgDecor(id: DecorId, size = 32): string {
  switch (id) {
    case 'pastel_rug':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,7 33,18 18,29 3,18" fill="#cf7f98" stroke="#5c2838" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="18,11 28,18 18,25 8,18" fill="#e5a4b8" stroke="#fff0cc" stroke-width="1.8"/>
        <polygon points="18,14 23,18 18,22 13,18" fill="#f5c9d6" stroke="#e8b648" stroke-width="1.2"/>
      </svg>`;
    case 'paper_lantern':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M18 4v5M18 27v5" stroke="#5c2a0d" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="13" y="8" width="10" height="3" rx="1" fill="#5c2a0d"/>
        <ellipse cx="18" cy="18" rx="9" ry="9" fill="#f7b952" stroke="#5c2a0d" stroke-width="2"/>
        <ellipse cx="15" cy="15" rx="3.5" ry="2.2" fill="#fff7cc" opacity="0.8"/>
        <rect x="13" y="25" width="10" height="3" rx="1" fill="#5c2a0d"/>
        <path d="M18 28v5" stroke="#c93848" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'tea_bookshelf':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="5" y="5" width="26" height="27" rx="2.5" fill="#7c4520" stroke="#381b09" stroke-width="2"/>
        <rect x="8" y="9" width="20" height="9" fill="#47220d"/>
        <rect x="8" y="21" width="20" height="8" fill="#47220d"/>
        <rect x="9.5" y="10" width="4" height="7.5" fill="#d95978"/>
        <rect x="14.5" y="10" width="4" height="7.5" fill="#5ba895"/>
        <rect x="19.5" y="10" width="4" height="7.5" fill="#e6b84c"/>
        <rect x="10.5" y="22" width="4.5" height="6.5" fill="#8e6fc2"/>
        <rect x="16.5" y="22" width="4.5" height="6.5" fill="#d95978"/>
        <rect x="22" y="22" width="4.5" height="6.5" fill="#e6b84c"/>
      </svg>`;
    case 'herb_barrel':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="14" cy="12" r="5.5" fill="#5ba15c" stroke="#244726" stroke-width="1.5"/>
        <circle cx="22" cy="12" r="5.5" fill="#78c973" stroke="#244726" stroke-width="1.5"/>
        <ellipse cx="18" cy="23" rx="10" ry="10" fill="#a86a36" stroke="#381b09" stroke-width="2"/>
        <path d="M9 19c4 2 14 2 18 0M9 27c4 2 14 2 18 0" fill="none" stroke="#4f4640" stroke-width="2.4"/>
      </svg>`;
    case 'flower_arch':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M6 31V18a12 12 0 0 1 24 0v13" fill="none" stroke="#294a28" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M6 31V18a12 12 0 0 1 24 0v13" fill="none" stroke="#6eb065" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="8" cy="15" r="3.6" fill="#f598b5" stroke="#78324a" stroke-width="1.2"/>
        <circle cx="18" cy="7" r="3.8" fill="#ffe1ec" stroke="#78324a" stroke-width="1.2"/>
        <circle cx="28" cy="15" r="3.6" fill="#f598b5" stroke="#78324a" stroke-width="1.2"/>
        <circle cx="18" cy="7" r="1.4" fill="#ffe57a"/>
      </svg>`;
    case 'velvet_cushion':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <ellipse cx="18" cy="20" rx="13" ry="8.5" fill="#9c7cc9" stroke="#3f2259" stroke-width="2"/>
        <ellipse cx="18" cy="19" rx="12" ry="7.2" fill="none" stroke="#f2c85b" stroke-width="1.2"/>
        <circle cx="18" cy="18.5" r="2.5" fill="#f2c85b" stroke="#5e3e0c" stroke-width="1"/>
      </svg>`;
    case 'wind_chime':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M18 3v5" stroke="#4f2810" stroke-width="2" stroke-linecap="round"/>
        <path d="M10 17a8 8 0 0 1 16 0z" fill="#7ad4ed" stroke="#255c70" stroke-width="2" stroke-linejoin="round"/>
        <line x1="18" y1="17" x2="18" y2="21" stroke="#4f2810" stroke-width="1.6"/>
        <rect x="14.5" y="21" width="7" height="11" rx="1" fill="#e0faff" stroke="#2f6d82" stroke-width="1.6"/>
      </svg>`;
    case 'crystal_lamp':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <ellipse cx="18" cy="29" rx="8" ry="3.5" fill="#d99e32" stroke="#4a260c" stroke-width="1.8"/>
        <polygon points="18,4 26,15 18,26 10,15" fill="#b983f0" stroke="#421e66" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="18,6 22,15 18,19 14,15" fill="#f0dbff" opacity="0.7"/>
      </svg>`;
    case 'mini_bonsai':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="9" y="24" width="18" height="7" rx="2" fill="#8c4c32" stroke="#3d1c0c" stroke-width="1.8"/>
        <path d="M18 24c-2-5 1-8 0-12" fill="none" stroke="#4f2a14" stroke-width="4" stroke-linecap="round"/>
        <circle cx="12" cy="15" r="5.5" fill="#4e9150" stroke="#244726" stroke-width="1.5"/>
        <circle cx="24" cy="14" r="5.5" fill="#5aa65c" stroke="#244726" stroke-width="1.5"/>
        <circle cx="18" cy="10" r="6" fill="#74bd6c" stroke="#244726" stroke-width="1.5"/>
      </svg>`;
    case 'tea_banner':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M10 4v29" stroke="#4f2810" stroke-width="3" stroke-linecap="round"/>
        <path d="M11 7l18 4-3 11-15 3z" fill="#4aa896" stroke="#204f47" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="19" cy="16" r="4" fill="none" stroke="#ffe99c" stroke-width="1.6"/>
      </svg>`;
    case 'arched_window':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M7 16 A11 12 0 0 1 29 16 L29 30 L7 30 Z" fill="#8fd0eb" stroke="#5c3014" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="13" cy="14" r="3" fill="#fff7cc"/>
        <path d="M7 30 Q14 21 20 26 Q25 22 29 27 L29 30 Z" fill="#6db36b"/>
        <line x1="18" y1="4" x2="18" y2="30" stroke="#5c3014" stroke-width="1.8"/>
        <line x1="7" y1="19" x2="29" y2="19" stroke="#5c3014" stroke-width="1.8"/>
        <rect x="4" y="29" width="28" height="4" rx="1.2" fill="#7c4520" stroke="#3e1e0b" stroke-width="1.4"/>
      </svg>`;
    case 'menu_board':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M12 8 L18 3 L24 8" fill="none" stroke="#8a6239" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="6" y="7" width="24" height="24" rx="2.5" fill="#6e3a1a" stroke="#3b1c09" stroke-width="2"/>
        <rect x="9" y="10" width="18" height="18" rx="1" fill="#35473e"/>
        <line x1="12" y1="14" x2="24" y2="14" stroke="#f2c86b" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="12" y1="19" x2="21" y2="19" stroke="#fff8e0" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="12" y1="23.5" x2="22" y2="23.5" stroke="#fff8e0" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`;
    case 'apothecary_shelf':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="6" y="6" width="5" height="9" rx="1.5" fill="#e86480" stroke="#47240f" stroke-width="1.2"/>
        <rect x="13" y="5" width="5" height="10" rx="1.5" fill="#7cc48b" stroke="#2d4f33" stroke-width="1.2"/>
        <rect x="20" y="7" width="5" height="8" rx="1.5" fill="#9e88d4" stroke="#3b285c" stroke-width="1.2"/>
        <rect x="26" y="6" width="5" height="9" rx="1.5" fill="#f2be4c" stroke="#5c380c" stroke-width="1.2"/>
        <rect x="3" y="14" width="30" height="4" rx="1.2" fill="#7c4520" stroke="#3b1c09" stroke-width="1.5"/>
        <ellipse cx="12" cy="25" rx="5" ry="4" fill="#fff5e0" stroke="#47240f" stroke-width="1.4"/>
        <rect x="20" y="21" width="7" height="8" rx="1.5" fill="#6ab5c9" stroke="#254c57" stroke-width="1.4"/>
        <rect x="3" y="28" width="30" height="4" rx="1.2" fill="#7c4520" stroke="#3b1c09" stroke-width="1.5"/>
      </svg>`;
    case 'stained_window':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M7 16 A11 12 0 0 1 29 16 L29 30 L7 30 Z" fill="#f29cb8" stroke="#3c2618" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="18,6 27,16 18,26 9,16" fill="#59b8a8" stroke="#3c2618" stroke-width="1.2"/>
        <circle cx="18" cy="16" r="5" fill="#ffe68a" stroke="#3c2618" stroke-width="1.2"/>
        <circle cx="18" cy="16" r="2.2" fill="#e86f8c"/>
        <rect x="4" y="29" width="28" height="4" rx="1.2" fill="#52311b" stroke="#2c1709" stroke-width="1.4"/>
      </svg>`;
    case 'botanical_frame':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="7" y="5" width="22" height="26" rx="2" fill="#825027" stroke="#3d210b" stroke-width="2"/>
        <rect x="10" y="8" width="16" height="20" fill="#fbf2df" stroke="#d9a84e" stroke-width="1.2"/>
        <path d="M18 25 C17 19 19 15 18 12" fill="none" stroke="#4f7546" stroke-width="1.6"/>
        <ellipse cx="14" cy="19" rx="3.4" ry="1.8" transform="rotate(-30 14 19)" fill="#6ca868"/>
        <ellipse cx="22" cy="17" rx="3.4" ry="1.8" transform="rotate(30 22 17)" fill="#6ca868"/>
        <circle cx="18" cy="12" r="2.4" fill="#f0b636"/>
      </svg>`;
    case 'wall_clock':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="8,11 18,3 28,11" fill="#82461f" stroke="#361a08" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="11" y="10" width="14" height="14" rx="3" fill="#7c4520" stroke="#361a08" stroke-width="1.8"/>
        <circle cx="18" cy="17" r="5.5" fill="#fff5de" stroke="#d9a54c" stroke-width="1.6"/>
        <line x1="18" y1="17" x2="18" y2="13.5" stroke="#301809" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="18" y1="17" x2="21.5" y2="17" stroke="#301809" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="13" y="24" width="10" height="8" rx="1.5" fill="#4f2912" stroke="#361a08" stroke-width="1.4"/>
        <circle cx="18" cy="29" r="2.5" fill="#f5c95c"/>
      </svg>`;
    case 'hanging_plants':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <line x1="10" y1="13" x2="10" y2="4" stroke="#c99a40" stroke-width="1.5"/>
        <line x1="26" y1="13" x2="26" y2="4" stroke="#c99a40" stroke-width="1.5"/>
        <path d="M11 20 C9 25 12 28 10 32 M18 21 C20 26 17 29 19 33 M25 20 C27 25 24 28 26 32" fill="none" stroke="#366335" stroke-width="1.8" stroke-linecap="round"/>
        <polygon points="7,12 29,12 26,21 10,21" fill="#a86a3a" stroke="#45220e" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="12" cy="10" r="4" fill="#4f8f50"/>
        <circle cx="18" cy="9" r="4.6" fill="#68b86b"/>
        <circle cx="24" cy="10" r="4" fill="#5da65e"/>
        <circle cx="15" cy="8.5" r="1.5" fill="#f7a8c0"/>
        <circle cx="21" cy="8.5" r="1.5" fill="#ffe1ec"/>
      </svg>`;
    case 'tea_tapestry':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="5" y="6" width="26" height="3.5" rx="1.5" fill="#6e3a1a" stroke="#361a08" stroke-width="1.2"/>
        <polygon points="8,9 28,9 28,25 18,31 8,25" fill="#324163" stroke="#1e273d" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="11,12 25,12 25,24 18,28 11,24" fill="none" stroke="#e3bc62" stroke-width="1.1"/>
        <path d="M19 14 a4.5 4.5 0 1 0 3 7.5 a3.6 3.6 0 0 1 -3 -7.5 z" fill="#ffe899"/>
      </svg>`;
    case 'copper_pot_rack':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="4" y="8" width="28" height="5" rx="1.5" fill="#6e3a1a" stroke="#361a08" stroke-width="1.5"/>
        <line x1="10" y1="13" x2="10" y2="23" stroke="#c97240" stroke-width="2" stroke-linecap="round"/>
        <circle cx="10" cy="25" r="3.8" fill="#de8652" stroke="#592910" stroke-width="1.3"/>
        <line x1="18" y1="13" x2="18" y2="20" stroke="#b86434" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="18" cy="24" rx="4.5" ry="4" fill="#d97b45" stroke="#592910" stroke-width="1.3"/>
        <line x1="26" y1="13" x2="26" y2="22" stroke="#d9a54c" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="26" cy="25" r="3.4" fill="#e6cfa0" stroke="#63451c" stroke-width="1.2"/>
      </svg>`;
    case 'lantern_sconce':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="14" r="10" fill="#ffe68a" opacity="0.5"/>
        <rect x="13" y="21" width="10" height="10" rx="3" fill="#c9963c" stroke="#4f2d0d" stroke-width="1.6"/>
        <path d="M12 14 A6 6 0 0 1 24 14 L22 21 L14 21 Z" fill="#fff1a6" stroke="#5c3810" stroke-width="1.8"/>
        <path d="M13 10 L18 5 L23 10 Z" fill="#c9963c" stroke="#4f2d0d" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    case 'cottage_door':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M8 14 A10 10 0 0 1 28 14 L28 32 L8 32 Z" fill="#a86a3a" stroke="#3f1f0c" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M13 14 A5 5 0 0 1 23 14 L23 18 L13 18 Z" fill="#8fd0eb" stroke="#47240f" stroke-width="1.4"/>
        <rect x="12" y="21" width="12" height="8" rx="1" fill="#8f5429" stroke="#4f2910" stroke-width="1.2"/>
        <circle cx="24" cy="22" r="2" fill="#f7cf68" stroke="#47240f" stroke-width="1"/>
      </svg>`;
    case 'fairy_door':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M8 14 A10 10 0 0 1 28 14 L28 32 L8 32 Z" fill="#2e7366" stroke="#183d36" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="18" cy="14" r="4.5" fill="#8ee0d8" stroke="#e6c15c" stroke-width="1.8"/>
        <circle cx="18" cy="25" r="3" fill="#ffe899" opacity="0.8"/>
        <circle cx="24" cy="22" r="2" fill="#f7cf68" stroke="#5c380c" stroke-width="1"/>
      </svg>`;
    case 'jade_rug':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,7 33,18 18,29 3,18" fill="#3a8c78" stroke="#184239" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="18,11 28,18 18,25 8,18" fill="#6cc2a8" stroke="#ffeab5" stroke-width="1.8"/>
        <polygon points="18,14 23,18 18,22 13,18" fill="#98e0c9" stroke="#f0c859" stroke-width="1.2"/>
      </svg>`;
    case 'rose_lantern':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M18 4v5M18 27v5" stroke="#5e2036" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="13" y="8" width="10" height="3" rx="1" fill="#5e2036"/>
        <ellipse cx="18" cy="18" rx="9" ry="9" fill="#f598b5" stroke="#5e2036" stroke-width="2"/>
        <ellipse cx="15" cy="15" rx="3.5" ry="2.2" fill="#fff5f8" opacity="0.8"/>
        <rect x="13" y="25" width="10" height="3" rx="1" fill="#5e2036"/>
        <path d="M18 28v5" stroke="#f0c259" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'cherry_bonsai':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="9" y="24" width="18" height="7" rx="2" fill="#6b5248" stroke="#30201a" stroke-width="1.8"/>
        <path d="M18 24c-2-5 1-8 0-12" fill="none" stroke="#523020" stroke-width="4" stroke-linecap="round"/>
        <circle cx="12" cy="15" r="5.5" fill="#ed8fab" stroke="#6e2c42" stroke-width="1.5"/>
        <circle cx="24" cy="14" r="5.5" fill="#f7a8c0" stroke="#6e2c42" stroke-width="1.5"/>
        <circle cx="18" cy="10" r="6" fill="#ffd9e5" stroke="#6e2c42" stroke-width="1.5"/>
      </svg>`;
    case 'emerald_cushion':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <ellipse cx="18" cy="20" rx="13" ry="8.5" fill="#367a63" stroke="#1b4536" stroke-width="2"/>
        <ellipse cx="18" cy="19" rx="12" ry="7.2" fill="none" stroke="#f2c85b" stroke-width="1.2"/>
        <circle cx="18" cy="18.5" r="2.5" fill="#f2c85b" stroke="#5e3e0c" stroke-width="1"/>
      </svg>`;
    case 'moon_lamp':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
        <ellipse cx="18" cy="29" rx="8" ry="3.5" fill="#6b4528" stroke="#301c0c" stroke-width="1.8"/>
        <path d="M21 7 A10 10 0 1 0 26 23 A8 8 0 0 1 21 7 Z" fill="#ffe485" stroke="#7d5212" stroke-width="1.8"/>
        <circle cx="24" cy="12" r="1.8" fill="#fffce0"/>
      </svg>`;
  }
}

export function svgPet(id: PetId, size = 34): string {
  const p = getPet(id);
  if (id === 'steam_sprite') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="8" r="3.2" fill="#fff" stroke="#473861" stroke-width="1.4"/>
      <path d="M9 26c0-9 4-15 9-15s9 6 9 15c-3 2-6 3-9 3s-6-1-9-3z" fill="${p.color}" stroke="#473861" stroke-width="2"/>
      <circle cx="14.5" cy="20" r="1.8" fill="#3a2010"/>
      <circle cx="21.5" cy="20" r="1.8" fill="#3a2010"/>
      <circle cx="12" cy="23.2" r="2" fill="#d9a6f0" opacity="0.7"/>
      <circle cx="24" cy="23.2" r="2" fill="#d9a6f0" opacity="0.7"/>
    </svg>`;
  }
  if (id === 'jade_dragonet') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M12 13L9 5l6 6M24 13l3-8-6 6" fill="${p.accentColor}" stroke="#26473b" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="18" cy="20" r="10.5" fill="${p.color}" stroke="#1d4d40" stroke-width="2"/>
      <circle cx="14.5" cy="19" r="1.8" fill="#17382f"/>
      <circle cx="21.5" cy="19" r="1.8" fill="#17382f"/>
      <path d="M14 24c2.5 1.8 5.5 1.8 8 0" fill="none" stroke="#17382f" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }
  const scarf = id === 'matcha_shiba'
    ? '<rect x="10" y="26" width="16" height="4" rx="2" fill="#56a64c" stroke="#244a20" stroke-width="1.3"/>'
    : id === 'honey_shiba'
      ? '<rect x="10" y="26" width="16" height="4" rx="2" fill="#d44d68" stroke="#591826" stroke-width="1.3"/>'
      : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M9 15l3-9 6 5 6-5 3 9" fill="${p.accentColor}" stroke="#472714" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="18" cy="20" r="10.5" fill="${p.color}" stroke="#472714" stroke-width="2"/>
    <circle cx="14.5" cy="19" r="1.8" fill="#3a2010"/>
    <circle cx="21.5" cy="19" r="1.8" fill="#3a2010"/>
    <circle cx="12" cy="22.5" r="2" fill="#f09cb4" opacity="0.55"/>
    <circle cx="24" cy="22.5" r="2" fill="#f09cb4" opacity="0.55"/>
    <path d="M16 23.5c1.2 1.2 2.8 1.2 4 0" fill="none" stroke="#472714" stroke-width="1.5" stroke-linecap="round"/>
    ${scarf}
  </svg>`;
}

export function svgDockIcon(kind: 'garden' | 'kettle' | 'shop' | 'pantry' | 'quests' | 'edit', size = 28): string {
  switch (kind) {
    case 'garden':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M8 17h16l-2.5 10h-11z" fill="#d97f54" stroke="#3b1d0c" stroke-width="2"/>
        <path d="M16 16V8" stroke="#2c5228" stroke-width="2.6"/>
        <path d="M16 13c-6 0-8-5-6-9 5 0 8 4 6 9zm0 0c6 0 8-5 6-9-5 0-8 4-6 9z" fill="#92eb73" stroke="#2c5228" stroke-width="1.7"/>
      </svg>`;
    case 'kettle':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M8 14c0-7 16-7 16 0" fill="none" stroke="#3b1d0c" stroke-width="2.8"/>
        <path d="M22 18l5-3" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="15" cy="20" rx="9.5" ry="7.8" fill="#ffd970" stroke="#3b1d0c" stroke-width="2"/>
        <circle cx="15" cy="10.5" r="2.5" fill="#fff0ad" stroke="#3b1d0c" stroke-width="1.6"/>
      </svg>`;
    case 'shop':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 12h22v14H5z" fill="#fff0d4" stroke="#3b1d0c" stroke-width="2"/>
        <path d="M3 12l3-7h20l3 7z" fill="#e85878" stroke="#3b1d0c" stroke-width="2" stroke-linejoin="round"/>
        <path d="M9 12v2a3 3 0 0 1-6 0M15 12v2a3 3 0 0 1-6 0M21 12v2a3 3 0 0 1-6 0M27 12v2a3 3 0 0 1-6 0" fill="#fff6e6" stroke="#3b1d0c" stroke-width="1.5"/>
        <rect x="12" y="18" width="8" height="8" fill="#a86532" stroke="#3b1d0c" stroke-width="1.6"/>
      </svg>`;
    case 'pantry':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="5" y="9" width="22" height="17" rx="4" fill="#d9a062" stroke="#3b1d0c" stroke-width="2"/>
        <path d="M11 9V7a5 5 0 0 1 10 0v2" fill="none" stroke="#3b1d0c" stroke-width="2.4"/>
        <rect x="13" y="15" width="6" height="5" rx="1" fill="#ffe27a" stroke="#3b1d0c" stroke-width="1.6"/>
      </svg>`;
    case 'quests':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M8 6h16v20H8z" fill="#fff2cf" stroke="#3b1d0c" stroke-width="2"/>
        <line x1="12" y1="12" x2="20" y2="12" stroke="#8a562c" stroke-width="2" stroke-linecap="round"/>
        <line x1="12" y1="17" x2="20" y2="17" stroke="#8a562c" stroke-width="2" stroke-linecap="round"/>
        <circle cx="22" cy="23" r="5" fill="#d43f4d" stroke="#4a1216" stroke-width="1.6"/>
      </svg>`;
    case 'edit':
      return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M6 26l2-7L21 6l5 5L13 24z" fill="#ffd970" stroke="#3b1d0c" stroke-width="2" stroke-linejoin="round"/>
        <path d="M18 9l5 5" stroke="#8a562c" stroke-width="2"/>
        <path d="M7 10l1.4 3L11.4 14l-3 1.4L7 18.4l-1.4-3L2.6 14l3-1.4z" fill="#fff8c4" stroke="#5e3a12" stroke-width="1"/>
      </svg>`;
  }
}
