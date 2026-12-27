// The moves of the storm bridge: the shrike, a drowned bird with feathers of iron, and the warden, who plants rods for the lightning.
// How they think, and what the lightning does, is in storm.ts.
import { run } from './drowned';
import type { Hit, Move } from './moves';

const CLAW: Hit = { dmg: 12, from: -16, to: 24, depth: 13, push: 3.2, stop: 5, shake: 3 };
export const shrike: Record<string, Move> = {
  /** Down out of the clouds. */
  rise: { loop: true, steps: run('ka', 0, 5, 5, { 0: { cue: ['kflap'], safe: true }, 1: { safe: true }, 2: { safe: true }, 3: { safe: true }, 4: { safe: true }, 5: { safe: true } }) },
  walk: { loop: true, steps: run('ka', 0, 5, 6, { 0: { cue: ['kflap'] } }) },
  /** It hangs still, its neck drawn back, and that is the warning. */
  hang: { steps: [{ pic: 'ka6', ticks: 30, cue: ['kshriek'] }] },
  swoop: { steps: [{ pic: 'ka7', ticks: 15, cue: ['kdive'] }, { pic: 'ka8', ticks: 14, cue: ['kclaw'], hit: CLAW }, { pic: 'ka9', ticks: 18, cue: ['kflap'] }] },
  /** On `kb6` three feathers leave its wings. */
  fling: { steps: [{ pic: 'kb5', ticks: 26, cue: ['kshriek'] }, { pic: 'kb6', ticks: 9, cue: ['kthrow'] }, { pic: 'kb7', ticks: 24, cue: ['kflap'] }] },
  /** In the tower (birds.ts): on its iron, wings folded; up from there; and on his chain. */
  perch: { loop: true, steps: [{ pic: 'kb3', ticks: 110, cue: ['kstand'] }, { pic: 'kb2', ticks: 9 }, { pic: 'kb3', ticks: 74 }] },
  starts: { steps: [{ pic: 'kb4', ticks: 12, cue: ['kshriek', 'kflap'] }, { pic: 'ka4', ticks: 6 }] },
  held: { loop: true, steps: run('ka', 0, 5, 3, { 0: { cue: ['kflap'] } }) },
  hurt: { steps: [{ pic: 'kb2', ticks: 12, cue: ['khurt'], move: -5 }, { pic: 'kb1', ticks: 12 }] },
  thrown: { loop: true, steps: [{ pic: 'ka10', ticks: 9, cue: ['khurt'] }, { pic: 'ka11', ticks: 99 }] },
  /** On the ground it is only a heavy bird: it needs a long moment to get up again. */
  floor: { steps: [{ pic: 'kb0', ticks: 9, cue: ['kfall'], shake: 2 }, { pic: 'kb1', ticks: 66 }, { pic: 'kb2', ticks: 16, cue: ['kstand'] }, { pic: 'kb3', ticks: 12 }, { pic: 'kb4', ticks: 10, cue: ['kflap'] }] },
  dying: { steps: [{ pic: 'kb8', ticks: 14, cue: ['kdie'], safe: true }, { pic: 'kb9', ticks: 18, safe: true }, { pic: 'kb10', ticks: 60, safe: true }] },
};

export const warden: Record<string, Move> = {
  rise: { steps: run('zb', 0, 2, 15, { 0: { cue: ['zrise'], safe: true }, 1: { safe: true } }) },
  walk: { loop: true, stride: 36, rest: [4, 10], steps: run('zw', 0, 11, 3, { 0: { cue: ['zstep'] }, 6: { cue: ['zstep'] } }) },
  stand: { loop: true, steps: run('zs', 0, 3, 16, { 0: { cue: ['zstep'] } }) },
  /** On `za7` the rod stands. From then on the sky knows where to strike. */
  plant: { steps: [{ pic: 'za6', ticks: 28, cue: ['zswing'] }, { pic: 'za7', ticks: 12, cue: ['zplant'], shake: 3 }, { pic: 'za8', ticks: 34, cue: ['ycall'] }] },
  stab: { steps: [{ pic: 'za9', ticks: 23, cue: ['zswing'], move: -4 }, { pic: 'za10', ticks: 7, move: 14, cue: ['zstab'], hit: { dmg: 13, from: 0, to: 58, depth: 11, push: 4, stop: 6, shake: 3 } }, { pic: 'za11', ticks: 22, cue: ['zstep'] }] },
  hurt: { steps: [{ pic: 'zb3', ticks: 10, cue: ['zhurt'], move: -6 }, { pic: 'zb4', ticks: 12, move: -3 }] },
  thrown: { loop: true, steps: [{ pic: 'zb5', ticks: 99, cue: ['zhurt'] }] },
  floor: { steps: [{ pic: 'zb6', ticks: 24, cue: ['body'], safe: true }, { pic: 'zb7', ticks: 18, cue: ['zstep'], safe: true }, { pic: 'zb2', ticks: 8 }] },
  dying: { steps: [{ pic: 'zb8', ticks: 16, cue: ['zdie'], safe: true }, { pic: 'zb9', ticks: 16, safe: true, cue: ['zrise'] }, { pic: 'zb10', ticks: 60, safe: true }] },
};
