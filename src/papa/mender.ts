// The moves of the net-mender in the belly of the ship. She drowned with her nets, and she has learned one voice that is not hers.
// How she thinks, and the nets she throws, are in snare.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const THRUST: Hit = { dmg: 12, from: 0, to: 76, depth: 10, push: 4.5, stop: 7, shake: 5 };
const SWEEP: Hit = { dmg: 16, from: -14, to: 64, depth: 24, push: 4.5, lift: 2.8, stop: 8, shake: 7, breaks: true };
const DROP: Hit = { dmg: 17, from: -24, to: 24, depth: 15, push: 5, lift: 3.4, stop: 9, shake: 9, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));

export const mender: Record<string, Move> = {
  idle: { loop: true, steps: run('nc', 0, 3, 13, { 0: { cue: ['msway'] } }) },
  walk: { loop: true, stride: 82, rest: [2, 5], steps: run('na', 0, 5, 8, { 0: { cue: ['mdrift'] }, 3: { cue: ['mdrift'] } }) },
  /** The needle goes back over her shoulder, and stays there long enough to be seen. */
  thrust: { steps: [{ pic: 'na6', ticks: 25, cue: ['mcoil'], move: -6 }, { pic: 'na7', ticks: 5, move: 22, cue: ['mthrust'], hit: THRUST }, { pic: 'na8', ticks: 13, move: 4 }, { pic: 'na9', ticks: 14, cue: ['mdrift'] }] },
  sweep: { steps: [{ pic: 'na10', ticks: 27, cue: ['mcoil'] }, { pic: 'na11', ticks: 5, move: 8, cue: ['msweep'], hit: SWEEP, shake: 5 }, { pic: 'na11', ticks: 25 }, { pic: 'na9', ticks: 12, cue: ['mdrift'] }] },
  /** She glides away from him while she gathers it, and on `nb1` the net leaves her hand. */
  cast: { steps: [{ pic: 'nb0', ticks: 32, cue: ['mdrift'], move: -58 }, { pic: 'nb1', ticks: 15, cue: ['mnet'] }, { pic: 'nb2', ticks: 18 }] },
  /* up into the ropes, over his head, and down with the needle first */
  climb: { steps: [{ pic: 'nb3', ticks: 15, cue: ['mdrift'] }, { pic: 'nb4', ticks: 32, cue: ['mclimb'], safe: true }] },
  hang: { loop: true, steps: [{ pic: 'nb5', ticks: 74, cue: ['mclimb'], safe: true }] },
  aim: { steps: [{ pic: 'nb5', ticks: 19, cue: ['mcoil'], safe: true }] },
  fall: { loop: true, steps: [{ pic: 'nb6', ticks: 99, cue: ['mthrust'], safe: true }] },
  /** The needle is in the planks, and she needs it back. */
  stuck: { steps: [{ pic: 'nb7', ticks: 5, cue: ['mfall'], hit: DROP, shake: 9 }, { pic: 'nb7', ticks: 46 }, { pic: 'nb8', ticks: 15, cue: ['mpull'] }, { pic: 'nb7', ticks: 9 }, { pic: 'nb8', ticks: 15, cue: ['mpull'] }] },
  pluck: { steps: [{ pic: 'nb7', ticks: 5, cue: ['mfall'], hit: DROP, shake: 9 }, { pic: 'nb7', ticks: 13 }, { pic: 'nb8', ticks: 9, cue: ['mpull'] }] },
  hurt: { steps: [{ pic: 'nb9', ticks: 11, cue: ['mhurt'], move: -12 }, { pic: 'nb10', ticks: 62, cue: ['mstick'] }, { pic: 'nc3', ticks: 9, cue: ['mdrift'] }] },
  wail: { steps: safe([{ pic: 'nc0', ticks: 10, cue: ['msway'] }, { pic: 'nc6', ticks: 76, cue: ['mwail'], shake: 7 }, { pic: 'nc0', ticks: 10 }]) },
  /** She sits over her net with her back to whoever comes. The needle goes in, and she draws it out again. */
  sews: { loop: true, steps: safe([{ pic: 'nb7', ticks: 46, cue: ['mstick'] }, { pic: 'nb8', ticks: 34, cue: ['mpull'] }]) },
  /** Somebody stands behind her. The needle stops where it is. */
  halts: { loop: true, steps: safe([{ pic: 'nb8', ticks: 240, cue: ['mdrip'] }]) },
  /** A child with a lantern, for whoever wants to see one. Only she goes on with her needle, the empty shawls just drip. */
  huddle: { loop: true, steps: [{ pic: 'nb11', ticks: 60, cue: ['mstick'] }, { pic: 'nb11', ticks: 74, cue: ['mpull'] }] },
  doll: { loop: true, steps: [{ pic: 'nb11', ticks: 131, cue: ['mdrip'] }] },
  /** She gets up, and up, and up. */
  rise: { steps: safe([{ pic: 'nb8', ticks: 14, cue: ['mpull'] }, { pic: 'nc3', ticks: 24, cue: ['mdrift'] }, { pic: 'nc0', ticks: 44, cue: ['msway'] }, { pic: 'nc6', ticks: 78, cue: ['mwail'], shake: 8 }, { pic: 'nc0', ticks: 14, cue: ['msway'] }]) },
  dying: { steps: safe([{ pic: 'nc7', ticks: 36, cue: ['snap', 'mhurt'], shake: 6 }, { pic: 'nc8', ticks: 44, cue: ['mdie'] }, { pic: 'nc9', ticks: 52 }, { pic: 'nc10', ticks: 80, cue: ['mdrift'] }, { pic: 'nc11', ticks: 200, cue: ['mdrip'] }]) },
};
