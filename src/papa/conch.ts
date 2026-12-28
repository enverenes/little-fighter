// The moves of those who live from other people's voices: the buyers with the shells over their heads, and the Collector in the biggest one of them all.
// What the buyers hear and think is in ears.ts, how the Collector fights is in hoard.ts, how a move is described in moves.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

/** One long breath, and then everything it has ever heard comes out of its head at once. */
const CRY: Hit = { dmg: 11, from: 20, to: 178, depth: 13, push: 6.4, stop: 6, shake: 5 };
const CLAW: Hit = { dmg: 9, from: 0, to: 50, depth: 12, push: 2.8, stop: 5, shake: 3 };
export const listener: Record<string, Move> = {
  /** Out of the shells it had lain down among. */
  rise: { steps: [{ pic: 'xc11', ticks: 16, safe: true, cue: ['chime'] }, { pic: 'xc7', ticks: 13, safe: true, cue: ['conchstep'] }, { pic: 'xc4', ticks: 16, cue: ['conchhark'] }] },
  walk: { loop: true, stride: 54, rest: [3, 9], steps: run('xw', 0, 11, 4, { 0: { cue: ['conchstep'] }, 6: { cue: ['conchstep'] } }) },
  stand: { loop: true, steps: run('xs', 0, 3, 18, { 0: { cue: ['conchstep'] } }) },
  /** Somebody else's summer. It doesn't want to be disturbed. */
  wait: { loop: true, steps: [{ pic: 'xc4', ticks: 170, cue: ['murmur'] }, { pic: 'xc5', ticks: 70 }] },
  /** Something has broken the silence. */
  turns: { steps: [{ pic: 'xc5', ticks: 20, cue: ['conchhark'] }, { pic: 'xc4', ticks: 46 }] },
  hark: { steps: [{ pic: 'xc4', ticks: 46, cue: ['conchhark'] }] },
  /** On `xc6` it is out. Whoever has stepped aside only feels the wind. */
  scream: { steps: [{ pic: 'xc5', ticks: 28, cue: ['conchbreath'] }, { pic: 'xc6', ticks: 6, cue: ['conchscream'], hit: CRY, move: -3 }, { pic: 'xc7', ticks: 12, hit: CRY }, { pic: 'xc7', ticks: 10 }, { pic: 'xc4', ticks: 10, cue: ['conchstep'] }] },
  claw: { steps: [{ pic: 'xc8', ticks: 19, cue: ['conchbreath'], move: -3 }, { pic: 'xc0', ticks: 6, move: 12, cue: ['fswing'], hit: CLAW }, { pic: 'xc0', ticks: 14 }] },
  /** A voice has got away somewhere, and it has to listen, whatever else there is. */
  open: { steps: [{ pic: 'xc5', ticks: 44, cue: ['conchhark'] }, { pic: 'xc4', ticks: 52, cue: ['murmur'] }, { pic: 'xc5', ticks: 38 }] },
  hurt: { steps: [{ pic: 'xc9', ticks: 14, cue: ['conchhurt'], move: -8 }, { pic: 'xc0', ticks: 7, cue: ['conchstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'xc10', ticks: 99, cue: ['conchhurt'] }] },
  floor: { steps: [{ pic: 'xc11', ticks: 26, cue: ['body'], safe: true }, { pic: 'xc7', ticks: 11, cue: ['conchstep'], safe: true }, { pic: 'xc4', ticks: 8 }] },
  /** The shell breaks, and what was in it goes home. */
  dying: { steps: [{ pic: 'xc9', ticks: 9, cue: ['conchdie'], safe: true }, { pic: 'xc10', ticks: 8, safe: true }, { pic: 'xc11', ticks: 46, safe: true, cue: ['body'] }, { pic: 'xc11', ticks: 40, safe: true }] },
};

const BEAM: Hit = { dmg: 10, from: 40, to: 330, depth: 8, push: 6.5, stop: 7, shake: 6 };
const SWEEP: Hit = { dmg: 11, from: 6, to: 122, depth: 20, push: 6, stop: 8, shake: 6 };
const SNATCH: Hit = { dmg: 15, from: 0, to: 116, depth: 24, push: 7, lift: 3, stop: 9, shake: 8, breaks: true };
const SLAM: Hit = { dmg: 14, from: -14, to: 104, depth: 24, push: 4, lift: 3.4, stop: 10, shake: 9, breaks: true };
const ROLL: Hit = { dmg: 13, from: -34, to: 44, depth: 11, push: 7, lift: 3.6, stop: 8, shake: 8, breaks: true };
const SMASH: Hit = { dmg: 18, from: -20, to: 134, depth: 28, push: 6, lift: 4.2, stop: 12, shake: 12, breaks: true };
/** He lies still until the last moment. */
const calm = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
export const collector: Record<string, Move> = {
  /** A heap among heaps. */
  shut: { loop: true, steps: calm([{ pic: 'xf1', ticks: 260, cue: ['chime'] }]) },
  /* how he wakes, takes what isn't his, and hides it */
  peek: { loop: true, steps: calm([{ pic: 'xf0', ticks: 300, cue: ['chime'] }]) },
  takes: { loop: true, steps: calm([{ pic: 'xe3', ticks: 24, cue: ['hoardstep'] }, { pic: 'xf4', ticks: 400, cue: ['chime'] }]) },
  hears: { loop: true, steps: calm([{ pic: 'xf5', ticks: 600, cue: ['cloth'] }]) },
  stows: { loop: true, steps: calm([{ pic: 'xf4', ticks: 14, cue: ['cloth'] }, { pic: 'xf3', ticks: 400, cue: ['chime'] }]) },
  wakes: { steps: calm([{ pic: 'xe10', ticks: 12, cue: ['hoardvoice'] }, { pic: 'xf2', ticks: 84, cue: ['hoardwake'], shake: 10 }]) },
  idle: { loop: true, steps: [{ pic: 'xe0', ticks: 34, cue: ['chime'] }, { pic: 'xe1', ticks: 30 }] },
  /** He reaches out, takes hold of the ground and pulls his house after him. */
  walk: { loop: true, first: 0, rest: [0], heaves: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 2, 7, 6, 6, 8, 7, 2, 2], steps: [{ pic: 'xe3', ticks: 6 }, ...run('xw', 0, 6, 2), { pic: 'xe2', ticks: 2, cue: ['hoardstep'], shake: 1 }, ...run('xw', 7, 15, 2)] },
  /** Somebody's voice, as loud as it never was. It goes the whole length of the street, but only along one line. */
  voice: { steps: [{ pic: 'xe4', ticks: 36, cue: ['conchbreath'] }, { pic: 'xe5', ticks: 7, cue: ['conchscream'], shake: 5, hit: BEAM }, { pic: 'xe5', ticks: 17, hit: BEAM }, { pic: 'xe3', ticks: 22, cue: ['chime'] }] },
  /** Two at once, one into each direction. */
  both: { steps: [{ pic: 'xe4', ticks: 14, cue: ['conchbreath'] }, { pic: 'xf7', ticks: 28, cue: ['chime'] }, { pic: 'xf7', ticks: 8, cue: ['conchscream'], shake: 6, hit: { ...BEAM, from: -300, to: 300 } }, { pic: 'xf7', ticks: 18, hit: { ...BEAM, from: -300, to: 300 } }, { pic: 'xe3', ticks: 24, cue: ['chime'] }] },
  sweep: { steps: [{ pic: 'xe6', ticks: 26, cue: ['hoardvoice'], move: -4 }, { pic: 'xe7', ticks: 5, move: 14, cue: ['hoardswing'], hit: SWEEP }, { pic: 'xe7', ticks: 10, move: 4, hit: SWEEP }, { pic: 'xe3', ticks: 20, cue: ['hoardstep'] }] },
  slam: { steps: [{ pic: 'xe8', ticks: 32, cue: ['hoardvoice'] }, { pic: 'xe9', ticks: 7, move: 8, cue: ['hoardslam'], shake: 12, hit: SLAM }] },
  /** All four of them in the ground. */
  stuck: { steps: [{ pic: 'xe9', ticks: 38, cue: ['chime'] }, { pic: 'xe3', ticks: 12 }] },
  /** He draws his head in, and then the whole house comes. */
  curl: { steps: [{ pic: 'xf0', ticks: 12, cue: ['hoardstep'] }, { pic: 'xf1', ticks: 22, safe: true, cue: ['chime'] }] },
  roll: { loop: true, steps: run('xr', 0, 7, 5, { 0: { cue: ['hoardroll'] } }).map(s => ({ ...s, safe: true, hit: ROLL })) },
  crash: { steps: [{ pic: 'xe10', ticks: 12, cue: ['hoardslam'], shake: 10 }, { pic: 'xe11', ticks: 84, cue: ['hoardhurt'] }, { pic: 'xe3', ticks: 14, cue: ['hoardstep'] }] },
  /** On `xf6` they leave his hands. */
  throw: { steps: [{ pic: 'xf3', ticks: 22, cue: ['chime'] }, { pic: 'xf4', ticks: 12 }, { pic: 'xf6', ticks: 14, cue: ['hoardswing'] }, { pic: 'xe3', ticks: 24, cue: ['hoardstep'] }] },
  smash: { steps: [{ pic: 'xf3', ticks: 18, cue: ['chime'] }, { pic: 'xf8', ticks: 38, cue: ['conchbreath'] }, { pic: 'xf9', ticks: 8, move: 6, cue: ['hoardsmash'], shake: 14, hit: SMASH }] },
  shiver: { steps: [{ pic: 'xf9', ticks: 48, cue: ['chime'] }, { pic: 'xe3', ticks: 12 }] },
  /** The best piece he has. It has never failed him. */
  hers: { steps: [{ pic: 'xf3', ticks: 26, cue: ['chime'] }, { pic: 'xe4', ticks: 34, cue: ['conchbreath'] }, { pic: 'xe5', ticks: 130, cue: ['chime'] }] },
  /** Doesn't it work any more? He holds it to his own ear. */
  gasp: { steps: [{ pic: 'xf5', ticks: 118, cue: ['hoardvoice'] }, { pic: 'xf3', ticks: 20, cue: ['chime'] }] },
  /** Something small in his closed hands, and it calls. */
  lure: { loop: true, steps: [{ pic: 'xf3', ticks: 24, cue: ['chime'] }, { pic: 'xf4', ticks: 900, cue: ['cloth'] }] },
  snatch: { steps: [{ pic: 'xe6', ticks: 15, cue: ['hoardlaugh'] }, { pic: 'xe7', ticks: 6, move: 18, cue: ['hoardswing'], hit: SNATCH }, { pic: 'xe7', ticks: 12, hit: SNATCH }, { pic: 'xe3', ticks: 26, cue: ['hoardstep'] }] },
  hurt: { steps: [{ pic: 'xe10', ticks: 14, cue: ['hoardhurt'], move: -4 }, { pic: 'xe11', ticks: 62, cue: ['chime'] }, { pic: 'xe3', ticks: 12, cue: ['hoardstep'] }] },
  /** A third of him is gone, and now he shows what he has got. */
  split: { steps: calm([{ pic: 'xe10', ticks: 16, cue: ['hoardhurt', 'shellbreak'], shake: 8 }, { pic: 'xf2', ticks: 52, cue: ['hoardvoice'] }]) },
  /* the end: he still looks for one, and it is in the smallest of them all */
  falls: { loop: true, steps: calm([{ pic: 'xe10', ticks: 16, cue: ['hoardhurt'] }, { pic: 'xe11', ticks: 900, cue: ['chime'] }]) },
  seeks: { loop: true, steps: calm([{ pic: 'xf3', ticks: 34, cue: ['chime'] }, { pic: 'xf3', ticks: 900, cue: ['chime'] }]) },
  /** So small that one hand is enough for it. */
  keeps: { loop: true, steps: calm([{ pic: 'xf4', ticks: 900, cue: ['cloth'] }]) },
  heeds: { loop: true, steps: calm([{ pic: 'xe0', ticks: 900, cue: ['hoardstep'] }]) },
  /** The house breaks, and none of what was in it was ever his. */
  dying: { steps: calm([{ pic: 'xf10', ticks: 96, cue: ['hoardburst'], shake: 14 }, { pic: 'xf11', ticks: 60, cue: ['shellbreak'] }]) },
};
