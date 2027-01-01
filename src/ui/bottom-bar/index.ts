import type { GameState, UIAction } from '../../contracts/types';
import { svgDockIcon } from '../icons';

export class BottomBarView {
  private el: HTMLElement;
  private shopBtn: HTMLButtonElement;
  private stockBtn: HTMLButtonElement;
  private stockBadge: HTMLSpanElement;
  private editBtn: HTMLButtonElement;

  constructor(root: HTMLElement, onAction: (action: UIAction) => void) {
    this.el = document.createElement('nav');
    this.el.className = 'bottom-bar';

    const makeBtn = (
      iconKind: 'garden' | 'kettle' | 'shop' | 'pantry' | 'quests' | 'edit',
      label: string,
      action: UIAction,
    ): [HTMLButtonElement, HTMLSpanElement] => {
      const btn = document.createElement('button');
      btn.className = `dock-btn tone-${iconKind}`;
      const ic = document.createElement('span');
      ic.className = 'dock-icon';
      ic.innerHTML = svgDockIcon(iconKind, 28);
      const txt = document.createElement('span');
      txt.textContent = label;
      const badge = document.createElement('span');
      badge.className = 'dock-badge hidden';
      btn.append(ic, txt, badge);
      btn.addEventListener('click', () => onAction(action));
      this.el.appendChild(btn);
      return [btn, badge];
    };

    [this.shopBtn] = makeBtn('shop', 'Shop', { type: 'OPEN_MODAL', modal: 'shop' });
    [this.stockBtn, this.stockBadge] = makeBtn('pantry', 'Stock', { type: 'OPEN_MODAL', modal: 'inventory' });
    [this.editBtn] = makeBtn('edit', 'Decorate', { type: 'TOGGLE_DECORATE' });

    root.appendChild(this.el);
  }

  render(state: GameState): void {
    this.shopBtn.classList.toggle('is-active', state.activeModal === 'shop');
    this.stockBtn.classList.toggle('is-active', state.activeModal === 'inventory');
    const stockedCups = state.teaInventory.reduce((sum, c) => sum + (c.quantity ?? 1), 0);
    this.stockBadge.classList.toggle('hidden', stockedCups <= 0);
    this.stockBadge.textContent = `${stockedCups}`;
    this.editBtn.classList.toggle('is-active', state.decorateMode);
  }

  destroy(): void {
    this.el.remove();
  }
}
