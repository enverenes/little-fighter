// The moves of those who live in the drowned village: himself, made of black water, and the fish whose small light hums like her.
// And his fourth weapon, the anchor of his own boat. How they think is in mirror.ts.
import { beats, round, safe } from './cels';
import type { Hit, Move } from './moves';


const CUT: Hit = { dmg: 10, from: -4, to: 56, depth: 15, push: 2.4, stop: 5, shake: 3 };
/** Down again, as far as its light reaches. */
const BACK: Hit = { dmg: 12, from: -4, to: 62, depth: 16, push: 3, stop: 6, shake: 4 };
const DOWN: Hit = { dmg: 17, from: -6, to: 78, depth: 18, push: 5, lift: 3, stop: 8, shake: 6, breaks: true };
const PASS: Hit = { dmg: 12, from: -40, to: 60, depth: 16, push: 4, lift: 2.6, stop: 6, shake: 4 };
/** How a double comes up out of the water and stands there: the sword hangs from his hand, and then he lifts it. */
export const RISES = 'Ki73-92', LIFTS = 'Ki72-60/4 T38-40';
/** One foot after the other, as he walks himself. */
export const paces: Move = { loop: true, stride: 72, rest: [7, 23], steps: round('W18-49', 1, { 15: { cue: ['istep'] }, 31: { cue: ['istep'] } }) };
/** Drawn with his own pictures, and his blows leave the light of the water behind (strokes.ts). He does what the father does, only a little later than the father would. */
export const echo: Record<string, Move> = {
  /** His reflection stands up out of the water (how, is in brine.ts). */
  rise: { steps: safe(beats([40, RISES, { cue: ['irise'] }], [9, LIFTS, { cue: ['cloth'] }])) },
  walk: paces,
  stand: { loop: true, steps: round('I1-95/2', 5, { 0: { cue: ['cloth'] } }) },
  /** Up from the ground, over his head, and down again. */
  cut: {
    steps: beats([20, 'C9 C10 C10 C10', { cue: ['guard'] }], [6, 'C11-12'], [4, 'C13-15', { move: 12, cue: ['icut'], hit: CUT }], [3, 'C16-17', { move: 4, hit: CUT }], [5, 'C18-20'],
      [9, 'C22-25'], [9, 'C26-28', { cue: ['icut'] }], [2, 'C29-30', { move: 10 }], [3, 'C31-32', { move: 12 }], [3, 'C33-34', { move: 4, hit: BACK }], [8, 'C35-38'], [12, 'C39-44', { cue: ['cloth'] }], [12, 'L2-12/2']),
  },
  /** The blade goes up over his shoulder and begins to glow, and he lets it stand there for a moment. */
  smash: {
    steps: beats([20, 'H5-17/2', { cue: ['cloth'] }], [15, 'Yb1-2', { cue: ['guard'] }], [6, 'Yb3-7', { move: 16, cue: ['icut'] }], [2, 'Yb8', { hit: DOWN }], [8, 'Yb9', { hit: DOWN, cue: ['ground'], shake: 6 }], [12, 'Yb10-12'], [12, 'C44-45 L2 L3-13/2', { cue: ['cloth'], light: 'none' }], [12, 'L14-26/6 L27-35/2', { light: 'none' }]),
  },
  /** Through the father and out on the other side. */
  charge: {
    steps: beats([19, 'D22-28', { cue: ['guard'] }], [10, 'D29-34', { move: 75, cue: ['icut'] }], [9, 'D54-60', { move: 68, hit: PASS }], [4, 'D72-73', { move: 6 }], [4, 'D74-75', { move: 6, cue: ['istep'] }], [4, 'D76-78', { move: 6 }], [9, 'D79-85/2'], [14, 'D86-90', { cue: ['cloth'] }]),
  },
  /** He has seen the blow coming. Light cuts run off his blade, a heavy one tears it down. */
  ward: { steps: beats([4, 'U4 U6 U7', { cue: ['guard'] }], [46, 'U17-35/2']) },
  block: { steps: beats([9, 'U42-50', { cue: ['block'], move: -6 }], [20, 'U53-61/2 U17-27/2']) },
  open: { steps: beats([14, 'T10-16', { cue: ['ihurt'], move: -12 }], [26, 'T17-28', { cue: ['istep'] }], [30, 'T29-40']) },
  hurt: { steps: beats([8, 'T10-14/2', { cue: ['ihurt'], move: -5 }], [9, 'T17 T20 T25 T28']) },
  thrown: { loop: true, steps: beats([24, 'F10-17', { cue: ['ihurt'] }], [99, 'F18']) },
  floor: { steps: beats([8, 'F19-22', { cue: ['fall'], safe: true }], [24, 'F23-31 F40', { safe: true }], [9, 'F54-66/2', { cue: ['istep'] }], [9, 'F68-72/2 F76-86/2']) },
  /** The sword goes under first. */
  dying: { steps: safe(beats([20, 'T10-22/2', { cue: ['ihurt'] }], [44, 'Y25-51/2', { cue: ['idie'] }], [14, 'Y51'])) },
};

const BITE: Hit = { dmg: 15, from: -24, to: 46, depth: 17, push: 4, lift: 3.2, stop: 8, shake: 6 };
export const lurer: Record<string, Move> = {
  rise: { steps: [{ pic: 'ia0', ticks: 40, cue: ['nglow'] }] },
  /** Only the light is above the water, and it comes nearer. */
  walk: { loop: true, steps: [{ pic: 'ia0', ticks: 110, cue: ['nglow'] }] },
  /** On `ia1` the water swells. That is the warning. */
  lunge: { steps: [{ pic: 'ia1', ticks: 27, cue: ['oshade'] }, { pic: 'ia2', ticks: 5, move: 12, cue: ['nburst'], shake: 4 }, { pic: 'ia3', ticks: 7, move: 44, hit: BITE }, { pic: 'ia4', ticks: 8, move: 10, cue: ['nbite'], hit: BITE }, { pic: 'ia5', ticks: 46, cue: ['nslap'] }] },
  /** Out of the water it is slow and heavy. */
  drag: { steps: [{ pic: 'ia6', ticks: 14, cue: ['ndrag'], move: 6 }, { pic: 'ia7', ticks: 14, move: 6 }, { pic: 'ia6', ticks: 14, cue: ['ndrag'], move: 6 }, { pic: 'ia10', ticks: 20, cue: ['nback'] }] },
  hurt: { steps: [{ pic: 'ia8', ticks: 13, cue: ['nhurt'], move: -5 }, { pic: 'ia5', ticks: 16, cue: ['nslap'] }] },
  /** Driven up out of the deep by a heavy blow: it lies on its back. */
  open: { steps: [{ pic: 'ia8', ticks: 10, cue: ['nhurt'] }, { pic: 'ia9', ticks: 84, cue: ['nslap'] }] },
  thrown: { loop: true, steps: [{ pic: 'ia8', ticks: 99, cue: ['nhurt'] }] },
  floor: { steps: [{ pic: 'ia9', ticks: 38, cue: ['nslap'] }] },
  dying: { steps: safe([{ pic: 'ia9', ticks: 22, cue: ['ndie'] }, { pic: 'ia11', ticks: 26, cue: ['nslap'] }, { pic: 'ia11', ticks: 60 }]) },
};

/** Slow and wide. No door, no blade and no water stops it, and nothing small stops him while he swings it. */
const SWING: Hit = { dmg: 16, from: -36, to: 76, depth: 22, push: 5, stop: 8, shake: 6, breaks: true }, TURN: Hit = { dmg: 16, from: -82, to: 74, depth: 28, push: 4, stop: 7, shake: 5, breaks: true }, SWEEP: Hit = { dmg: 21, from: -36, to: 78, depth: 22, push: 7, lift: 3.2, stop: 9, shake: 7, breaks: true }, FALL: Hit = { dmg: 36, from: -4, to: 78, depth: 24, push: 6, lift: 4, stop: 13, shake: 11, breaks: true }, OVER: Hit = { dmg: 12, from: -8, to: 50, depth: 20, up: 80, push: 3, stop: 6, shake: 4, breaks: true };
export const anchor: Record<string, Move> = {
  /** From far behind him all the way round in front. */
  haul1: { steps: beats([5, 'Aa6-12/2', { cue: ['adrag'] }], [6, 'Aa13-21/2', { cue: ['effort'] }], [5, 'Aa22 Aa24-26'], [6, 'Aa27-28', { move: 12, cue: ['aswing'], hit: SWING }], [7, 'Aa28-29'], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** It goes on by itself, and he goes with it: twice around him. */
  haul2: { steps: beats([7, 'Aa28-31', { cue: ['effort'] }], [7, 'Aa32-36', { move: 10, cue: ['aspin'], hit: TURN }], [6, 'Aa37-41', { move: 8, hit: TURN }], [8, 'Aa42-46'], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** Up over his head, and down into the stones. */
  haul3: { steps: beats([6, 'Aa46-48', { cue: ['effort'] }], [9, 'Aa49-56 Aa58', { cue: ['aswing'] }], [5, 'Aa60-62', { move: 8 }], [7, 'Aa63-65', { move: 8, cue: ['asmash'], hit: FALL }], [13, 'Aa66-78/2'], [18, 'Aa79-92', { free: true, cue: ['adrag'] }]) },
  /** The same up at somebody over him: it catches whoever hangs there on its way, and then it comes down. */
  haulup: { steps: beats([6, 'Aa46-48', { cue: ['effort'] }], [9, 'Aa49-56 Aa58', { cue: ['aswing'], hit: { ...SWING, dmg: 14, from: -46, to: 50, up: 104, lift: 0 } }], [5, 'Aa60-62', { move: 8 }], [7, 'Aa63-65', { move: 8, cue: ['asmash'], hit: { ...FALL, dmg: 24 } }], [13, 'Aa66-78/2'], [18, 'Aa79-92', { free: true, cue: ['adrag'] }]) },
  /** Up from the stones it comes, and behind him. */
  wieldanchor: { steps: beats([14, 'Aa80-92/2', { free: true, light: 'none', cue: ['adrag'] }]) },
  /** Out of a roll it is already on its way: he runs on, and it comes round after him and carries off whoever stands there. */
  haul6: { steps: beats([5, 'Aa14-21/2', { move: 16, cue: ['runstep', 'effort'] }], [4, 'Aa22 Aa24-26', { move: 18, cue: ['aswing'] }], [5, 'Aa27-28', { move: 26, hit: SWEEP, cue: ['step'] }], [6, 'Aa28-29', { move: 6 }], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** In the air it pulls him down with it. */
  heave: { steps: beats([8, 'Ab39-47/2 Ab49', { cue: ['effort', 'flip'] }], [48, 'Ab47 Ab45 Ab43 Ab45 Ab47 Ab49 Ab47 Ab45 Ab43 Ab45 Ab47 Ab49'], [2, 'Ah1', { act: 'swings' }], [4, 'Ah2', { cue: ['aswing'], hit: OVER }], [51, 'Ah3', { hit: OVER }]) },
  quake: { steps: beats([6, 'Ab53-55', { cue: ['asmash'], hit: { ...FALL, dmg: 28, from: -30, to: 78, depth: 28 } }], [14, 'Ab57-70/2'], [14, 'Ab72-88/2', { free: true, cue: ['adrag'] }]) },
};
