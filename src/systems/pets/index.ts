import { SELL_REFUND_RATIO } from '../../contracts/constants';
import type { PetId } from '../../contracts/ids';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { nextId } from '../../core/id-gen';
import { getPet } from '../../data/pets';
import { addXp, recomputeReputation, spendCoins, spendJade } from '../economy/currency';
import { canPlaceAt } from '../economy/placement';

export function getPetInventoryCount(state: GameState, petId: PetId): number {
  return state.petInventory[petId] ?? 0;
}

export function buyPetUnit(state: GameState, petId: PetId, bus: EventBus): boolean {
  const def = getPet(petId);
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const paid = def.currency === 'coins' ? spendCoins(state, def.cost) : spendJade(state, def.cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Not enough ${def.currency}!`, tone: 'warn' });
    return false;
  }
  state.petInventory[petId] = (state.petInventory[petId] ?? 0) + 1;
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'toast', text: `Bought ${def.name} — tap a tile to place it!`, tone: 'good' });
  bus.emit({ type: 'quest_event', goalType: 'buy_pet', targetId: petId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function buyPet(
  state: GameState,
  petId: PetId,
  gx: number,
  gy: number,
  bus: EventBus,
  fromInventory = false,
): boolean {
  const def = getPet(petId);
  if (!canPlaceAt(state, gx, gy)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Tile is occupied!', tone: 'warn' });
    return false;
  }
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  let paid: boolean;
  if (fromInventory) {
    const count = state.petInventory[petId] ?? 0;
    paid = count > 0;
    if (paid) state.petInventory[petId] = count - 1;
  } else {
    paid = def.currency === 'coins' ? spendCoins(state, def.cost) : spendJade(state, def.cost);
  }
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({
      type: 'toast',
      text: fromInventory ? 'None left in inventory!' : `Not enough ${def.currency}!`,
      tone: 'warn',
    });
    return false;
  }

  state.pets.push({
    id: nextId(state, 'pet'),
    petId,
    gx,
    gy,
    targetGx: gx,
    targetGy: gy,
    waitTimer: 0,
    petCooldownLeft: 0,
    happyTimer: 2,
    bobSeed: Math.random() * Math.PI * 2,
    facing: 1,
  });
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'sfx', sfx: 'pet' });
  bus.emit({ type: 'burst', gx, gy, kind: 'heart', color: '#ff8fb0', count: 10 });
  bus.emit({ type: 'toast', text: `${def.name} placed in your shop!`, tone: 'good' });
  if (!fromInventory) bus.emit({ type: 'quest_event', goalType: 'buy_pet', targetId: petId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function movePet(state: GameState, entityId: string, gx: number, gy: number, bus: EventBus): boolean {
  const pet = state.pets.find((p) => p.id === entityId);
  if (!pet) return false;
  if (!canPlaceAt(state, gx, gy, undefined, false, entityId)) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: 'Cannot move there!', tone: 'warn' });
    return false;
  }
  pet.gx = gx;
  pet.gy = gy;
  pet.targetGx = gx;
  pet.targetGy = gy;
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'state_changed' });
  return true;
}

/** Picks a placed mascot back up into the bag inventory (reverse of placing). */
export function putPetInInventory(state: GameState, entityId: string, bus: EventBus): boolean {
  const idx = state.pets.findIndex((p) => p.id === entityId);
  if (idx < 0) return false;
  const pet = state.pets[idx];
  state.petInventory[pet.petId] = (state.petInventory[pet.petId] ?? 0) + 1;
  state.pets.splice(idx, 1);
  if (state.selected.kind === 'pet' && state.selected.id === entityId) {
    state.selected = { kind: 'none', id: null };
  }
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'pop' });
  bus.emit({ type: 'toast', text: `${getPet(pet.petId).name} put in Inventory`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function sellPet(state: GameState, entityId: string, bus: EventBus): boolean {
  const idx = state.pets.findIndex((p) => p.id === entityId);
  if (idx < 0) return false;
  const pet = state.pets[idx];
  const def = getPet(pet.petId);
  const refund = Math.max(1, Math.floor(def.cost * SELL_REFUND_RATIO));
  if (def.currency === 'coins') {
    state.coins += refund;
    bus.emit({ type: 'float_text', gx: pet.gx, gy: pet.gy, text: `+${refund}c`, color: '#ffd966' });
  } else {
    state.jade += refund;
    bus.emit({ type: 'float_text', gx: pet.gx, gy: pet.gy, text: `+${refund} Jade`, color: '#69f0d2' });
  }
  state.pets.splice(idx, 1);
  if (state.selected.kind === 'pet' && state.selected.id === entityId) {
    state.selected = { kind: 'none', id: null };
  }
  recomputeReputation(state);
  bus.emit({ type: 'sfx', sfx: 'coin' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function petMascot(state: GameState, entityId: string, bus: EventBus): boolean {
  const pet = state.pets.find((p) => p.id === entityId);
  if (!pet) return false;
  if (pet.petCooldownLeft > 0) {
    pet.happyTimer = 1;
    bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'float_text', gx: pet.gx, gy: pet.gy, text: 'Purr~', color: '#ffc2d6' });
    return false;
  }
  const def = getPet(pet.petId);
  state.coins += def.coinDrop;
  state.jade += def.jadeDrop;
  pet.petCooldownLeft = def.petCooldownSec;
  pet.happyTimer = 2.5;
  addXp(state, def.xpDrop, bus);
  const label = def.jadeDrop > 0 ? `+${def.coinDrop}c +${def.jadeDrop} Jade` : `+${def.coinDrop}c`;
  bus.emit({ type: 'sfx', sfx: 'pet' });
  bus.emit({ type: 'burst', gx: pet.gx, gy: pet.gy, kind: 'heart', color: '#ff8fb0', count: 10 });
  bus.emit({ type: 'float_text', gx: pet.gx, gy: pet.gy, text: label, color: '#ffe0f0' });
  bus.emit({ type: 'quest_event', goalType: 'pet', targetId: pet.petId, amount: 1 });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function updatePets(state: GameState, dtSec: number): number {
  let newlyReady = 0;
  for (const pet of state.pets) {
    const wasCooling = pet.petCooldownLeft > 0;
    pet.petCooldownLeft = Math.max(0, pet.petCooldownLeft - dtSec);
    if (wasCooling && pet.petCooldownLeft === 0) newlyReady += 1;
    pet.happyTimer = Math.max(0, pet.happyTimer - dtSec);
    // Pets are stationary and stay where placed
    pet.targetGx = pet.gx;
    pet.targetGy = pet.gy;
  }
  return newlyReady;
}
