// The moves of those who live in the reeds: the mower, a heap of straw until somebody comes near, and the one who goes through them with a lantern every night and does nobody any harm.
// How a mower thinks is in reaper.ts, what the other one looks for in seeker.ts, how a move is described in moves.ts.
import { run } from './drowned';
import type { Hit, Move } from './moves';

/** Both sickles at once, from above. And low over the ground while it runs: whoever jumps lets it pass under him. */
const MOW: Hit = { dmg: 11, from: -6, to: 54, depth: 14, push: 4.4, stop: 7, shake: 5 };
const SHEAR: Hit = { dmg: 8, from: -10, to: 36, depth: 11, up: 14, push: 2.4, lift: 2.4, stop: 5, shake: 3 };
export const mower: Record<string, Move> = {
  rise: { steps: [{ pic: 'xb4', ticks: 24, safe: true, cue: ['reedrush'] }, { pic: 'xb7', ticks: 9, cue: ['mowhiss'] }] },
  walk: { loop: true, stride: 90, rest: [3, 9], steps: run('xw', 0, 11, 4, { 0: { cue: ['mowstep'] }, 6: { cue: ['mowstep'] } }) },
  /** A heap of straw. It has always lain here. */
  stand: { loop: true, steps: [{ pic: 'xb4', ticks: 200, cue: ['mowstep'] }] },
  /** Up on its hind legs, and that is the only warning. Then it jumps, and both of them come down. */
  mow: { steps: [{ pic: 'xb5', ticks: 25, cue: ['mowhiss'], move: -4 }] },
  leap: { loop: true, steps: [{ pic: 'xb6', ticks: 99, cue: ['mowcut'], hit: MOW }] },
  skid: { steps: [{ pic: 'xb7', ticks: 7, move: 5, cue: ['mowcut'], hit: MOW }] },
  /** They are stuck in the planks. */
  open: { steps: [{ pic: 'xb8', ticks: 54, cue: ['mowstuck'] }, { pic: 'xb7', ticks: 10, cue: ['mowstep'] }] },
  shear: { steps: [{ pic: 'xb4', ticks: 21, cue: ['mowhiss'] }, ...Array.from({ length: 16 }, (_, i) => ({ pic: 'xw' + i % 12, ticks: 2, move: 7.5, hit: SHEAR, ...(i % 6 ? {} : { cue: [i ? 'mowstep' : 'mowcut'] }) })), { pic: 'xb7', ticks: 12, move: 8, cue: ['mowstep'] }] },
  hurt: { steps: [{ pic: 'xb9', ticks: 14, cue: ['mowhurt'], move: -8 }, { pic: 'xb7', ticks: 7, cue: ['mowstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'xb10', ticks: 99, cue: ['mowhurt'] }] },
  floor: { steps: [{ pic: 'xb11', ticks: 26, cue: ['body'], safe: true }, { pic: 'xb4', ticks: 14, cue: ['reedrush'], safe: true }] },
  dying: { steps: [{ pic: 'xb9', ticks: 8, cue: ['mowdie'], safe: true }, { pic: 'xb10', ticks: 8, safe: true }, { pic: 'xb11', ticks: 46, safe: true, cue: ['body'] }, { pic: 'xb11', ticks: 40, safe: true }] },
};
/** In the reeds. Only their tips know it. For everybody who can hide in there. */
export const lurk = (pic: string): Move => ({ loop: true, steps: [{ pic, ticks: 600, safe: true, gone: true, cue: ['reedrush'] }] });

export const searcher: Record<string, Move> = {
  idle: { loop: true, steps: [...run('xs', 0, 3, 25, { 0: { cue: ['creak'] } }), ...run('xs', 0, 3, 25)] },
  walk: { loop: true, stride: 44, rest: [3, 9], steps: run('xw', 0, 11, 4, { 0: { cue: ['fstep'] }, 6: { cue: ['fstep'] } }) },
  hurry: { loop: true, stride: 44, rest: [3, 9], steps: run('xw', 0, 11, 3, { 0: { cue: ['fstep'] }, 6: { cue: ['fstep'] } }) },
  /** The lantern up to somebody's face. */
  look: { loop: true, steps: [{ pic: 'xa4', ticks: 200, cue: ['creak'] }] },
  /** It is so small that it nearly disappears in that hand. */
  show: { loop: true, steps: [{ pic: 'xa5', ticks: 200, cue: ['cloth'] }] },
  /** The same without it: it hangs on the post now, where somebody may find it. */
  light: { loop: true, steps: [{ pic: 'xa16', ticks: 200, cue: ['creak'] }] },
  leave: { loop: true, stride: 44, steps: run('xv', 0, 11, 4, { 0: { cue: ['fstep'] }, 6: { cue: ['fstep'] } }) },
  /** Not in the face. */
  cower: { loop: true, steps: [{ pic: 'xa6', ticks: 200, cue: ['seekfear'] }] },
  /** To the others. */
  hang: { steps: [{ pic: 'xa8', ticks: 74, cue: ['cloth'] }] },
};
