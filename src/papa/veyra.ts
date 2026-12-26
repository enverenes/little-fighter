// The moves of Veyra, the mother who keeps the storm bridge. She doesn't want to fight, and she can't let him pass.
// How she thinks, how she flies and what the dark does is in nest.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const WING: Hit = { dmg: 14, from: -6, to: 62, depth: 20, push: 3, stop: 7, shake: 4 };
const OVERHEAD: Hit = { dmg: 18, from: -8, to: 62, depth: 22, push: 5, lift: 3.2, stop: 8, shake: 6, breaks: true };
const PASS: Hit = { dmg: 18, from: -12, to: 58, depth: 18, push: 6, lift: 2.8, stop: 7, shake: 5 };
const LAND: Hit = { dmg: 24, from: -46, to: 58, depth: 20, push: 6, lift: 3.6, stop: 9, shake: 9, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));

export const veyra: Record<string, Move> = {
  idle: { loop: true, steps: run('yc', 0, 3, 15, { 0: { cue: ['cloth'] } }) },
  walk: { loop: true, stride: 66, rest: [2, 5], steps: run('ya', 0, 5, 9, { 0: { cue: ['ystep'] }, 3: { cue: ['ystep'] } }) },
  /** Her hand held out to him: turn back. */
  plead: { steps: [{ pic: 'yc4', ticks: 54, cue: ['cloth'] }, { pic: 'yc5', ticks: 60 }, { pic: 'yc4', ticks: 16 }] },
  /** One beat of both wings. On `ya7` it pushes him back over the wet stones, and never leaves a wound. */
  gust: { steps: [{ pic: 'ya6', ticks: 27, cue: ['ydraw'] }, { pic: 'ya7', ticks: 12, cue: ['ywing'], shake: 4 }, { pic: 'ya8', ticks: 24, cue: ['ystep'] }] },
  /** On `ya10` the sky answers her hand. */
  call: { steps: [{ pic: 'ya9', ticks: 34, cue: ['ycall'] }, { pic: 'ya10', ticks: 14, cue: ['cloth'], shake: 2 }, { pic: 'ya11', ticks: 24, cue: ['ystep'] }] },
  /** The near wing forward, then up over her head. */
  cut: {
    steps: [
      { pic: 'yb6', ticks: 23, cue: ['ydraw'] }, { pic: 'yb7', ticks: 5, move: 12, cue: ['ycut'], hit: WING }, { pic: 'yb7', ticks: 12 },
      { pic: 'yb8', ticks: 6, move: 9, cue: ['ycut'], hit: OVERHEAD }, { pic: 'yb8', ticks: 10 }, { pic: 'yb9', ticks: 26, cue: ['ystep'] },
    ],
  },
  /** Low over the ground, past him, one wing out. */
  glide: { steps: [{ pic: 'yb0', ticks: 22, cue: ['ydraw'] }, { pic: 'yb10', ticks: 17, move: 116, cue: ['yglide'] }, { pic: 'yb11', ticks: 7, move: 34, cue: ['ycut'], hit: PASS }, { pic: 'yb11', ticks: 9, move: 10 }, { pic: 'yb5', ticks: 24, cue: ['ystep'] }] },
  /* up into the storm, over him, and down again */
  mount: { steps: [{ pic: 'yb0', ticks: 18, cue: ['ydraw'] }, { pic: 'yb1', ticks: 20, cue: ['yleap'] }] },
  soar: { loop: true, steps: [{ pic: 'yb2', ticks: 15, cue: ['ydraw'] }, { pic: 'yb1', ticks: 9 }] },
  stoop: { loop: true, steps: [{ pic: 'yb3', ticks: 99, cue: ['ydive'] }] },
  strike: { steps: [{ pic: 'yb4', ticks: 7, cue: ['yland'], shake: 9, hit: LAND }, { pic: 'yb4', ticks: 32 }, { pic: 'yb5', ticks: 20, cue: ['ystep'] }] },
  /** The first times he strikes her she only takes it. */
  flinch: { steps: [{ pic: 'yc6', ticks: 12, cue: ['yhurt'], move: -8 }, { pic: 'yc7', ticks: 30, cue: ['ystep'] }] },
  hurt: { steps: [{ pic: 'yc6', ticks: 12, cue: ['yhurt'], move: -9 }, { pic: 'yc7', ticks: 14 }, { pic: 'yc8', ticks: 48, cue: ['ykneel'], shake: 3 }, { pic: 'yc9', ticks: 15, cue: ['ystep'] }] },
  cry: { steps: [{ pic: 'yc7', ticks: 16, cue: ['cloth'] }, { pic: 'yc11', ticks: 66, cue: ['ycry'], shake: 8 }, { pic: 'yc1', ticks: 14 }] },
  /* what happens between the two of them */
  /** Alone, shut into her own wings. They open, and in her arms is a cloth. */
  shut: { loop: true, steps: safe([{ pic: 'yd1', ticks: 900, cue: ['cloth'] }]) },
  opens: { loop: true, steps: safe([{ pic: 'yd0', ticks: 40, cue: ['yfold'] }, { pic: 'yd2', ticks: 52, cue: ['cloth'] }, { pic: 'yd3', ticks: 900 }]) },
  /** She lets go of one end of it, and nothing falls out. */
  empty: { loop: true, steps: safe([{ pic: 'yd4', ticks: 900, cue: ['cloth'] }]) },
  /** She has landed. She looks at what she carries. */
  look: { loop: true, steps: safe([{ pic: 'yc8', ticks: 70, cue: ['ykneel'], shake: 4 }, { pic: 'yc9', ticks: 26, cue: ['ystep'] }, { pic: 'yd4', ticks: 900, cue: ['cloth'] }]) },
  /** Wings wide across the whole way. */
  bar: { loop: true, steps: safe([{ pic: 'yc10', ticks: 90, cue: ['ydraw'] }]) },
  beg: { loop: true, steps: safe([{ pic: 'yc4', ticks: 50, cue: ['cloth'] }, { pic: 'yc5', ticks: 50 }]) },
  /** She closes her wings around the two of them, and the light goes with them. */
  fold: { loop: true, steps: safe([{ pic: 'yd0', ticks: 30, cue: ['yfold'] }, { pic: 'yd1', ticks: 900 }]) },
  dying: { steps: safe([{ pic: 'yc6', ticks: 22, cue: ['yhurt'], shake: 6 }, { pic: 'yd5', ticks: 46, cue: ['ykneel'], shake: 5 }, { pic: 'yd6', ticks: 60, cue: ['cloth'] }, { pic: 'yd7', ticks: 86, cue: ['cloth'] }, { pic: 'yd8', ticks: 400, cue: ['ystep'] }]) },
  /** What is left of her is feathers and a piece of cloth. */
  fade: { loop: true, steps: safe([{ pic: 'yd8', ticks: 40, cue: ['cloth'] }, { pic: 'yd9', ticks: 70, cue: ['yfall'] }, { pic: 'yd10', ticks: 80, cue: ['ydie'] }, { pic: 'yd11', ticks: 9999, cue: ['cloth'] }]) },
};
