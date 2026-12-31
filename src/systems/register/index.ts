import {
  REGISTER_DEFAULT_X,
  REGISTER_DEFAULT_Y,
  REGISTER_ENABLED,
  REGISTER_TIERS,
} from '../../contracts/constants';
import type { GameState, StationEntity } from '../../contracts/types';
import type { EventBus } from '../../core/event-bus';
import { formatCoins, nextId } from '../../core/id-gen';
import { spendCoins, spendJade } from '../economy/currency';

export interface RegisterTier {
  id: string;
  name: string;
  cost: number;
  currency: 'coins' | 'jade';
  minReputation: number;
  unlockLevel: number;
  color: string;
  accent: string;
}

export function getRegisterTier(state: GameState): RegisterTier {
  return REGISTER_TIERS.find((t) => t.id === state.registerTierId) ?? REGISTER_TIERS[0];
}

export function getNextRegisterTier(state: GameState): RegisterTier | null {
  const idx = REGISTER_TIERS.findIndex((t) => t.id === getRegisterTier(state).id);
  return idx >= 0 && idx < REGISTER_TIERS.length - 1 ? REGISTER_TIERS[idx + 1] : null;
}

export function getRegisterStation(state: GameState): StationEntity | undefined {
  return state.stations.find((s) => s.type === 'register');
}

/** Ensure the shop has its one register (older saves predate it). */
export function ensureRegisterStation(state: GameState): StationEntity {
  const existing = getRegisterStation(state);
  if (existing) {
    existing.variant = getRegisterTier(state).id;
    return existing;
  }
  const occupied = (gx: number, gy: number) =>
    state.stations.some((s) => s.gx === gx && s.gy === gy) ||
    state.pets.some((p) => Math.round(p.gx) === gx && Math.round(p.gy) === gy);
  let spot = { gx: REGISTER_DEFAULT_X, gy: REGISTER_DEFAULT_Y };
  if (occupied(spot.gx, spot.gy) || spot.gx < 0 || spot.gy < 0 || spot.gx >= state.gridW || spot.gy >= state.gridH) {
    outer: for (let gy = 0; gy < state.gridH; gy += 1) {
      for (let gx = 0; gx < state.gridW; gx += 1) {
        if (!occupied(gx, gy)) {
          spot = { gx, gy };
          break outer;
        }
      }
    }
  }
  const station: StationEntity = {
    id: nextId(state, 'reg'),
    type: 'register',
    gx: spot.gx,
    gy: spot.gy,
    variant: getRegisterTier(state).id,
  };
  state.stations.push(station);
  return station;
}

/**
 * Credit a customer sale. With register collection enabled (Pocket Potions
 * behaviour) the coins sit in the till until tapped; otherwise they land
 * straight in the purse. Quest/level/refund/pet/trash coins stay instant.
 */
export function creditSaleCoins(state: GameState, amount: number): void {
  const payout = Math.max(0, Math.round(amount));
  if (payout <= 0) return;
  if (REGISTER_ENABLED) {
    state.registerPendingCoins = (state.registerPendingCoins ?? 0) + payout;
  } else {
    state.coins += payout;
  }
}

export function collectRegister(state: GameState, bus: EventBus, stationId?: string): boolean {
  const station =
    (stationId ? state.stations.find((s) => s.id === stationId && s.type === 'register') : undefined) ??
    getRegisterStation(state);
  const gx = station?.gx ?? REGISTER_DEFAULT_X;
  const gy = station?.gy ?? REGISTER_DEFAULT_Y;
  if (!REGISTER_ENABLED) {
    bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'toast', text: 'Register collection disabled — sales go straight to your coins.', tone: 'info' });
    return false;
  }
  const amount = Math.max(0, Math.round(state.registerPendingCoins ?? 0));
  if (amount <= 0) {
    bus.emit({ type: 'sfx', sfx: 'pop' });
    bus.emit({ type: 'float_text', gx, gy, text: 'Register empty', color: '#ffe9b8' });
    return false;
  }
  state.registerPendingCoins = 0;
  state.coins += amount;
  bus.emit({ type: 'sfx', sfx: 'register' });
  bus.emit({ type: 'burst', gx, gy, kind: 'coin', color: '#ffd94d', count: 14 });
  bus.emit({ type: 'float_text', gx, gy: gy - 0.3, text: `+${formatCoins(amount)}c`, color: '#ffe66b', scale: 1.2 });
  bus.emit({ type: 'toast', text: `Collected ${formatCoins(amount)}c from the register!`, tone: 'good' });
  bus.emit({ type: 'state_changed' });
  return true;
}

export function upgradeRegister(state: GameState, bus: EventBus): boolean {
  const station = getRegisterStation(state);
  const next = getNextRegisterTier(state);
  if (!next) {
    bus.emit({ type: 'toast', text: `Your ${getRegisterTier(state).name} is already the finest there is!`, tone: 'info' });
    return false;
  }
  if (state.level < next.unlockLevel) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `${next.name} unlocks at Level ${next.unlockLevel}!`, tone: 'warn' });
    return false;
  }
  if (state.reputation < next.minReputation) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `${next.name} needs ${next.minReputation} Reputation (you have ${state.reputation}).`, tone: 'warn' });
    return false;
  }
  const paid = next.currency === 'coins' ? spendCoins(state, next.cost) : spendJade(state, next.cost);
  if (!paid) {
    bus.emit({ type: 'sfx', sfx: 'error' });
    bus.emit({ type: 'toast', text: `Not enough ${next.currency}!`, tone: 'warn' });
    return false;
  }
  state.registerTierId = next.id;
  if (station) station.variant = next.id;
  bus.emit({ type: 'sfx', sfx: 'levelUp' });
  if (station) {
    bus.emit({ type: 'burst', gx: station.gx, gy: station.gy, kind: 'sparkle', color: next.accent, count: 16 });
    bus.emit({ type: 'float_text', gx: station.gx, gy: station.gy - 0.3, text: next.name, color: next.accent, scale: 1.15 });
  }
  bus.emit({ type: 'toast', text: `Register upgraded to ${next.name}!`, tone: 'level' });
  bus.emit({ type: 'state_changed' });
  return true;
}
