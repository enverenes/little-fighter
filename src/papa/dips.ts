// What he does where the water goes over his head (swim.ts). Only drawings and how long each of them is to be seen.
import { beats, round } from './cels';
import type { Hit, Move } from './moves';

const REAPS: Hit = { dmg: 10, from: -8, to: 58, depth: 20, up: 62, push: 2.4, stop: 4, shake: 2 };
export const dips: Record<string, Move> = {
  /** One long stroke, and he glides on. */
  swims: { loop: true, steps: round('Xy1-16', 4, { 10: { cue: ['seastroke'] } }) },
  /** He stays where he is. */
  treads: { loop: true, steps: round('Xz1-16', 5, { 0: { cue: ['cloth'] } }) },
  /** One kick with everything he has. */
  kicks: { steps: beats([14, 'Xy10-16', { cue: ['seadart'] }], [6, 'Xy1-2', { free: true }]) },
  /** Down here a blow is slow, and it carries him forward. */
  scythe: { steps: beats([9, 'Ya2 Ya4-11', { cue: ['effort'] }], [6, 'Ya12 Xa7-9', { cue: ['seacut'], hit: REAPS }], [6, 'Xa10 Ya13-15'], [10, 'Ya16-22', { free: true }]) },
  /** Nothing is left in him. */
  sinks: { loop: true, steps: round('T16-25/3', 12, { 0: { cue: ['gurgle'] } }) },
};
