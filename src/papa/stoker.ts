// The moves of the freezing stoker: a stove where his belly was, a shovel, and it is never warm enough.
// How he thinks, his coal and his fire are in furnace.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const SWEEP: Hit = { dmg: 13, from: -8, to: 80, depth: 19, up: 14, push: 5, lift: 2.6, stop: 7, shake: 6, breaks: true };
/** Straight out of the open door. */
const BLAST: Hit = { dmg: 22, from: 10, to: 196, depth: 17, push: 6, lift: 3, stop: 8, shake: 8, breaks: true };
const FLOP: Hit = { dmg: 17, from: -50, to: 54, depth: 20, push: 5, lift: 3.4, stop: 10, shake: 10, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));

export const stoker: Record<string, Move> = {
  /** He holds himself, and it doesn't help. */
  idle: { loop: true, steps: run('fb', 0, 3, 13, { 0: { cue: ['tshiver'] } }) },
  /** The fire is down to embers. Now he can do nothing but shake. */
  shiver: { loop: true, steps: run('fb', 0, 3, 5, { 0: { cue: ['tshiver'] } }) },
  walk: { loop: true, stride: 46, rest: [3, 9], steps: run('tw', 0, 11, 4, { 0: { cue: ['tstep'], shake: 2 }, 6: { cue: ['tstep'], shake: 2 } }) },
  feed: { steps: [{ pic: 'fb4', ticks: 25, cue: ['tscoop'] }, { pic: 'fb5', ticks: 25, cue: ['tfeed'] }] },
  close: { steps: [{ pic: 'fb9', ticks: 13, cue: ['tdoor'] }] },
  /** Somebody struck him while he had his hands full. */
  spilt: { steps: [{ pic: 'fb10', ticks: 13, cue: ['tgrunt'], move: -8 }, { pic: 'fb9', ticks: 26, cue: ['tcoal'] }] },
  /** Low over the plates. */
  sweep: { steps: [{ pic: 'fa6', ticks: 27, cue: ['tscoop'] }, { pic: 'fa7', ticks: 5, cue: ['tswing'], move: 14, hit: SWEEP }, { pic: 'fa7', ticks: 9 }, { pic: 'fa8', ticks: 14 }, { pic: 'fa11', ticks: 13, cue: ['tstep'] }] },
  /** On `fa10` the coals leave the shovel. */
  fling: { steps: [{ pic: 'fa9', ticks: 31, cue: ['tscoop'] }, { pic: 'fa10', ticks: 16, cue: ['tfling'] }, { pic: 'fa11', ticks: 17 }] },
  /** The door opens, and the fire breathes in. Whoever stands in front of it goes along. */
  suck: { steps: [{ pic: 'fb6', ticks: 20, cue: ['tdoor'] }, { pic: 'fb7', ticks: 68, cue: ['tsuck'] }] },
  blast: { steps: [{ pic: 'fb8', ticks: 7, cue: ['tdoor'] }, { pic: 'fb8', ticks: 11, cue: ['tblast'], shake: 7, hit: BLAST }, { pic: 'fb8', ticks: 11, shake: 4, hit: BLAST }, { pic: 'fb8', ticks: 9, hit: BLAST }, { pic: 'fb9', ticks: 34, cue: ['tdoor'] }] },
  /** All of him, on all of the floor. */
  coil: { steps: [{ pic: 'fc0', ticks: 23, cue: ['tstep'] }] },
  bound: { loop: true, steps: [{ pic: 'fc1', ticks: 99, cue: ['tswing'] }] },
  crash: { steps: [{ pic: 'fc2', ticks: 5, cue: ['tflop'], shake: 11, hit: FLOP }, { pic: 'fc2', ticks: 40 }, { pic: 'fc3', ticks: 24, cue: ['tstep'] }] },
  hurt: { steps: [{ pic: 'fb10', ticks: 14, cue: ['tgrunt'], move: -12 }, { pic: 'fb11', ticks: 62, cue: ['tshiver'] }, { pic: 'fc3', ticks: 9 }] },
  /* before the fight, and in the middle of it */
  sit: { loop: true, steps: [{ pic: 'fc8', ticks: 150, cue: ['tshiver'] }] },
  getup: { steps: safe([{ pic: 'fc8', ticks: 18, cue: ['tshiver'] }, { pic: 'fc7', ticks: 26, cue: ['tstep'] }, { pic: 'fc6', ticks: 24, cue: ['tscoop'] }]) },
  roar: { steps: safe([{ pic: 'fc5', ticks: 66, cue: ['troar'], shake: 8 }, { pic: 'fa5', ticks: 8, cue: ['tstep'] }]) },
  /** It falls out of him, and he puts it back with his hands. */
  stuff: { steps: safe([{ pic: 'fb10', ticks: 16, cue: ['tgrunt'] }, { pic: 'fc4', ticks: 52, cue: ['tcoal'] }, { pic: 'fc4', ticks: 52, cue: ['tfeed'] }, { pic: 'fc5', ticks: 72, cue: ['troar'], shake: 10 }, { pic: 'fa5', ticks: 8 }]) },
  dying: { steps: safe([{ pic: 'fb10', ticks: 20, cue: ['tgrunt'] }, { pic: 'fc6', ticks: 56, cue: ['tcold'] }, { pic: 'fc7', ticks: 50, cue: ['tstep'] }, { pic: 'fc8', ticks: 120, cue: ['tshiver'] }, { pic: 'fc9', ticks: 80, cue: ['tcoal'] }, { pic: 'fc10', ticks: 90 }, { pic: 'fc11', ticks: 200 }]) },
};
