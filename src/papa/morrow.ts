// The moves of Morrow, who kept him in the cell for three years. A cage grown around the head, a hook at the end of either arm.
// How he thinks, his hook on its chain and the hooks of the room are in gaoler.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const WHIP: Hit = { dmg: 13, from: -10, to: 98, depth: 24, up: 13, push: 5, lift: 2.6, stop: 7, shake: 5, breaks: true };
const SLAM: Hit = { dmg: 19, from: 0, to: 80, depth: 20, push: 5, lift: 3.5, stop: 10, shake: 9, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
/** Both hooks are in the stones, and it takes him a while to get them out. */
const stuck = (ticks: number): Step[] => [{ pic: 'ob8', ticks: 5, cue: ['gslam'], shake: 9, hit: SLAM }, { pic: 'ob9', ticks }, { pic: 'ob10', ticks: 13, cue: ['gchain'] }, { pic: 'ob11', ticks: 9 }];

export const morrow: Record<string, Move> = {
  idle: { loop: true, steps: run('oc', 0, 3, 15, { 0: { cue: ['gchain'] } }) },
  walk: { loop: true, stride: 77, rest: [3, 9], steps: run('ow', 0, 11, 6, { 0: { cue: ['gstep'], shake: 2 }, 6: { cue: ['gstep'], shake: 2 } }) },
  /** The hook goes around over his head, and on `oa8` it leaves his hand. */
  hook: { steps: [{ pic: 'oa6', ticks: 11, cue: ['gwhirl'] }, { pic: 'oa7', ticks: 9 }, { pic: 'oa6', ticks: 9 }, { pic: 'oa7', ticks: 9, move: 8 }, { pic: 'oa8', ticks: 6, move: 5, cue: ['gthrow'] }] },
  reach: { loop: true, steps: [{ pic: 'oa9', ticks: 90, cue: ['gchain'] }] },
  haul: { loop: true, steps: [{ pic: 'oa10', ticks: 11, cue: ['gpull'] }, { pic: 'oa11', ticks: 12 }] },
  /** What he does with whoever his hook brings in. */
  snap: { steps: [{ pic: 'ob6', ticks: 8, cue: ['glift'] }, { pic: 'ob7', ticks: 15 }, ...stuck(24)] },
  slam: { steps: [{ pic: 'ob6', ticks: 21, cue: ['glift'] }, { pic: 'ob7', ticks: 14, move: 14 }, ...stuck(48)] },
  /** Low over the stones, there and back again. */
  whip: {
    steps: [
      { pic: 'ob0', ticks: 17, cue: ['gcoil'] }, { pic: 'ob1', ticks: 13 }, { pic: 'ob2', ticks: 6, move: 10, cue: ['gwhip'], hit: WHIP }, { pic: 'ob2', ticks: 9 },
      { pic: 'ob3', ticks: 6, cue: ['gwhip'], hit: { ...WHIP, from: -98, to: 60 } }, { pic: 'ob4', ticks: 13, cue: ['gchain'] }, { pic: 'ob5', ticks: 15 },
    ],
  },
  /** He tears a ring out of the floor. On `oc6` the chains of the room begin to run. */
  heave: { steps: [{ pic: 'oc4', ticks: 21, cue: ['gring'] }, { pic: 'oc5', ticks: 15 }, { pic: 'oc6', ticks: 13, cue: ['gheave'], shake: 4 }, { pic: 'oc7', ticks: 34, cue: ['gwheel'] }] },
  /** What he does all day: he winds the chain of a gate up. Then he opens his hand. */
  winds: { loop: true, steps: [{ pic: 'oa10', ticks: 26, cue: ['gpull'] }, { pic: 'oa11', ticks: 40 }] },
  lets: { loop: true, steps: [{ pic: 'oa9', ticks: 90, cue: ['grattle'] }] },
  turns: { steps: [{ pic: 'oc10', ticks: 16, cue: ['gchain'] }, { pic: 'ob11', ticks: 14 }, { pic: 'oc0', ticks: 60 }] },
  /** Every chain of this hall ends in one ring, and he tears it out of the floor. */
  tears: { steps: safe([{ pic: 'oc4', ticks: 76, cue: ['gring'] }, { pic: 'oc5', ticks: 10, cue: ['gheave'], shake: 6 }, { pic: 'oc6', ticks: 24, shake: 9 }, { pic: 'oc7', ticks: 90, cue: ['gwheel'] }]) },
  hurt: { steps: [{ pic: 'oc8', ticks: 13, cue: ['ghurt'], move: -10 }, { pic: 'oc9', ticks: 46 }, { pic: 'oc10', ticks: 14, cue: ['gstep'] }] },
  roar: { steps: safe([{ pic: 'oc7', ticks: 12, cue: ['gchain'] }, { pic: 'oc11', ticks: 72, cue: ['groar'], shake: 8 }, { pic: 'oc7', ticks: 10 }]) },
  /* on his knees, and what comes of it */
  kneel: { steps: safe([{ pic: 'od0', ticks: 30, cue: ['ghurt'], move: -46 }, { pic: 'od1', ticks: 24, cue: ['gchain'], move: -14 }, { pic: 'od2', ticks: 46, cue: ['gknees'], shake: 8 }]) },
  /** He takes the key from his belt and holds it out, and asks for nothing. */
  give: { steps: safe([{ pic: 'od2', ticks: 34, cue: ['gchain'] }, { pic: 'od7', ticks: 30, cue: ['gkey'] }]) },
  holds: { loop: true, steps: [{ pic: 'od7', ticks: 170, cue: ['gchain'] }] },
  struck: { steps: [{ pic: 'od5', ticks: 13, cue: ['gstruck'] }, { pic: 'od6', ticks: 24 }] },
  /** His hand is empty. */
  sinks: { loop: true, steps: [{ pic: 'od2', ticks: 46, cue: ['gchain'] }, { pic: 'od8', ticks: 9000 }] },
  dying: { steps: safe([{ pic: 'od6', ticks: 34, cue: ['gstruck'], shake: 5 }, { pic: 'od8', ticks: 44, cue: ['ghurt'] }, { pic: 'od9', ticks: 52, cue: ['gfall'], shake: 8 }, { pic: 'od10', ticks: 90, cue: ['gchain'] }, { pic: 'od11', ticks: 240, cue: ['gdie'] }]) },
};
