import type { HitParams, HitResult } from './fighter';

export type HitKind = 'none' | 'chip' | 'light' | 'heavy' | 'launch' | 'finisher' | 'ko' | 'armor' | 'guardbreak';
export const HIT_INDEX: Record<HitKind, number> = { none: -1, chip: 0, light: 1, heavy: 2, launch: 3, finisher: 4, ko: 5, armor: 6, guardbreak: 7 };
// Light contact is crisp; heavies crunch and a launcher hangs so the follow-up jump reads.
export const HITSTOP: Record<HitKind, number> = { none: 0, chip: 4, light: 5, heavy: 10, launch: 11, finisher: 12, ko: 18, armor: 4, guardbreak: 10 };
export function classifyHit(result: HitResult, hp: number, hit: HitParams): HitKind {
  if (result === 'none') return 'none';
  if (result === 'counter' || result === 'blocked') return 'chip';
  if (result === 'armor') return 'armor';
  if (result === 'guardbreak') return 'guardbreak';
  if (hp <= 0) return 'ko';
  if (hit.finisher) return 'finisher';
  if ((hit.launchVy ?? 0) >= 9) return 'launch';
  if (result === 'fall' || result === 'dizzy' || hit.damage >= 15) return 'heavy';
  return 'light';
}
