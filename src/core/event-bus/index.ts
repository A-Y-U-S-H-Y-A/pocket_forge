import type { GameEvent } from '../../contracts/types';

export type GameEventListener = (event: GameEvent) => void;

export class EventBus {
  private listeners = new Set<GameEventListener>();

  on(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => this.off(listener);
  }

  off(listener: GameEventListener): void {
    this.listeners.delete(listener);
  }

  emit(event: GameEvent): void {
    for (const listener of [...this.listeners]) {
      listener(event);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
