import { MAX_DISPLAY_QUANTITY } from '../../contracts/constants';
import type { GameState, StationEntity, TeaCupItem } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { getTea } from '../../data/teas';

function pruneEmptyDisplaySlots(station: StationEntity): void {
  if (!station.display) return;
  if (station.display.slots.some((s) => (s.quantity ?? 1) <= 0)) {
    station.display.slots = station.display.slots.filter((s) => (s.quantity ?? 1) > 0);
  }
}

export function getDisplayQuantity(station: StationEntity): number {
  pruneEmptyDisplaySlots(station);
  if (!station.display) return 0;
  return station.display.slots.reduce((sum, s) => sum + (s.quantity ?? 1), 0);
}

export function getDisplayMaxQuantity(_station: StationEntity): number {
  return MAX_DISPLAY_QUANTITY;
}

export function getDisplayTeaId(station: StationEntity): string | null {
  pruneEmptyDisplaySlots(station);
  return station.display?.slots[0]?.teaId ?? null;
}

export function canTableAcceptTea(station: StationEntity, teaId: string): boolean {
  if (station.type !== 'display_table' || !station.display) return false;
  const curTea = getDisplayTeaId(station);
  if (curTea !== null && curTea !== teaId) return false;
  return getDisplayQuantity(station) < getDisplayMaxQuantity(station);
}

export function stockDisplayTable(
  state: GameState,
  stationId: string,
  bus: EventBus,
  cupUid?: string,
): boolean {
  const st = state.stations.find((s) => s.id === stationId && s.type === 'display_table' && s.display);
  if (!st || !st.display) return false;

  const maxQty = getDisplayMaxQuantity(st);
  const curQty = getDisplayQuantity(st);
  const spaceLeft = maxQty - curQty;
  if (spaceLeft <= 0) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Display table is full (max ${maxQty})!`, tone: 'warn' });
    return false;
  }

  const curTea = getDisplayTeaId(st);
  const idx = cupUid
    ? state.teaInventory.findIndex((c) => c.uid === cupUid)
    : curTea
      ? state.teaInventory.findIndex((c) => c.teaId === curTea)
      : 0;
  if (idx < 0 || idx >= state.teaInventory.length) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: curTea ? `Need ${getTea(curTea as Parameters<typeof getTea>[0]).name} for this table!` : 'Brew a tea first!',
      tone: 'warn',
    });
    return false;
  }

  const stack = state.teaInventory[idx];
  if (curTea !== null && curTea !== stack.teaId) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: `This table only holds ${getTea(curTea as Parameters<typeof getTea>[0]).name}!`,
      tone: 'warn',
    });
    return false;
  }

  const available = stack.quantity ?? 1;
  const moveQty = Math.min(available, spaceLeft);
  if (available <= moveQty) {
    state.teaInventory.splice(idx, 1);
  } else {
    stack.quantity = available - moveQty;
  }

  if (st.display.slots.length > 0) {
    st.display.slots[0].quantity = (st.display.slots[0].quantity ?? 1) + moveQty;
    st.display.slots[0].sellMultiplier = Math.max(st.display.slots[0].sellMultiplier, stack.sellMultiplier);
  } else {
    st.display.slots.push({ ...stack, quantity: moveQty });
  }

  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'burst', gx: st.gx, gy: st.gy, kind: 'sparkle', color: getTea(stack.teaId).sparkleColor, count: 6 });
  bus.emit({ type: 'float_text', gx: st.gx, gy: st.gy, text: `Displayed ×${moveQty}!`, color: '#fff2cc' });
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
