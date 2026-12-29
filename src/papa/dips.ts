// What he does where the water goes over his head (swim.ts). Only drawings and how long each of them is to be seen.
import { beats, round } from './cels';
import type { Hit, Move } from './moves';

const REAPS: Hit = { dmg: 10, from: -8, to: 58, depth: 20, up: 62, push: 2.4, stop: 4, shake: 2 };
export const dips: Record<string, Move> = {
  /** One long stroke, and he glides on. */
  swims: { loop: true, steps: round('Ch84-95', 5, { 2: { cue: ['seastroke'] } }) },
  /** He stays where he is. */
  treads: { loop: true, steps: round('J32-42/2', 9, { 0: { cue: ['cloth'] } }) },
  /** One kick with everything he has. */
  kicks: { steps: beats([12, 'Ch84-89', { cue: ['seadart'] }], [8, 'Ch90-93', { free: true }]) },
  /** Down here a blow is slow, and it carries him forward. */
  scythe: { steps: beats([6, 'Xa1-2', { cue: ['effort'] }], [4, 'Xa3-5'], [6, 'Xa6-9', { cue: ['seacut'], hit: REAPS }], [6, 'Xa10-12'], [9, 'Xa13-17', { free: true }]) },
  /** Nothing is left in him. */
  sinks: { loop: true, steps: round('T16-25/3', 12, { 0: { cue: ['gurgle'] } }) },
};
