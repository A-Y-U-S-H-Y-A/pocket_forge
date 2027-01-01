import petsJson from './pets.json';
import petAnimationsJson from './pet-animations.json';
import type { PetId } from '../../contracts/ids';
import type { PetAnimationDef, PetDef } from '../../contracts/types';

const petAnimations = petAnimationsJson as Record<string, PetAnimationDef>;

export const PET_LIST: PetDef[] = (petsJson as PetDef[]).map((pet) => ({
  ...pet,
  ...(petAnimations[pet.id] ? { animation: petAnimations[pet.id] } : {}),
}));

export const PETS: Record<PetId, PetDef> = Object.fromEntries(
  PET_LIST.map((item) => [item.id, item]),
) as Record<PetId, PetDef>;

export function getPet(id: PetId): PetDef {
  return PETS[id];
}
