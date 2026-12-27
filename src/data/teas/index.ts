import teasJson from './teas.json';
import type { TeaId } from '../../contracts/ids';
import type { TeaDef } from '../../contracts/types';

export const TEA_LIST: TeaDef[] = teasJson as TeaDef[];

export const TEAS: Record<TeaId, TeaDef> = Object.fromEntries(
  TEA_LIST.map((item) => [item.id, item]),
) as Record<TeaId, TeaDef>;

export function getTea(id: TeaId): TeaDef {
  return TEAS[id];
}
