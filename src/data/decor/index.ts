import decorJson from './decor.json';
import type { DecorId } from '../../contracts/ids';
import type { DecorDef } from '../../contracts/types';

export const DECOR_LIST: DecorDef[] = decorJson as DecorDef[];

export const DECOR_ITEMS: Record<DecorId, DecorDef> = Object.fromEntries(
  DECOR_LIST.map((item) => [item.id, item]),
) as Record<DecorId, DecorDef>;

export function getDecor(id: DecorId): DecorDef {
  return DECOR_ITEMS[id];
}
