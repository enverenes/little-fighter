// What he does where the water goes over his head (swim.ts). Only drawings and how long each of them is to be seen.
import { beats, round } from './cels';
import type { Hit, Move } from './moves';

const REAPS: Hit = { dmg: 10, from: 6, to: 80, depth: 20, up: 62, push: 2.4, stop: 4, shake: 2 };
export const dips: Record<string, Move> = {
  /** One long stroke, and he glides on. */
  swims: { loop: true, steps: round('Xy1-16', 4, { 10: { cue: ['seastroke'] } }) },
  /** He stays where he is. */
  treads: { loop: true, steps: round('Xz1-16', 5, { 0: { cue: ['cloth'] } }) },
  /** One kick with everything he has. */
  kicks: { steps: beats([14, 'Xy10-16', { cue: ['seadart'] }], [6, 'Xy1-2', { free: true }]) },
  /** He stays stretched out: one hand pulls him on, the sword comes over his shoulder, and all of him goes behind the point. */
  scythe: { steps: beats([9, 'Zp1-8', { cue: ['effort'] }], [2, 'Zp9-10', { cue: ['seacut'] }], [6, 'Zp11-13', { move: 1.4, hit: REAPS }], [6, 'Zp14'], [12, 'Zp15 Zp10 Zp8-2', { free: true }]) },
  /** Nothing is left in him. */
  sinks: { loop: true, steps: round('T16-25/3', 12, { 0: { cue: ['gurgle'] } }) },
};
