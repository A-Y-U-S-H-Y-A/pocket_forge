import petsJson from './pets.json';
import type { PetId } from '../../contracts/ids';
import type { PetDef } from '../../contracts/types';

export const PET_LIST: PetDef[] = petsJson as PetDef[];

export const PETS: Record<PetId, PetDef> = Object.fromEntries(
  PET_LIST.map((item) => [item.id, item]),
) as Record<PetId, PetDef>;

export function getPet(id: PetId): PetDef {
  return PETS[id];
}
