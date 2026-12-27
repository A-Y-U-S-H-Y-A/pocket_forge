import type { GameState, UIAction } from '../../contracts/types';
import { getQuestByIndex } from '../../data/quests';
import { svgDockIcon } from '../icons';

export class BottomBarView {
  private el: HTMLElement;
  private plantBadge: HTMLSpanElement;
  private brewBadge: HTMLSpanElement;
  private bagBadge: HTMLSpanElement;
  private questBadge: HTMLSpanElement;
  private shopBtn: HTMLButtonElement;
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

    [, this.plantBadge] = makeBtn('garden', 'Garden', { type: 'QUICK_SELECT_ENTITY', kind: 'planter' });
    [, this.brewBadge] = makeBtn('kettle', 'Kettle', { type: 'QUICK_SELECT_ENTITY', kind: 'kettle' });
    [this.shopBtn] = makeBtn('shop', 'Shop', { type: 'OPEN_MODAL', modal: 'shop' });
    [, this.bagBadge] = makeBtn('pantry', 'Pantry', { type: 'OPEN_MODAL', modal: 'inventory' });
    [, this.questBadge] = makeBtn('quests', 'Quests', { type: 'OPEN_MODAL', modal: 'quests' });
    [this.editBtn] = makeBtn('edit', 'Decorate', { type: 'TOGGLE_DECORATE' });

    root.appendChild(this.el);
  }

  render(state: GameState): void {
    const planterNotice = state.stations.some(
      (s) => s.type === 'planter' && s.planter && (s.planter.ready || s.planter.ingredientId === null),
    );
    const kettleNotice = state.stations.some(
      (s) => s.type === 'kettle' && s.kettle && s.kettle.ready,
    );
    const q = state.quest.completedAll ? null : getQuestByIndex(state.quest.currentIndex);
    const questReady = !!q && (q.goalType === 'reach_level' ? state.level >= q.required : state.quest.progress >= q.required);

    this.plantBadge.classList.toggle('hidden', !planterNotice);
    this.brewBadge.classList.toggle('hidden', !kettleNotice);
    this.bagBadge.classList.toggle('hidden', state.teaInventory.length === 0);
    this.questBadge.classList.toggle('hidden', !questReady);
    this.shopBtn.classList.toggle('is-active', state.activeModal === 'shop');
    this.editBtn.classList.toggle('is-active', state.decorateMode);
  }

  destroy(): void {
    this.el.remove();
  }
}
