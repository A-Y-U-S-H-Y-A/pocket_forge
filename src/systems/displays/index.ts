import type { GameState, StationEntity, TeaCupItem } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getTea } from '../../data/teas';

export function stockDisplayTable(
  state: GameState,
  stationId: string,
  bus: EventBus,
  cupUid?: string,
): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'display_table' && s.display);
  if (!st || !st.display || st.display.slots.length >= st.display.maxSlots) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Display table is full!', tone: 'warn' });
    return false;
  }
  const idx = cupUid ? state.teaInventory.findIndex((c) => c.uid === cupUid) : 0;
  if (idx < 0 || idx >= state.teaInventory.length) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Brew a tea first!', tone: 'warn' });
    return false;
  }
  const [cup] = state.teaInventory.splice(idx, 1);
  const sameSlot = st.display.slots.find(
    (s) => s.teaId === cup.teaId && s.quality === cup.quality && Math.abs(s.sellMultiplier - cup.sellMultiplier) < 0.001,
  );
  if (sameSlot) {
    sameSlot.quantity = (sameSlot.quantity ?? 1) + (cup.quantity ?? 1);
  } else {
    st.display.slots.push(cup);
  }
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: getTea(cup.teaId).sparkleColor, count: 6 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: 'Displayed!', color: '#fff2cc' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function findDisplayWithTea(state: GameState): { station: StationEntity; cup: TeaCupItem } | null {
  for (const st of state.stations) {
    if (st.type === 'display_table' && st.display && st.display.slots.length > 0) {
      return { station: st, cup: st.display.slots[0] };
    }
  }
  return null;
}

export function takeCupFromDisplay(state: GameState, stationId: string, cupUid?: string): TeaCupItem | null {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'display_table' && s.display);
  if (!st || !st.display || st.display.slots.length === 0) return null;
  if (cupUid) {
    const idx = st.display.slots.findIndex((c) => c.uid === cupUid);
    if (idx >= 0) return st.display.slots.splice(idx, 1)[0];
  }
  return st.display.slots.shift() ?? null;
}

export function countDisplayedCups(state: GameState): number {
  let total = 0;
  for (const st of state.stations) {
    if (st.type === 'display_table' && st.display) {
      for (const s of st.display.slots) total += s.quantity ?? 1;
    }
  }
  return total;
}
