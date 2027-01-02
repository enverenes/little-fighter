// The moves of Sevrin, the smith of the foundry. He counts what is done to him, on his fingers and aloud.
// How he thinks, what he does at three and what happens when he is losing are in smith.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const SLAM: Hit = { dmg: 18, from: 4, to: 82, depth: 21, push: 5, lift: 3.5, stop: 10, shake: 9, breaks: true };
const SWEEP: Hit = { dmg: 15, from: -16, to: 78, depth: 27, up: 26, push: 6, lift: 2.4, stop: 7, shake: 5, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));

export const sevrin: Record<string, Move> = {
  idle: { loop: true, steps: run('sc', 0, 3, 15, { 0: { cue: ['cloth'] } }) },
  walk: { loop: true, stride: 48, rest: [3, 9], steps: run('vw', 0, 11, 4, { 0: { cue: ['vstep'], shake: 2 }, 6: { cue: ['vstep'], shake: 2 } }) },
  /** Where the hammer comes down, on `sa9`, a ring of sparks runs out over the ground. */
  slam: {
    steps: [
      { pic: 'sa6', ticks: 19, cue: ['vlift'] }, { pic: 'sa7', ticks: 16, move: 14 }, { pic: 'sa8', ticks: 4, move: 8 }, { pic: 'sa9', ticks: 6, cue: ['vslam'], shake: 9, hit: SLAM },
      { pic: 'sa10', ticks: 46 }, { pic: 'sa11', ticks: 15, cue: ['vstep'] },
    ],
  },
  /** At the height of the belt: under it only a roll, over it only a good jump. */
  sweep: { steps: [{ pic: 'sb0', ticks: 23, cue: ['vlift'] }, { pic: 'sb1', ticks: 5, move: 6, cue: ['vsweep'], hit: { ...SWEEP, to: 52 } }, { pic: 'sb2', ticks: 6, move: 8, hit: SWEEP }, { pic: 'sb2', ticks: 11 }, { pic: 'sb3', ticks: 24, cue: ['vstep'] }] },
  /** What is in his tongs, thrown along the ground: on `sb6` a line of fire runs away from him. */
  pour: { steps: [{ pic: 'sb4', ticks: 30, cue: ['vdip'] }, { pic: 'sb5', ticks: 7, move: 8 }, { pic: 'sb6', ticks: 20, cue: ['vpour'], shake: 3 }, { pic: 'sb7', ticks: 26, cue: ['vstep'] }] },
  /** His work. On `sa9` the hammer comes down. */
  forges: { steps: safe([{ pic: 'sa7', ticks: 20, cue: ['vlift'] }, { pic: 'sa8', ticks: 3 }, { pic: 'sa9', ticks: 7, cue: ['vslam'], shake: 4 }, { pic: 'sa10', ticks: 60 }]) },
  /** He has heard something that he once made himself. He holds out his hand for it. */
  knows: { steps: safe([{ pic: 'sa10', ticks: 30, cue: ['cloth'] }, { pic: 'sa11', ticks: 26, cue: ['vstep'] }, { pic: 'sc4', ticks: 400, cue: ['vstep'] }]) },
  closes: { steps: safe([{ pic: 'sc5', ticks: 26, cue: ['cloth'] }]) },
  /* his fingers: so many times has it been the same blow */
  one: { steps: [{ pic: 'sb8', ticks: 30, cue: ['cloth'] }] },
  two: { steps: [{ pic: 'sb9', ticks: 34, cue: ['cloth'] }] },
  three: { steps: [{ pic: 'sb10', ticks: 22, cue: ['cloth'] }, { pic: 'sb11', ticks: 16, cue: ['vstep'] }] },
  /** Three. He takes the blow out of the air, and on `sc6` throws whoever brought it over his shoulder. */
  catch: { steps: [{ pic: 'sc4', ticks: 5, cue: ['vcatch'], safe: true }, { pic: 'sc5', ticks: 34, safe: true }, { pic: 'sc6', ticks: 9, cue: ['vthrow'], safe: true, shake: 5 }, { pic: 'sc7', ticks: 28 }] },
  hurt: { steps: [{ pic: 'sc8', ticks: 12, cue: ['vhurt'], move: -9 }, { pic: 'sc9', ticks: 14 }, { pic: 'sc10', ticks: 48, cue: ['vkneel'], shake: 4 }, { pic: 'sc11', ticks: 14, cue: ['vstep'] }] },
  /** The iron over the hearth shakes loose. */
  shout: { steps: [{ pic: 'sc11', ticks: 14, cue: ['vlift'] }, { pic: 'sd5', ticks: 60, cue: ['vshout'], shake: 8 }, { pic: 'sc1', ticks: 12 }] },
  /* he has lost, and then the floor opens under the other one */
  bow: { loop: true, steps: safe([{ pic: 'sc8', ticks: 14, cue: ['vhurt'] }, { pic: 'sc9', ticks: 18 }, { pic: 'sc10', ticks: 900, cue: ['vkneel'], shake: 6 }]) },
  watch: { loop: true, steps: safe([{ pic: 'sc11', ticks: 26, cue: ['vstep'] }, { pic: 'sd0', ticks: 900, cue: ['cloth'] }]) },
  away: { loop: true, steps: safe([{ pic: 'sd1', ticks: 26, cue: ['vturn'] }, { pic: 'sd2', ticks: 900, cue: ['vstep'] }]) },
  startle: { steps: safe([{ pic: 'sd3', ticks: 34, cue: ['cloth'] }, { pic: 'sd4', ticks: 24, cue: ['vturn', 'vsweep'] }]) },
  dying: {
    steps: safe([{ pic: 'sd6', ticks: 46, cue: ['vcrack', 'vhurt'], shake: 9 }, { pic: 'sd7', ticks: 54, cue: ['vkneel'], shake: 9 }, { pic: 'sd8', ticks: 90, cue: ['cloth'] }, { pic: 'sd9', ticks: 400, cue: ['cloth'] }]),
  },
  /** What is left of him turns to iron and falls apart into his own plates. */
  crumble: { loop: true, steps: safe([{ pic: 'sd9', ticks: 60, cue: ['cloth'] }, { pic: 'sd10', ticks: 90, cue: ['vcrack'] }, { pic: 'sd11', ticks: 9999, cue: ['vfall', 'vdie'], shake: 10 }]) },
};
