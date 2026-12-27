import { DOOR_GRID_X, DOOR_GRID_Y, GRID_H, GRID_W } from '../../contracts/constants';
import type { PetId } from '../../contracts/ids';
import type { GameState } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { dist2D, nextId, randomRange } from '../../core/id-gen';
import { getDecor } from '../../data/decor';
import { getLevelDef, getLevelForXp } from '../../data/levels';
import { getPet } from '../../data/pets';

function pickPetSpot(state: GameState): { gx: number; gy: number } {
  for (let tries = 0; tries < 14; tries += 1) {
    const gx = randomRange(1, GRID_W - 2);
    const gy = randomRange(2, GRID_H - 2);
    const rx = Math.round(gx);
    const ry = Math.round(gy);
    const blocked = state.stations.some((s) => {
      if (s.gx !== rx || s.gy !== ry) return false;
      if (s.type === 'decor' && s.decorId && getDecor(s.decorId).walkable) return false;
      return true;
    });
    if (!blocked) return { gx, gy };
  }
  return { gx: DOOR_GRID_X, gy: Math.max(2, DOOR_GRID_Y - 1) };
}

function grantXp(state: GameState, amount: number, bus: EventBus): void {
  state.xp += Math.max(0, Math.round(amount));
  const next = getLevelForXp(state.xp);
  while (state.level < next) {
    state.level += 1;
    const def = getLevelDef(state.level);
    state.coins += def.rewardCoins;
    state.jade += def.rewardJade;
    bus.emit({ type: 'sfx', sfx: 'levelUp' });
    bus.emit({ type: 'toast', text: `Level ${state.level}! +${def.rewardCoins}c +${def.rewardJade} Jade`, tone: 'level' });
    bus.emit({ type: 'quest_event', goalType: 'reach_level', amount: state.level });
  }
}

export function buyPet(state: GameState, petId: PetId, bus: EventBus): boolean {
  const def = getPet(petId);
  if (state.level < def.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Unlocks at Level ${def.unlockLevel}`, tone: 'warn' });
    return false;
  }
  const hasFunds = def.currency === 'coins' ? state.coins >= def.cost : state.jade >= def.cost;
  if (!hasFunds) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Not enough ${def.currency}!`, tone: 'warn' });
    return false;
  }
  if (def.currency === 'coins') state.coins -= def.cost;
  else state.jade -= def.cost;

  state.pets.push({
    id: nextId(state, 'pet'),
    petId,
    gx: DOOR_GRID_X,
    gy: DOOR_GRID_Y - 1,
    targetGx: 3,
    targetGy: 3.5,
    waitTimer: 1.5,
    petCooldownLeft: 0,
    happyTimer: 2,
    bobSeed: Math.random() * Math.PI * 2,
    facing: 1,
  });
  bus.emit({ type: 'sfx', sfx: 'buy' });
  bus.emit({ type: 'sfx', sfx: 'pet' });
  bus.emit({ type: 'burst', gx: DOOR_GRID_X, gy: DOOR_GRID_Y - 1, kind: 'heart', color: '#ff8fb0', count: 10 });
  bus.emit({ type: 'toast', text: `${def.name} joined your shop!`, tone: 'good' });
  bus.emit({ type: 'quest_event', goalType: 'buy_pet', targetId: petId, amount: 1 });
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
  grantXp(state, def.xpDrop, bus);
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

    const d = dist2D(pet.gx, pet.gy, pet.targetGx, pet.targetGy);
    if (d > 0.08) {
      const step = Math.min(d, 0.85 * dtSec);
      const dx = (pet.targetGx - pet.gx) / d;
      const dy = (pet.targetGy - pet.gy) / d;
      pet.gx += dx * step;
      pet.gy += dy * step;
      if (Math.abs(dx) > 0.05) pet.facing = dx >= 0 ? 1 : -1;
    } else {
      pet.waitTimer -= dtSec;
      if (pet.waitTimer <= 0) {
        const spot = pickPetSpot(state);
        pet.targetGx = spot.gx;
        pet.targetGy = spot.gy;
        pet.waitTimer = randomRange(2, 5);
      }
    }
  }
  return newlyReady;
}
