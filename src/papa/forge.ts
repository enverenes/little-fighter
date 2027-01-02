// The moves of the foundry: the ladler with his spoon full of molten iron, and the husk, one of the drowned cast in it.
// How they think is in foundry.ts, how a move is described in moves.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

/** Out of the rags or out of the mould: nobody can touch it before it stands. */
const wake = (sheet: string, ticks: number, cue: string): Step[] => run(sheet, 0, 2, ticks, { 0: { cue: [cue], safe: true }, 1: { safe: true } });

export const ladler: Record<string, Move> = {
  rise: { steps: wake('lb', 14, 'lrise') },
  walk: { loop: true, stride: 42, rest: [4, 10], steps: run('lw', 0, 11, 4, { 0: { cue: ['lstep'] }, 6: { cue: ['lstep'] } }) },
  stand: { loop: true, steps: run('ls', 0, 3, 16, { 0: { cue: ['lstep'] } }) },
  /** On `la8` what is in the spoon leaves it (foundry.ts takes it from there). */
  scoop: { steps: [{ pic: 'la6', ticks: 26, cue: ['lscoop'] }, { pic: 'la7', ticks: 13 }, { pic: 'la8', ticks: 8, move: 4, cue: ['lthrow'] }, { pic: 'la9', ticks: 26 }] },
  jab: { steps: [{ pic: 'la11', ticks: 20, cue: ['lscoop'], move: -4 }, { pic: 'la10', ticks: 7, move: 12, cue: ['lstab'], hit: { dmg: 10, from: 0, to: 48, depth: 11, push: 3.6, stop: 6, shake: 3 } }, { pic: 'la11', ticks: 20, cue: ['lstep'] }] },
  hurt: { steps: [{ pic: 'lb3', ticks: 9, cue: ['lhurt'], move: -6 }, { pic: 'lb4', ticks: 11, move: -3 }] },
  thrown: { loop: true, steps: [{ pic: 'lb5', ticks: 99, cue: ['lhurt'] }] },
  floor: { steps: [{ pic: 'lb6', ticks: 24, cue: ['body'], safe: true }, { pic: 'lb7', ticks: 14, cue: ['lstep'], safe: true }, { pic: 'lb2', ticks: 8 }] },
  dying: { steps: [{ pic: 'lb8', ticks: 13, cue: ['ldie'], safe: true }, { pic: 'lb9', ticks: 15, safe: true }, { pic: 'lb10', ticks: 14, safe: true, cue: ['lsplash'] }, { pic: 'lb11', ticks: 60, safe: true }] },
};

const FIST: Hit = { dmg: 10, from: 0, to: 52, depth: 13, push: 6, lift: 2.4, stop: 9, shake: 6 };
export const husk: Record<string, Move> = {
  rise: { steps: wake('ub', 19, 'umould') },
  walk: { loop: true, stride: 46, rest: [6, 14], steps: run('uw', 0, 15, 5, { 0: { cue: ['ustep'], shake: 1 }, 8: { cue: ['ustep'], shake: 1 } }) },
  stand: { loop: true, steps: run('us', 0, 3, 20, { 0: { cue: ['ustep'] } }) },
  swing: { steps: [{ pic: 'ua6', ticks: 34, cue: ['uswing'] }, { pic: 'ua7', ticks: 7, move: 14, hit: FIST }, { pic: 'ua7', ticks: 20 }, { pic: 'ua11', ticks: 14, cue: ['ustep'] }] },
  /** Both fists. What runs out of the cracks stays on the ground and burns. */
  smash: { steps: [{ pic: 'ua8', ticks: 38, cue: ['uswing'] }, { pic: 'ua9', ticks: 7, move: 8, cue: ['uslam'], shake: 6, hit: { ...FIST, dmg: 13, to: 44, breaks: true, lift: 3.4 } }, { pic: 'ua10', ticks: 30 }, { pic: 'ua11', ticks: 14, cue: ['ustep'] }] },
  /** Thrown off his feet by his own fist: for a moment the iron rings and he can't lift a hand. */
  open: { steps: [{ pic: 'ua11', ticks: 14, cue: ['uclank'], move: -10 }, { pic: 'ua10', ticks: 62 }, { pic: 'ua11', ticks: 12, cue: ['ustep'] }] },
  /** The iron flies off. What was inside is thin and no longer knows how to fight. */
  burst: { steps: [{ pic: 'ub3', ticks: 12, cue: ['uclank'], safe: true }, { pic: 'ub4', ticks: 22, cue: ['ucrack'], safe: true, shake: 5 }] },
  bare: { loop: true, steps: [{ pic: 'ub5', ticks: 70, cue: ['ugroan'] }, { pic: 'ub9', ticks: 90, cue: ['ustep'] }, { pic: 'ub5', ticks: 60 }] },
  hurt: { steps: [{ pic: 'ub6', ticks: 15, cue: ['uhurt'], move: -7 }, { pic: 'ub5', ticks: 9 }] },
  thrown: { loop: true, steps: [{ pic: 'ub7', ticks: 99, cue: ['uhurt'] }] },
  floor: { steps: [{ pic: 'ub8', ticks: 26, cue: ['body'], safe: true }, { pic: 'ub9', ticks: 20, cue: ['ugroan'], safe: true }] },
  dying: { steps: [{ pic: 'ub9', ticks: 26, cue: ['udie'], safe: true }, { pic: 'ub10', ticks: 16, safe: true }, { pic: 'ub11', ticks: 60, safe: true }] },
};
