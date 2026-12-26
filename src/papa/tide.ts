// The moves of those who live in the drowned village: himself, made of black water, and the fish whose small light hums like her.
// And his fourth weapon, the anchor of his own boat. How they think is in mirror.ts.
import { beats, safe } from './cels';
import type { Hit, Move, Step } from './moves';

const pics = (sheet: string, list: readonly number[], ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => list.map(i => ({ pic: sheet + i, ticks, ...extra[i] }));

const CUT: Hit = { dmg: 10, from: -4, to: 56, depth: 15, push: 2.4, stop: 5, shake: 3 };
const THRUST: Hit = { dmg: 12, from: 0, to: 82, depth: 14, push: 3, stop: 6, shake: 4 };
const DOWN: Hit = { dmg: 17, from: -6, to: 78, depth: 18, push: 5, lift: 3, stop: 8, shake: 6, breaks: true };
const PASS: Hit = { dmg: 12, from: -40, to: 60, depth: 16, push: 4, lift: 2.6, stop: 6, shake: 4 };
/** Drawn with his own pictures. He does what the father does, only a little later than the father would. */
export const echo: Record<string, Move> = {
  /** His reflection stands up out of the water (how, is in brine.ts). */
  rise: { steps: safe([{ pic: 'idle0', ticks: 40, cue: ['irise'] }, { pic: 'idle3', ticks: 9, cue: ['cloth'] }]) },
  walk: { loop: true, steps: Array.from({ length: 12 }, (_, i) => ({ pic: 'walk' + i, ticks: 5, ...(i % 6 === 1 ? { cue: ['istep'] } : {}) })) },
  /** Up from the ground, then straight ahead. */
  cut: {
    steps: [
      { pic: 'c11', ticks: 20, cue: ['guard'] }, { pic: 'c12', ticks: 3 }, { pic: 'c13', ticks: 3 }, { pic: 'c14', ticks: 2, move: 6, cue: ['icut'], hit: CUT }, { pic: 'c15', ticks: 2, move: 6, hit: CUT }, { pic: 'c16', ticks: 3, move: 4, hit: CUT }, { pic: 'c18', ticks: 5 },
      ...pics('c', [20, 22, 24, 25, 26, 27], 3, { 25: { cue: ['icut'] } }), { pic: 'c29', ticks: 2, move: 10 }, { pic: 'c30', ticks: 3, move: 12, hit: THRUST }, { pic: 'c31', ticks: 3, move: 4, hit: THRUST },
      { pic: 'c33', ticks: 8 }, { pic: 'c35', ticks: 12, cue: ['cloth'] }, { pic: 'c59', ticks: 6 }, { pic: 'c61', ticks: 6 },
    ],
  },
  /** The blade goes up, and he lets it stand there for a moment. */
  smash: { steps: [...pics('s', [16, 19, 21, 24, 26], 4, { 16: { cue: ['cloth'] } }), { pic: 's28', ticks: 17, cue: ['guard'] }, ...pics('s', [31, 33], 2, { 31: { cue: ['icut'], move: 8 }, 33: { move: 8 } }), { pic: 's35', ticks: 2, hit: DOWN }, { pic: 's36', ticks: 8, hit: DOWN, cue: ['ground'], shake: 6 }, ...pics('s', [40, 48, 52, 56, 60, 63], 6, { 56: { cue: ['cloth'] } })] },
  /** Through the father and out on the other side. */
  charge: { steps: [{ pic: 'd25', ticks: 19, cue: ['guard'] }, ...pics('d', [27, 28, 29, 30, 31], 2, { 27: { cue: ['icut'] } }).map(s => ({ ...s, move: 15 })), { pic: 'd32', ticks: 3, move: 24, hit: PASS }, { pic: 'd35', ticks: 3, move: 24, hit: PASS }, { pic: 'd36', ticks: 3, move: 20, hit: PASS }, ...pics('d', [40, 44, 46], 4, { 44: { cue: ['istep'] } }).map(s => ({ ...s, move: 6 })), { pic: 'd58', ticks: 9 }, { pic: 'd64', ticks: 14, cue: ['cloth'] }] },
  /** He has seen the blow coming. Light cuts run off his blade, a heavy one tears it down. */
  ward: { steps: [{ pic: 'roll6', ticks: 4, cue: ['guard'] }, { pic: 'roll7', ticks: 46 }] },
  block: { steps: [{ pic: 'roll8', ticks: 9, cue: ['block'], move: -6 }, { pic: 'roll7', ticks: 20 }] },
  open: { steps: [{ pic: 'roll9', ticks: 14, cue: ['ihurt'], move: -12 }, { pic: 'roll10', ticks: 26, cue: ['istep'] }, { pic: 'roll11', ticks: 30 }] },
  hurt: { steps: [{ pic: 'roll9', ticks: 8, cue: ['ihurt'], move: -5 }, { pic: 'roll11', ticks: 9 }] },
  thrown: { loop: true, steps: [{ pic: 'jump5', ticks: 99, cue: ['ihurt'] }] },
  floor: { steps: [{ pic: 'jump6', ticks: 8, cue: ['fall'], safe: true }, { pic: 'jump7', ticks: 24, safe: true }, { pic: 'jump8', ticks: 9, cue: ['istep'] }, { pic: 'jump10', ticks: 9 }] },
  dying: { steps: safe([{ pic: 'air6', ticks: 10, cue: ['ihurt'] }, { pic: 'air7', ticks: 10 }, { pic: 'jump9', ticks: 44, cue: ['idie'] }, { pic: 'jump9', ticks: 14 }]) },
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
const SWING: Hit = { dmg: 16, from: -36, to: 76, depth: 22, push: 5, stop: 8, shake: 6, breaks: true }, TURN: Hit = { dmg: 16, from: -82, to: 74, depth: 28, push: 4, stop: 7, shake: 5, breaks: true }, FALL: Hit = { dmg: 36, from: -4, to: 78, depth: 24, push: 6, lift: 4, stop: 13, shake: 11, breaks: true }, OVER: Hit = { dmg: 12, from: -8, to: 50, depth: 20, up: 80, push: 3, stop: 6, shake: 4, breaks: true };
export const anchor: Record<string, Move> = {
  /** From far behind him all the way round in front. */
  haul1: { steps: beats([5, 'Aa6-12/2', { cue: ['adrag'] }], [6, 'Aa13-21/2', { cue: ['effort'] }], [5, 'Aa22-24'], [6, 'Aa25-27', { move: 12, cue: ['aswing'], hit: SWING }], [7, 'Aa28-29'], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** It goes on by itself, and he goes with it: twice around him. */
  haul2: { steps: beats([7, 'Aa28-31', { cue: ['effort'] }], [7, 'Aa32-36', { move: 10, cue: ['aspin'], hit: TURN }], [6, 'Aa37-41', { move: 8, hit: TURN }], [8, 'Aa42-46'], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** Up over his head, and down into the stones. */
  haul3: { steps: beats([6, 'Aa46-48', { cue: ['effort'] }], [9, 'Aa49-56 Aa58', { cue: ['aswing'] }], [5, 'Aa60-62', { move: 8 }], [7, 'Aa63-65', { move: 8, cue: ['asmash'], hit: FALL }], [13, 'Aa66-78/2'], [18, 'Aa79-92', { free: true, cue: ['adrag'] }]) },
  /** Out of a roll he throws it as far as the rope goes, puts his heels against the stones, and whoever it has found comes back with it. */
  yank: { steps: beats([5, 'Ab8-9', { move: 8, cue: ['aswing'] }], [7, 'Ay1-5', { move: 6, hit: { dmg: 15, from: 0, to: 128, depth: 20, push: 0, pull: 7, stop: 8, shake: 5, breaks: true } }], [8, 'Ay6-10', { cue: ['effort'] }], [15, 'Ay11-18 Aa84-88/2', { free: true, cue: ['adrag'] }]) },
  /** In the air it pulls him down with it. */
  heave: { steps: beats([8, 'Ab39-47/2', { cue: ['effort', 'flip'] }], [9, 'Ab49 Ah1-2', { cue: ['aswing'], hit: OVER }], [51, 'Ah3', { hit: OVER }]) },
  quake: { steps: beats([6, 'Ab52-55', { cue: ['asmash'], hit: { ...FALL, dmg: 28, from: -30, to: 78, depth: 28 } }], [14, 'Ab57-70/2'], [14, 'Ab72-88/2', { free: true, cue: ['adrag'] }]) },
};
