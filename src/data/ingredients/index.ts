import ingredientsJson from './ingredients.json';
import type { IngredientId } from '../../contracts/ids';
import type { IngredientDef } from '../../contracts/types';

export const INGREDIENT_LIST: IngredientDef[] = ingredientsJson as IngredientDef[];

export const INGREDIENTS: Record<IngredientId, IngredientDef> = Object.fromEntries(
  INGREDIENT_LIST.map((item) => [item.id, item]),
) as Record<IngredientId, IngredientDef>;

export function getIngredient(id: IngredientId): IngredientDef {
  return INGREDIENTS[id];
}
