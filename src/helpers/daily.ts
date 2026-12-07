import {
  daysSince,
  finishedKeyFor as finishedKey,
  stateKeyFor as stateKey,
} from '@joewdavies/minigame-kit';

export { todayKeyLocal, msUntilLocalReset } from '@joewdavies/minigame-kit';

// Pick a fixed *calendar* epoch you won't change later.
const EPOCH_LOCAL = '2025-01-01';

// Day index that increments at LOCAL midnight, but is DST-safe.
export function dayIndexLocal(d = new Date()): number {
  return daysSince(EPOCH_LOCAL, d);
}

// Deterministic daily index over a stable country list, using LOCAL reset.
export function dailyIndex(listLength: number, d = new Date()): number {
  const idx = dayIndexLocal(d);
  return ((idx % listLength) + listLength) % listLength;
}

export const finishedKeyFor = (key: string) => finishedKey('statle', key);
export const stateKeyFor = (key: string) => stateKey('statle', key);
