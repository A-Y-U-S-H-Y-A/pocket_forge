import type { GameState, UIAction } from '../../contracts/types';
import { clearAllGameLocalData } from '../../core/storage';
import { svgClose } from '../icons';

export class SettingsModalView {
  private backdrop: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private onAction: (action: UIAction) => void;
  private lastKey = '';

  constructor(root: HTMLElement, onAction: (action: UIAction) => void) {
    this.onAction = onAction;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop hidden';
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) onAction({ type: 'CLOSE_MODAL' });
    });

    const card = document.createElement('div');
    card.className = 'modal-card';
    const header = document.createElement('div');
    header.className = 'modal-header';
    const title = document.createElement('h2');
    title.textContent = 'Settings';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close-btn';
    closeBtn.innerHTML = svgClose(16);
    closeBtn.addEventListener('click', () => onAction({ type: 'CLOSE_MODAL' }));
    header.append(title, closeBtn);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'modal-body';
    card.append(header, this.bodyEl);
    this.backdrop.appendChild(card);
    root.appendChild(this.backdrop);
  }

  render(state: GameState): void {
    if (state.activeModal !== 'settings') {
      this.backdrop.classList.add('hidden');
      this.lastKey = '';
      return;
    }
    this.backdrop.classList.remove('hidden');
    if (state.moveGesture === this.lastKey) return;
    this.lastKey = state.moveGesture;

    this.bodyEl.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'settings-options';

    const label = document.createElement('div');
    label.className = 'section-label';
    label.textContent = 'Move items';
    wrap.appendChild(label);

    const options: Array<{ gesture: 'hold' | 'doubleTap'; title: string; desc: string }> = [
      {
        gesture: 'hold',
        title: 'Tap + Hold + Leave',
        desc: 'Press and hold an item to pick it up, drag it, then let go to drop it.',
      },
      {
        gesture: 'doubleTap',
        title: 'Double Tap + Leave',
        desc: 'Double-tap an item to pick it up, drag it, then let go to drop it.',
      },
    ];
    for (const opt of options) {
      const active = state.moveGesture === opt.gesture;
      const group = document.createElement('div');
      group.className = 'settings-option';
      const btn = document.createElement('button');
      btn.className = `ui-btn ${active ? 'ui-btn-primary' : ''}`;
      btn.textContent = `${active ? '✓ ' : ''}${opt.title}`;
      btn.addEventListener('click', () => this.onAction({ type: 'SET_MOVE_GESTURE', gesture: opt.gesture }));
      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = opt.desc;
      group.append(btn, desc);
      wrap.appendChild(group);
    }

    const dangerLabel = document.createElement('div');
    dangerLabel.className = 'section-label';
    dangerLabel.textContent = 'Danger Zone';
    wrap.appendChild(dangerLabel);

    const dangerGroup = document.createElement('div');
    dangerGroup.className = 'settings-option';
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'ui-btn settings-danger-btn';
    deleteBtn.textContent = 'Delete All Local Data';
    deleteBtn.style.borderColor = '#b3372a';
    deleteBtn.style.color = '#b3372a';
    deleteBtn.addEventListener('click', () => {
      const confirmed = window.confirm(
        'WARNING: Delete ALL local data?\n\nThis permanently erases your saved game and all local storage for this game in this browser.\n\nThis cannot be undone. Continue?',
      );
      if (!confirmed) return;
      // Scoped to this game's save keys only — the main game and the clone
      // may share an origin, and each must keep its own save.
      clearAllGameLocalData();
      window.location.reload();
    });
    const dangerDesc = document.createElement('div');
    dangerDesc.className = 'item-desc';
    dangerDesc.textContent = "Erases this game's saved data in this browser (other games are untouched), then restarts fresh. Use after big changes if the save looks broken. Cannot be undone.";
    dangerGroup.append(deleteBtn, dangerDesc);
    wrap.appendChild(dangerGroup);

    this.bodyEl.appendChild(wrap);
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
