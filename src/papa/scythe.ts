// The moves of the Crowned One. What he does with them is in crown.ts, how a move is described in moves.ts.
// He has no feet: he stands on smoke, and the scythe is longer than he is tall. Nothing he does is quick, except the moment itself.
import { beats, safe } from './cels';
import type { Hit, Move } from './moves';

/** So far before him it stands when it stands in the sand. */
export const FOOT = 20;
/** The point of it. It comes down behind whoever stands before him, and on whoever has stepped back. */
const POINT: Hit = { dmg: 18, from: 76, to: 102, depth: 14, push: 3, lift: 3.4, stop: 10, shake: 9, breaks: true };
/** A wide blow: near him there is only the shaft, further out the blade. */
const SHAFT: Hit = { dmg: 6, from: -14, to: 26, depth: 15, push: 5, stop: 4, shake: 3 }, EDGE: Hit = { dmg: 17, from: 34, to: 114, depth: 19, up: 30, push: 5, lift: 3.4, stop: 10, shake: 8 };
/** For whoever makes himself at home at his feet. */
const BUTT: Hit = { dmg: 9, from: -4, to: 44, depth: 13, push: 7.5, stop: 6, shake: 4 };

export const crowned: Record<string, Move> = {
  /** Nobody. A scythe, upright in the sand, taller than a man. */
  shut: { loop: true, steps: safe([{ pic: 'Ga0', ticks: 260, cue: ['cwhum'] }]) },
  /* how he comes, and how he ends (scenes.ts) */
  rises: { steps: safe(beats([12, 'Ga0', { cue: ['cwfade'] }], [84, 'R1-11'], [26, 'R12', { cue: ['cwcloth'] }], [6, 'R13'], [8, 'Ta0'])) },
  waits: { loop: true, steps: safe([{ pic: 'Ta0', ticks: 90, cue: ['cwcloth'] }]) },
  draws: { steps: safe(beats([10, 'Ta0 Tb1', { cue: ['cwstuck'] }], [22, 'Tb2 Tb2 Ha1 Ha2', { cue: ['cwlift'] }], [18, 'Sa0'])) },
  kneels: { loop: true, steps: safe([{ pic: 'Ka0', ticks: 800, cue: ['cwkneel'] }]) },
  bares: { loop: true, steps: safe([{ pic: 'Ba0', ticks: 800, cue: ['cwcrown'] }]) },
  /** His head is bare now, and he doesn't lift it. */
  bared: { loop: true, steps: safe([{ pic: 'Kb0', ticks: 800, cue: ['cwcloth'] }]) },
  crumble: { steps: safe(beats([96, 'Z1-12', { cue: ['cwsand'] }])) },

  idle: { loop: true, steps: [{ pic: 'Sa0', ticks: 80, cue: ['cwcloth'] }] },
  walk: { loop: true, steps: [{ pic: 'Sa0', ticks: 56, cue: ['cwcloth'] }] },
  /** It goes up, and it stays up there: nobody knows for how long. Then it is behind you. It lies there for a moment, and it comes home along the ground. */
  hook: { steps: beats([8, 'Ha1 Ha2', { cue: ['cwlift'] }], [22, 'Ha3 Ha0 Ha0'], [64, 'Ha4 Ha0 Ha4 Ha0 Ha4 Ha0 Ha4 Ha0'], [4, 'Hb0', { cue: ['cwfall'] }], [3, 'Hc0', { hit: POINT, shake: 8 }], [9, 'Hc1 Hc0 Hc0'], [12, 'Hd1-6', { cue: ['cwdrag'] }]) },
  /** It has caught nobody, and now it is in the ground up to the ring. */
  stuck: { steps: beats([22, 'Hs0 Hs1 Hs0 Hs2', { cue: ['cwstuck'] }], [20, 'Hs1 Hs0 Hs1 Hs2', { cue: ['cwstuck'] }]) },
  back: { steps: beats([24, 'Hd6 Kd0', { cue: ['cwcloth'] }], [4, 'Sa0']) },
  sweep: { steps: beats([8, 'Wa1 Wa2', { cue: ['cwback'] }], [18, 'Wa0 Wa3 Wa3'], [3, 'Wa4', { cue: ['cwsweep'] }], [4, 'Wb0', { hit: SHAFT }], [8, 'Wb0', { hit: EDGE }], [12, 'Wc0-2'], [24, 'Hd6 Kd0', { cue: ['cwcloth'] }], [4, 'Sa0']) },
  butt: { steps: beats([13, 'Bu0', { cue: ['cwcloth'] }], [4, 'Bu1', { move: 8, hit: BUTT, cue: ['cwbutt'] }], [18, 'Bu1 Bu0 Sa0']) },
  /** He leans into it, and then he is smoke, and what is left of him for others to run into is the blade that he drags behind him. */
  lean: { steps: beats([24, 'Ra0 Ra0 Ra1 Ra2', { cue: ['cwlean'] }]) },
  glide: { loop: true, steps: safe(beats([90, 'Ra3-6 Ra1-6 Ra1-6', { cue: ['cwrush'] }])) },
  halts: { steps: beats([17, 'Ra2 Ra0 Sa0', { cue: ['cwcloth'] }]) },
  /** He isn't here any more. Something goes round. Where he comes back it is open. */
  fade: { steps: safe(beats([22, 'D1-7', { cue: ['cwfade'] }])) },
  gone: { loop: true, steps: [{ pic: 'Sa0', ticks: 90, safe: true, gone: true, cue: ['cwcloth'] }] },
  forms: { steps: safe(beats([14, 'F1-5', { cue: ['cwforms'] }])) },
  gasp: { steps: beats([34, 'Ta0', { cue: ['cwreap'], shake: 5 }], [12, 'Sa0', { cue: ['cwcloth'] }]) },
  /** The shaft on the ground, and the sea does as it is told. */
  toll: { steps: beats([24, 'Tb1 Tb2 Tb2', { cue: ['cwlift'] }], [6, 'Ta0', { cue: ['cwtoll'] }], [25, 'Ta0', { shake: 9 }]) },
  /** On one knee. The crown stays where it is. */
  hurt: { steps: beats([8, 'Hs2', { cue: ['cwhurt'] }], [52, 'Ka0', { cue: ['cwkneel'] }], [14, 'Kc0 Sa0', { cue: ['cwcloth'] }]) },
  /** The last blow drives him before it. He holds on to his scythe, and it tears open the ground until he stands still, and then he goes down. */
  dying: { steps: safe(beats([26, 'Hd3-6', { cue: ['cwdrag'] }], [8, 'Hs2'], [40, 'Ka0', { cue: ['cwkneel'] }])) },
};
