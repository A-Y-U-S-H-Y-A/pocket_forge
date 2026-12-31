import { REGISTER_ENABLED } from '../../contracts/constants';
import type { GameState, UIAction } from '../../contracts/types';
import { isFullscreen, toggleFullscreenLandscape } from '../../core/display';
import { formatCoins } from '../../core/id-gen';
import { getXpProgress } from '../../data/levels';
import { getActiveQuest, isQuestClaimable } from '../../systems/quests';
import {
  svgCoin,
  svgFullscreen,
  svgGrandmaPortrait,
  svgJade,
  svgLevelEmblem,
  svgSave,
  svgSettings,
  svgSound,
  svgStar,
} from '../icons';

export class HudBarView {
  private leftEl: HTMLDivElement;
  private rightEl: HTMLDivElement;
  private medallionBtn: HTMLButtonElement;
  private medallionBadge: HTMLSpanElement;
  private levelWrap: HTMLDivElement;
  private xpFill: HTMLDivElement;
  private xpLabel: HTMLSpanElement;
  private repVal: HTMLSpanElement;
  private coinsVal: HTMLSpanElement;
  private jadeVal: HTMLSpanElement;
  private muteBtn: HTMLButtonElement;
  private fullscreenBtn: HTMLButtonElement;
  private onFullscreenChange = (): void => this.syncFullscreenBtn();
  private lastLevel = -1;
  private lastMuted: boolean | null = null;

  constructor(root: HTMLElement, onAction: (action: UIAction) => void) {
    // Top-left cluster: Star Level emblem + XP ribbon + Reputation plate
    this.leftEl = document.createElement('div');
    this.leftEl.className = 'hud-corner-left';

    const lvCluster = document.createElement('div');
    lvCluster.className = 'hud-level-cluster';
    this.levelWrap = document.createElement('div');
    this.levelWrap.className = 'level-star-wrap';
    const xpRibbon = document.createElement('div');
    xpRibbon.className = 'hud-xp-ribbon';
    this.xpFill = document.createElement('div');
    this.xpFill.className = 'hud-xp-fill';
    this.xpLabel = document.createElement('span');
    this.xpLabel.className = 'hud-xp-label';
    xpRibbon.append(this.xpFill, this.xpLabel);
    lvCluster.append(this.levelWrap, xpRibbon);

    const repPlate = document.createElement('div');
    repPlate.className = 'hud-rep-plate';
    repPlate.innerHTML = svgStar(18);
    this.repVal = document.createElement('span');
    repPlate.appendChild(this.repVal);

    this.leftEl.append(lvCluster, repPlate);

    // Left-edge Fairy Godmother / Grandma Willow Quest Medallion
    this.medallionBtn = document.createElement('button');
    this.medallionBtn.className = 'quest-medallion';
    this.medallionBtn.title = 'Grandma Willow Quests';
    this.medallionBtn.innerHTML = svgGrandmaPortrait(52);
    this.medallionBadge = document.createElement('span');
    this.medallionBadge.className = 'quest-medallion-badge hidden';
    this.medallionBadge.textContent = '!';
    this.medallionBtn.appendChild(this.medallionBadge);
    this.medallionBtn.addEventListener('click', () => onAction({ type: 'OPEN_MODAL', modal: 'quests' }));

    // Top-right cluster: Coin & Jade counters + bevelled corner wood utility buttons
    this.rightEl = document.createElement('div');
    this.rightEl.className = 'hud-corner-right';

    const currencyRow = document.createElement('div');
    currencyRow.className = 'hud-currency-row';

    const makeCounter = (iconSvg: string): [HTMLDivElement, HTMLSpanElement] => {
      const box = document.createElement('div');
      box.className = 'hud-counter';
      box.innerHTML = iconSvg;
      const val = document.createElement('span');
      box.appendChild(val);
      return [box, val];
    };

    const [coinsBox, coinsVal] = makeCounter(svgCoin(24));
    const [jadeBox, jadeVal] = makeCounter(svgJade(24));
    this.coinsVal = coinsVal;
    this.jadeVal = jadeVal;
    currencyRow.append(coinsBox, jadeBox);

    const utilsRow = document.createElement('div');
    utilsRow.className = 'hud-utils-row';

    this.muteBtn = document.createElement('button');
    this.muteBtn.className = 'hud-wood-btn';
    this.muteBtn.title = 'Toggle Audio';
    this.muteBtn.addEventListener('click', () => onAction({ type: 'TOGGLE_MUTE' }));

    const saveBtn = document.createElement('button');
    saveBtn.className = 'hud-wood-btn';
    saveBtn.innerHTML = svgSave(19);
    saveBtn.title = 'Save Shop';
    saveBtn.addEventListener('click', () => onAction({ type: 'FORCE_SAVE' }));

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'hud-wood-btn';
    settingsBtn.innerHTML = svgSettings(19);
    settingsBtn.title = 'Settings';
    settingsBtn.setAttribute('aria-label', 'Open settings');
    settingsBtn.addEventListener('click', () => onAction({ type: 'OPEN_MODAL', modal: 'settings' }));

    this.fullscreenBtn = document.createElement('button');
    this.fullscreenBtn.className = 'hud-wood-btn';
    this.fullscreenBtn.title = 'Fullscreen & Landscape';
    this.fullscreenBtn.setAttribute('aria-label', 'Toggle fullscreen landscape');
    this.fullscreenBtn.addEventListener('click', () => {
      void toggleFullscreenLandscape().then(() => this.syncFullscreenBtn());
    });
    this.syncFullscreenBtn();
    document.addEventListener('fullscreenchange', this.onFullscreenChange);

    utilsRow.append(this.muteBtn, saveBtn, settingsBtn, this.fullscreenBtn);
    this.rightEl.append(currencyRow, utilsRow);

    root.append(this.leftEl, this.medallionBtn, this.rightEl);
  }

  render(state: GameState): void {
    const xp = getXpProgress(state.xp);
    if (state.level !== this.lastLevel) {
      this.lastLevel = state.level;
      this.levelWrap.innerHTML = svgLevelEmblem(state.level);
    }
    this.xpFill.style.width = `${Math.round(xp.ratio * 100)}%`;
    this.xpLabel.textContent = xp.isMax ? 'MAX' : `${xp.current}/${xp.needed}`;
    this.repVal.textContent = `${state.reputation} Rep`;
    const pending = REGISTER_ENABLED ? Math.max(0, Math.round(state.registerPendingCoins ?? 0)) : 0;
    this.coinsVal.textContent = pending > 0
      ? `${formatCoins(state.coins)} +${formatCoins(pending)}`
      : formatCoins(state.coins);
    this.coinsVal.title = pending > 0 ? `${formatCoins(pending)}c waiting in the register — tap it to collect!` : '';
    this.jadeVal.textContent = formatCoins(state.jade);
    if (state.muted !== this.lastMuted) {
      this.lastMuted = state.muted;
      this.muteBtn.innerHTML = svgSound(state.muted, 19);
    }
    const q = getActiveQuest(state);
    const questReady = !!q && isQuestClaimable(state);
    this.medallionBadge.classList.toggle('hidden', !questReady);
    this.medallionBtn.classList.toggle('hidden', !q);
  }

  private syncFullscreenBtn(): void {
    const fs = isFullscreen();
    this.fullscreenBtn.innerHTML = svgFullscreen(fs, 21);
    this.fullscreenBtn.classList.toggle('is-active', fs);
    this.fullscreenBtn.title = fs ? 'Exit Fullscreen' : 'Fullscreen & Landscape';
  }

  destroy(): void {
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    this.leftEl.remove();
    this.medallionBtn.remove();
    this.rightEl.remove();
  }
}
