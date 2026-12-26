// Every move of the story mode: which picture shows, for how many ticks (60 a second),
// when the blade can hit, and which sound plays on that exact picture.
// Rule from the owner: no move without its own sound (tests/papa.test.ts checks it).

import { diver, eel } from './breath';
import { cels } from './cels';
import { child, father } from './child';
import { TAKES } from './surf';
import { collector, listener } from './conch';
import { bearer, fisher, hound, run, whaler } from './drowned';
import { husk, ladler } from './forge';
import { shrike, warden } from './gale';
import { jailer, wretch } from './gaol';
import { boy, dad, girl, wife } from './kin';
import { angler } from './angler';
import { mender } from './mender';
import { morrow } from './morrow';
import { pair } from './night';
import { flit, quills, windward } from './quill';
import { sevrin } from './sevrin';
import { ram } from './hammer';
import { lurk, mower, searcher } from './straw';
import { stoker } from './stoker';
import { anchor, echo, lurer } from './tide';
import { twin } from './twin';
import { veyra } from './veyra';
import { deep, ember, shard } from './won';
import { yoke } from './yoke';

export type Who = 'hero' | 'pair' | 'dad' | 'girl' | 'wife' | 'boy' | 'giant' | 'mender' | 'morrow' | 'sevrin' | 'veyra' | 'child' | 'twin' | 'yoke' | 'stoker' | 'ram' | 'diver' | 'eel' | 'angler' | 'collector' | 'searcher' | Small;
/** The drowned that come in numbers. */
export type Small = 'fisher' | 'hound' | 'whaler' | 'bearer' | 'jailer' | 'wretch' | 'ladler' | 'husk' | 'shrike' | 'warden' | 'echo' | 'lurer' | 'listener' | 'mower';
const TALL = new Set<Who>(['hero', 'pair', 'dad', 'girl', 'wife', 'boy', 'giant', 'mender', 'morrow', 'sevrin', 'veyra', 'child', 'twin', 'yoke', 'stoker', 'ram', 'diver', 'eel', 'angler', 'collector', 'searcher']);
export const isSmall = (who: Who): who is Small => !TALL.has(who);

export interface Hit {
  dmg: number;
  /** Reach in front of the feet, from..to, in pixels of the 640x360 picture. */
  from: number; to: number;
  /** How far up or down the street it still connects. */
  depth: number;
  /** Height above the ground the target must stay under to be hit. */
  up?: number;
  push: number;
  /** Instead of a push: how hard it drags the target toward whoever struck. */
  pull?: number;
  /** Throws the target into the air. */
  lift?: number;
  /** Ticks both sides freeze on contact. */
  stop: number;
  shake?: number;
  /** Too small to make anybody stop what they are doing. */
  soft?: boolean;
  /** A low sweep can be jumped over; a heavy blow breaks through a guard. */
  breaks?: boolean;
}

export interface Step {
  /** Picture name in the atlas. */
  pic: string;
  ticks: number;
  /** Sound families that start on this picture. */
  cue?: string[];
  hit?: Hit;
  /** Pixels moved forward while this picture shows. */
  move?: number;
  /** Cannot be hurt during this picture. */
  safe?: boolean;
  /** From this picture on a new command may cut the move short. */
  free?: boolean;
  shake?: number;
  /** Tip and root of the blade, in pixels from the feet (forward, up): the light it leaves in the air follows these. */
  blade?: [number, number, number, number];
  /** He is not to be seen at all. */
  gone?: boolean;
  /** Instead of `blade` in a whirl: how many turns the blade has made around him (0 points forward). */
  spin?: number;
  /** Where one beat of a move has several drawings: which beat this one belongs to. */
  beat?: number;
}

export interface Move {
  steps: Step[];
  loop?: boolean;
  /** Sound that keeps running while the move lasts. */
  hum?: string;
  /** So far somebody comes with one round of it. Then the loop goes on as they go on: a foot that stands stays where it stands, and backwards everything goes back. */
  stride?: number;
  /** The drawings of such a loop in which both feet are next to each other: here somebody who waits comes to a stand. */
  rest?: readonly number[];
  /** The drawing it begins with, if that isn't the first one. */
  first?: number;
}

/** Pictures that come from one filmed attack: `list` names them, everything else is given per picture. */
const film = (sheet: string, list: number[], ticks: number | ((i: number) => number), extra: Record<number, Partial<Step>> = {}): Step[] =>
  list.map(i => ({ pic: sheet + i, ticks: typeof ticks === 'number' ? ticks : ticks(i), ...extra[i] }));
/** A move told beat by beat: how long each one lasts, which drawings it has, and what it does. The rules see the beat, the eye sees every drawing: a blow lasts as long, comes as far and lands on the same tick however many there are. */
const beats = (...list: (readonly [ticks: number, pics: string, more?: Omit<Partial<Step>, 'pic' | 'ticks'>])[]): Step[] => list.flatMap(([ticks, pics, { cue, shake, move, ...rest } = {}], beat) => {
  const l = cels(pics), at = (i: number) => Math.round(ticks * i / l.length);
  return l.map((pic, i) => ({ pic, ticks: at(i + 1) - at(i), beat, ...rest, ...(move ? { move: move * (at(i + 1) - at(i)) / ticks } : {}), ...(!i && cue ? { cue } : {}), ...(!i && shake ? { shake } : {}) }));
});
/** The same drawings again and again, each so many ticks. */
const round = (pics: string, ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => cels(pics).map((pic, i) => ({ pic, ticks, ...extra[i] }));
const span = (from: number, to: number, by = 1): number[] => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Where the blade is while he brings it down from over his head. */
const DOWN: Record<number, Partial<Step>> = { 30: { blade: [-12, -87, 24, -64] }, 31: { blade: [-1, -93, 30, -61] }, 32: { blade: [18, -98, 32, -49] }, 33: { blade: [45, -82, 33, -33] }, 34: { blade: [72, -64, 31, -24] }, 35: { blade: [81, -19, 27, -16] }, 36: { blade: [78, -3, 24, -14] } };

/** Over his own head, forwards, with the sword up at the end of it. */
const OVER = film('a', [...span(26, 42), 44, 46, 48, 50], i => i > 42 ? 2 : 1, {
  26: { cue: ['effort', 'flip'], blade: [-29, -78, -6, -55] }, 27: { blade: [-54, -61, -15, -50] }, 28: { blade: [-69, -37, -24, -41] }, 29: { blade: [-68, -22, -24, -34] }, 30: { blade: [-63, -10, -21, -25] }, 31: { blade: [-56, -2, -15, -18] },
  32: { blade: [-45, 4, -9, -15] }, 33: { blade: [-28, 12, -5, -8] }, 34: { blade: [-8, 16, -2, -4] }, 35: { blade: [16, 13, 4, -4] }, 36: { blade: [34, 6, 10, -10] }, 37: { blade: [46, -8, 18, -16] }, 38: { blade: [50, -20, 24, -24] },
  39: { blade: [50, -34, 28, -32] }, 40: { blade: [48, -50, 28, -40] }, 41: { blade: [42, -60, 26, -44] }, 42: { blade: [32, -68, 22, -48] }, 44: { blade: [6, -76, 14, -54] }, 50: { cue: ['heavy'] },
});
const feat = (steps: Step[]): Move => ({ steps: steps.map((s, i) => ({ ...s, safe: true, ...(i === steps.length - 1 ? { free: true } : {}) })) });

/** What each of his blows does, and how far its light reaches. */
const SLASH: Hit = { dmg: 8, from: -4, to: 56, depth: 17, push: 2.2, stop: 5, shake: 2 }, RISING: Hit = { dmg: 10, from: -4, to: 54, depth: 18, push: 2.6, stop: 6, shake: 3 }, ROUND: Hit = { dmg: 5, from: -76, to: 68, depth: 26, push: 1.4, stop: 3, shake: 2 };
const CRUSH: Hit = { dmg: 28, from: -6, to: 72, depth: 22, push: 5.5, lift: 3.6, stop: 11, shake: 7, breaks: true }, THROUGH: Hit = { dmg: 9, from: -40, to: 60, depth: 22, push: 2.4, stop: 4, shake: 3 }, POINT: Hit = { dmg: 9, from: -6, to: 76, depth: 22, push: 4, stop: 7, shake: 4 };

const hero: Record<string, Move> = {
  /** He stands low, the sword behind him, and breathes. */
  idle: { loop: true, hum: 'breath', steps: round('I1-95/2', 5, { 0: { cue: ['cloth'] }, 16: { cue: ['cloth'] }, 32: { cue: ['cloth'] } }) },
  /** He begins with the foot that is in front (flow.ts has the first step). A foot lands on 15 and on 31. */
  walk: { loop: true, hum: 'drag', stride: 72, first: 15, steps: round('W18-49', 1, { 15: { cue: ['step'] }, 31: { cue: ['step'] } }) },
  /** Fifteen drawings for each leg: a foot lands on 0 and on 15. */
  run: { loop: true, stride: 119, steps: round('R23-52', 1, { 0: { cue: ['runstep'] }, 7: { cue: ['cloth'] }, 15: { cue: ['runstep'] }, 22: { cue: ['cloth'] } }) },
  /* His blows. Their light is drawn apart from him (strokes.ts): it stays in the air where he has struck, and he goes on. */
  /** From the ground up into the air, all the way over his head. There the sword stays, in case there is a second one. */
  cut1: {
    steps: beats([3, 'C9 C10', { cue: ['effort'] }], [2, 'C11'], [1, 'C12', { move: 5 }], [2, 'C13-14', { move: 6, cue: ['slash'], hit: SLASH }], [3, 'C15-17', { move: 4, hit: SLASH }], [1, 'C18'],
      [3, 'C19-20', { free: true }], [5, 'E2-6/4', { free: true }], [6, 'E8-10/2', { free: true, cue: ['cloth'] }], [6, 'E12-14/2', { free: true }]),
  },
  /** And from up there down into the stones in front of him. */
  cut2: {
    steps: beats([4, 'C22-25/3', { move: 3, cue: ['cloth'] }], [3, 'C27-28', { move: 5 }], [3, 'C29-31', { move: 9, cue: ['effort', 'wide'] }], [4, 'C32-34', { move: 22, hit: RISING }], [2, 'C35-36', { move: 6 }], [3, 'C37-39', { move: 3 }],
      [2, 'C40', { free: true }], [3, 'C41-42', { free: true }], [4, 'C43-44', { free: true, cue: ['cloth'] }], [4, 'L2-5/3', { free: true }]),
  },
  /** Round and round, the blade as far out as his arms are long. Every other beat is a new blow. */
  cut3: {
    steps: beats([4, 'C46-49', { cue: ['effort', 'whirl'] }], ...['C51-52', 'C53-54', 'C55-56', 'C57-58', 'C59-60', 'C61-62', 'C63-64', 'C65-66', 'C55-56', 'C57-58'].map((pics, k) => [3, pics, { move: 3.6, ...(k % 2 ? {} : { hit: ROUND }), ...(k === 5 ? { cue: ['cloth'] } : {}) }] as const),
      [2, 'C66-67'], [3, 'C68-69', { free: true, cue: ['step'] }], [3, 'C70-71', { free: true }], [4, 'C72-74/2', { free: true }]),
  },
  /** He takes it back over his shoulder, and it catches light on the way. Then all of him goes into it. */
  slam: {
    steps: beats([4, 'H5-7/2', { cue: ['cloth'] }], [3, 'H9-11'], [3, 'H12-14'], [3, 'H15-17'], [3, 'H18-22/2', { cue: ['yspark'] }], [3, 'H25-31/3', { cue: ['effort'] }], [3, 'H34-40/3'], [3, 'H42-46/2'],
      [4, 'G7-8', { move: 16, cue: ['heavy'] }], [3, 'G9-10', { move: 6, hit: CRUSH }], [6, 'G11-13', { hit: CRUSH, cue: ['ground'], shake: 6 }], [5, 'G14-16/2'], [5, 'G18-20/2'], [4, 'G22-24/2'],
      [6, 'G28-36/4', { free: true }], [5, 'G40-44/4', { free: true, cue: ['cloth'] }], [4, 'G48-52/4', { free: true }]),
  },
  /** Out of a roll: the point first, through all of them, and at the end of it one thrust. */
  dash: {
    steps: beats([3, 'D25 D28 D30', { move: 6, cue: ['dash'] }], ...cels('D31-34 D54-61').map((pic, k) => [2, pic, { move: 15, ...(k % 3 ? { hit: THROUGH } : {}), ...(k === 5 ? { cue: ['runstep'] } : {}) }] as const),
      [1, 'D72', { move: 6 }], [4, 'D73-74', { move: 18, cue: ['effort', 'thrust'], hit: POINT }], [4, 'D75-77/2', { move: 12, cue: ['step'] }], [4, 'D79-81/2', { move: 6 }],
      [5, 'D83-85/2', { move: 2, free: true }], [3, 'D87', { free: true }], [3, 'D88', { free: true, cue: ['cloth'] }], [6, 'D89-90', { free: true }]),
  },
  crouch: { steps: beats([4, 'J5-13/4 J15', { cue: ['effort', 'jump'] }]) },
  rise: { loop: true, steps: beats([9, 'J16-19', { cue: ['cloth'] }], [12, 'J20-24/2 J26-30/2'], [99, 'J32']) },
  float: { loop: true, steps: beats([10, 'J32-40/2', { cue: ['cloth'] }], [99, 'J42']) },
  drop: { loop: true, steps: beats([14, 'J42-48/2 J50-52', { cue: ['cloth'] }], [4, 'J53'], [99, 'J54']) },
  land: { steps: beats([6, 'J57-61/2', { cue: ['land'], free: true }]) },
  /** The blade goes up over his head and draws one ring of light around him, he turns the point down, and he drops with it. */
  dive: { steps: beats([4, 'A1-3/2', { cue: ['effort', 'cloth'] }], [3, 'A6-10/2'], [3, 'A12-14', { cue: ['yspark'] }], [3, 'A16-20/2'], [3, 'A22-24/2 A25'], [3, 'P11-13'], [3, 'P14-16'], [3, 'P17-19', { cue: ['heavy'] }]) },
  plunge: { loop: true, steps: [0, 1, 2].flatMap(k => round('P38-49', 3, k ? {} : { 0: { cue: ['wide'] } })).map(s => ({ ...s, move: 0, hit: { dmg: 10, from: -8, to: 54, depth: 20, up: 70, push: 3.4, stop: 8, shake: 4, breaks: true } })) },
  crash: {
    steps: beats([7, 'A35-37 A41-42', { cue: ['ground'], shake: 5, hit: { dmg: 19, from: -50, to: 58, depth: 24, push: 4.4, lift: 2.8, stop: 9, shake: 5, breaks: true } }],
      [4, 'A44-46/2'], [4, 'A48-51/3'], [4, 'A54-57/3', { free: true }], [5, 'A60-64/2', { free: true }], [5, 'A67-71/2', { free: true, cue: ['cloth'] }], [3, 'A74-77/3', { free: true }]),
  },
  /* onto whoever staggers: mount.ts says where he is and when each of these begins */
  mount: { steps: [{ pic: 'jump0', ticks: 4, cue: ['jump'] }, ...OVER.slice(0, 19).map(s => ({ pic: s.pic, ticks: 1, cue: s.cue })), { pic: 't0', ticks: 9, cue: ['cloth'] }, { pic: 't1', ticks: 99, cue: ['wide'] }].map(s => ({ ...s, safe: true })) },
  pierce: { steps: [{ pic: 't2', ticks: 10, cue: ['cloth'], safe: true }, { pic: 't3', ticks: 99, safe: true }] },
  deeper: { steps: [{ pic: 't4', ticks: 6, cue: ['effort'], safe: true }, { pic: 't3', ticks: 99, safe: true }] },
  wrest: { steps: [{ pic: 't5', ticks: 10, cue: ['effort', 'wrench'] }, { pic: 't5', ticks: 1, blade: [5, 2, 5, -28] as const }, { pic: 't6', ticks: 1, blade: [44, -30, 14, -38] as const }, { pic: 't6', ticks: 1, blade: [30, -98, 8, -62] as const }, { pic: 't6', ticks: 1, blade: [-14, -106, -7, -62] as const }, { pic: 't6', ticks: 99, blade: [-43, -31, -13, -54] as const }].map(s => ({ ...s, safe: true })) as Step[] },
  vault: { steps: [{ pic: 't7', ticks: 7, cue: ['flip', 'cloth'], safe: true }, { pic: 't8', ticks: 7, safe: true }, { pic: 't9', ticks: 99, safe: true }] },
  alight: { steps: [{ pic: 't10', ticks: 9, cue: ['land'], safe: true }, { pic: 't11', ticks: 9, cue: ['cloth'], free: true }] },
  roll: {
    steps: beats([3, 'O8 O11 O13', { move: 9, cue: ['roll'], safe: true }], [4, 'O16-19/3', { move: 19, safe: true }], [4, 'O22-25/3', { move: 21, safe: true }], [4, 'O28-31/3', { move: 19, safe: true }], [4, 'O34-37/3', { move: 9, safe: true, cue: ['step'] }], [5, 'O40 O43 O45', { move: 3, free: true }]),
  },
  guard: { steps: beats([3, 'U4 U6 U7', { cue: ['guard'] }]) },
  hold: { loop: true, hum: 'breath', steps: round('U17-35/2', 6) },
  block: { steps: beats([9, 'U42-50', { cue: ['block'], move: -8 }], [6, 'U53-57/2', { free: true, cue: ['cloth'] }]) },
  hurt: { steps: beats([6, 'T10-14/2', { cue: ['hurt'], move: -8 }], [7, 'T16-20/2', { move: -5 }], [8, 'T22 T25 T28', { free: true, cue: ['step'] }]) },
  /** A net has closed around him. He stays on his feet and tears at it. */
  caught: { loop: true, steps: beats([9, 'T10-13/3', { cue: ['cloth'] }], [12, 'T16-19/3'], [10, 'T22-25/3'], [12, 'T19 T16']) },
  /** Arms around his legs: he can't take a step and has to shake them off. */
  gripped: { loop: true, steps: beats([11, 'T19-22/3', { cue: ['cloth'] }], [9, 'T16 T13'], [11, 'T16-19/3'], [12, 'T22-25/3', { cue: ['step'] }]) },
  /** An iron hook in his coat takes him along, heels in the stones. */
  dragged: { loop: true, steps: beats([12, 'T12-15/3', { cue: ['skid'] }], [12, 'T18 T15']) },
  /* won from Morrow: his chain (chain.ts). What is small comes to him, and he flies to what is not. */
  toss: { steps: [{ pic: 'h0', ticks: 3, cue: ['cloth'] }, { pic: 'h1', ticks: 4, cue: ['effort'] }, { pic: 'h2', ticks: 4 }, { pic: 'h3', ticks: 3, cue: ['hchain'] }] },
  reach: { loop: true, steps: [{ pic: 'h4', ticks: 60, cue: ['cloth'] }] },
  reel: { loop: true, steps: [{ pic: 'h5', ticks: 5, cue: ['hpull'] }, { pic: 'h6', ticks: 9 }, { pic: 'h7', ticks: 9 }] },
  ride: { loop: true, steps: [{ pic: 'h8', ticks: 9, cue: ['hpull', 'flip'], safe: true }, { pic: 'h9', ticks: 60, safe: true }] },
  /** Down to something that lies there, out to something that hangs, and pulling with his whole weight. */
  pick: { steps: [{ pic: 'h10', ticks: 11, cue: ['cloth'] }, { pic: 'h11', ticks: 10, free: true }] },
  grasp: { steps: [{ pic: 'h3', ticks: 6, cue: ['cloth'] }, { pic: 'h4', ticks: 12 }, { pic: 'h7', ticks: 10, free: true }] },
  /** A small thing in his hand, held up to a light. And down into a hole with it: one blow, and then another. */
  weighs: { steps: [{ pic: 'h7', ticks: 6, cue: ['cloth'] }, { pic: 'h3', ticks: 7 }, { pic: 'h4', ticks: 124 }, { pic: 'h3', ticks: 9, cue: ['cloth'] }] },
  drives: { steps: [{ pic: 'h11', ticks: 8 }, { pic: 'h10', ticks: 18, cue: ['cloth'] }, { pic: 'h11', ticks: 14, cue: ['effort'] }, { pic: 'h10', ticks: 14 }, { pic: 'h11', ticks: 15, cue: ['effort'] }, { pic: 'h10', ticks: 30 }, { pic: 'h11', ticks: 16, cue: ['cloth'] }, { pic: 'h7', ticks: 20 }] },
  /** With his knuckles on a wall: one press, one note (den.ts). And out of the water, over the edge of a hole in the floor. */
  rap: { steps: [{ pic: 'h3', ticks: 5, cue: ['cloth'], free: true }, { pic: 'h4', ticks: 16, free: true }] },
  /** An arm between somebody and what lies ahead. */
  stay: { steps: [{ pic: 'h7', ticks: 10, cue: ['cloth'] }, { pic: 'h4', ticks: 62 }, { pic: 'h7', ticks: 12 }] },
  /** Down over the edge of a stone, with somebody's hand in his. */
  catch: { loop: true, hum: 'breath', steps: [{ pic: 'h10', ticks: 200, cue: ['cloth'], safe: true }] },
  /** His hand on a shell, and somebody talks in it. */
  hark: { loop: true, hum: 'breath', steps: [{ pic: 'h4', ticks: 38, cue: ['cloth'] }, { pic: 'h3', ticks: 30 }] },
  climb: { steps: [{ pic: 'h10', ticks: 58, cue: ['wade', 'effort'] }, { pic: 'h11', ticks: 18, cue: ['step', 'cloth'] }] },
  dig: { loop: true, hum: 'breath', steps: [{ pic: 'h10', ticks: 26, cue: ['cloth'] }, { pic: 'h11', ticks: 12 }] },
  drag: { loop: true, hum: 'breath', steps: [{ pic: 'h5', ticks: 14, cue: ['cloth'] }, { pic: 'h6', ticks: 20 }, { pic: 'h5', ticks: 8 }] },
  touch: { steps: [{ pic: 'h10', ticks: 7, cue: ['land'], safe: true }, { pic: 'h11', ticks: 9, free: true, cue: ['cloth'] }] },
  thrown: { loop: true, steps: beats([24, 'F10-17', { cue: ['hurt'], safe: true }], [99, 'F18', { safe: true }]) },
  floor: {
    steps: beats([7, 'F19-22', { cue: ['fall'], shake: 3, safe: true }], [20, 'F23-31 F40', { safe: true }], [8, 'F52-58/2', { safe: true, cue: ['getup'] }], [8, 'F60-66/2', { safe: true }], [8, 'F68-72/2 F76', { safe: true, cue: ['effort'] }], [8, 'F80-86/2', { safe: true }]),
  },
  /** Only the story uses it: he hears her suffer and screams the whole church down. */
  howl: {
    steps: [
      ...film('r', [12, 18, 24, 26, 28], i => i < 25 ? 4 : 2, { 12: { cue: ['heavy'] } }),
      ...film('r', span(30, 56, 2), 3, { 30: { cue: ['scream', 'burst'], shake: 9, hit: { dmg: 10, from: -90, to: 90, depth: 60, push: 5, lift: 2.6, stop: 6, breaks: true } }, 42: { shake: 5 }, 50: { shake: 4 } }),
      ...film('r', [58, 60, 62, 64], 2),
    ].map(s => ({ ...s, safe: true })),
  },
  /* What his full bar lets loose, one move for each idea in ulti.ts. He never goes down in any of them. */
  /** He lifts the blade over his head and drives it into the street. The rest is not his doing. */
  hand: feat([
    ...film('s', [16, 18, 19, 20, 21, 22, 24, 26, 28], 2, { 16: { cue: ['cloth', 'suck'] }, 22: { cue: ['effort'] } }),
    ...film('s', [30, 32, 33, 34, 35, 36], i => i === 30 ? 8 : i === 36 ? 10 : 2, { ...DOWN, 36: { ...DOWN[36], cue: ['heavy', 'ground'], shake: 9 } }),
    ...film('s', [40, 44, 48, 44, 40, 44, 48, 44, 40, 44, 48, 44, 40, 44, 48, 44], 8), // he leans on it with all he has, only his coat moves
    ...film('s', [52, 56, 58, 59, 60, 61, 62, 63], i => i < 57 || i > 62 ? 4 : 2, { 56: { cue: ['cloth'] } }),
  ]),
  /** The blade goes back and he waits. Then he is on the other side of them, with his back turned, and still nothing has happened. */
  line: feat([
    ...film('s', [16, 18], 4, { 16: { cue: ['cloth', 'suck'] } }), { pic: 's19', ticks: 62, cue: ['guard'] }, { pic: 'd29', ticks: 4, gone: true, cue: ['dash'] },
    ...film('d', [44, 45, 46, 47, 48], 2, { 44: { cue: ['skid'], move: 7 }, 45: { move: 5 }, 46: { move: 3 }, 47: { move: 2 } }), ...film('d', [58, 61], 3, { 58: { cue: ['step'] } }),
    { pic: 'd64', ticks: 30 }, { pic: 'd67', ticks: 46, cue: ['glass'] }, { pic: 'd70', ticks: 14, cue: ['cloth'] },
  ]),
  /** Three slow, wide blows into empty air. What stands behind him lands them. */
  shade: feat([
    ...film('s', [16], 22, { 16: { cue: ['cloth', 'suck', 'deep'] } }),
    ...film('c', [11, 13, 14, 15, 16, 17, 20, 22, 24, 25, 26, 28, 30, 31, 32], i => i < 14 ? 3 : i < 16 ? 2 : i === 17 ? 5 : i > 31 ? 8 : 2, { 11: { cue: ['effort'] }, 13: { blade: [-44, -9, -8, -16] }, 14: { blade: [14, 6, 4, -12], cue: ['slash'] }, 15: { blade: [58, -20, 14, -26] }, 16: { blade: [44, -84, 15, -57] }, 17: { blade: [39, -84, 9, -60] }, 25: { cue: ['wide'] }, 30: { cue: ['thrust'] } }),
    ...film('s', [19, 21, 22, 26], i => i < 22 ? 3 : 4, { 19: { cue: ['effort'] } }),
    ...film('s', [30, 31, 32, 33, 34, 35, 36], i => i === 30 ? 15 : i === 36 ? 10 : 2, { ...DOWN, 31: { ...DOWN[31], cue: ['heavy'] } }),
    ...film('s', [48, 56, 58, 60, 62], i => i === 48 ? 26 : i === 62 ? 24 : 6, { 56: { cue: ['cloth'] } }),
  ]),
  /** Won from the bell: he lets it ring once through his own blade. */
  knell: {
    steps: [
      ...film('s', [18, 20, 22, 26, 28], i => i > 25 ? 5 : 3, { 18: { cue: ['cloth'] }, 22: { cue: ['effort'] } }),
      ...film('s', span(30, 36), i => i === 36 ? 15 : 1, { ...DOWN, 31: { ...DOWN[31], cue: ['heavy'] }, 36: { ...DOWN[36], cue: ['knell'], shake: 8 } }),
      ...film('s', [44, 52, 56, 58, 59, 60, 61, 62, 63], i => i < 57 ? 5 : 2, Object.fromEntries([56, 58, 59, 60, 61, 62, 63].map(i => [i, { free: true, ...(i === 58 ? { cue: ['cloth'] } : {}) }]))),
    ],
  },
  /** He is still on his feet when the sword falls out of his hand. Then he sinks down, and then forward. */
  dying: { steps: beats([12, 'Y9-15/2', { cue: ['hurt'] }], [12, 'Y17-25/2'], [22, 'Y27-39/2', { cue: ['sworddrop'] }], [14, 'Y43-51/2', { cue: ['cloth'] }], [12, 'Y53-65/4', { cue: ['body'] }], [9, 'Y69-75/2'], [8, 'Y77-83/2', { cue: ['body'] }], [52, 'Y97']) },
  wake: { steps: beats([13, 'F49 F52 F54 F58', { cue: ['getup'] }], [13, 'F60-66/2'], [13, 'F68-76/2', { cue: ['effort'] }], [13, 'F78-88/2', { cue: ['step'] }]) },
  ...shard, ...ember, ...deep, ...quills, ...flit, ...windward, ...anchor, ...father, takes: TAKES,
};

const SLAM: Hit = { dmg: 20, from: 42, to: 118, depth: 21, push: 5, lift: 3.6, stop: 10, shake: 9, breaks: true };
const SWEEP: Hit = { dmg: 14, from: -66, to: 116, depth: 30, up: 12, push: 5, lift: 2.8, stop: 7, shake: 5, breaks: true };
const slamTail: Step[] = [
  { pic: 'b17', ticks: 11, cue: ['bslam'], shake: 10, hit: SLAM },
  { pic: 'b18', ticks: 22 },
];
const giant: Record<string, Move> = {
  idle: { loop: true, steps: run('b2', 0, 7, 10, { 1: { cue: ['bchain'] } }) },
  walk: { loop: true, stride: 68, rest: [5, 13], steps: run('gw', 0, 15, 4, { 0: { cue: ['bstep'], shake: 2 }, 3: { cue: ['bdrag'] }, 8: { cue: ['bstep'], shake: 2 } }) },
  slam: {
    steps: [
      { pic: 'b28', ticks: 9, cue: ['bchain'] }, { pic: 'b29', ticks: 8 }, { pic: 'b210', ticks: 7 }, { pic: 'b211', ticks: 7, cue: ['bswing'] },
      { pic: 'b12', ticks: 7 }, { pic: 'b13', ticks: 13, cue: ['bstep'] }, { pic: 'b14', ticks: 7, move: 14 }, { pic: 'b15', ticks: 4, move: 8, cue: ['bswing'] },
      { pic: 'b16', ticks: 3, move: 6 }, ...slamTail, { pic: 'b11', ticks: 14, cue: ['bdrag'] }, { pic: 'b10', ticks: 12 },
    ],
  },
  /** Every further blow of a string: he heaves the clapper straight back up. */
  again: {
    steps: [
      { pic: 'b11', ticks: 7, cue: ['bchain'] }, { pic: 'b12', ticks: 7, cue: ['bswing'] }, { pic: 'b13', ticks: 8 }, { pic: 'b14', ticks: 6, move: 18 },
      { pic: 'b15', ticks: 4, move: 10, cue: ['bswing'] }, { pic: 'b16', ticks: 3, move: 6 }, ...slamTail, { pic: 'b11', ticks: 14, cue: ['bdrag'] }, { pic: 'b10', ticks: 12 },
    ],
  },
  sweep: {
    steps: [
      { pic: 'b36', ticks: 21, cue: ['bdrag'] }, { pic: 'b37', ticks: 9, cue: ['bchain'] },
      { pic: 'b38', ticks: 4, cue: ['bswing'], hit: { ...SWEEP, from: -66, to: 60 } }, { pic: 'b39', ticks: 5, hit: SWEEP }, { pic: 'b310', ticks: 5, hit: { ...SWEEP, from: 0, to: 80 } },
      { pic: 'b311', ticks: 20, cue: ['bslam'], shake: 6 }, { pic: 'b10', ticks: 14 },
    ],
  },
  toll: {
    steps: [
      { pic: 'b40', ticks: 15, cue: ['bchain'] }, { pic: 'b41', ticks: 14, cue: ['bswing'] },
      { pic: 'b42', ticks: 14, cue: ['toll'], shake: 6 }, { pic: 'b43', ticks: 16 },
    ],
  },
  hurt: { steps: [{ pic: 'b19', ticks: 13, cue: ['bhurt', 'bcrack'] }, { pic: 'b110', ticks: 40, move: -8 }, { pic: 'b111', ticks: 12, cue: ['bstep'] }] },
  dying: {
    steps: [
      { pic: 'b44', ticks: 26, cue: ['bcrack', 'bhurt'], safe: true, shake: 8 }, { pic: 'b45', ticks: 26, safe: true, cue: ['broar'] },
      { pic: 'b46', ticks: 22, safe: true, cue: ['bknees'], shake: 9 }, { pic: 'b47', ticks: 60, safe: true }, { pic: 'b48', ticks: 80, safe: true, cue: ['bchain'] },
      { pic: 'b49', ticks: 60, safe: true, cue: ['bcrack'] }, { pic: 'b410', ticks: 24, safe: true, cue: ['bknees'] }, { pic: 'b411', ticks: 120, safe: true },
    ],
  },
};

export const MOVES: Record<Who, Record<string, Move>> = { hero, pair, dad, girl, wife, boy, giant, mender, morrow, sevrin, veyra, child, twin, yoke, stoker, ram, diver, eel, angler, collector, searcher, fisher: { ...fisher, lurk: lurk('fs0') }, hound: { ...hound, lurk: lurk('hha6') }, mower: { ...mower, lurk: lurk('xb4') }, whaler, bearer, jailer, wretch, ladler, husk, shrike, warden, echo, lurer, listener };

/** Sounds of a moment rather than of a move (a landed blow, a parry that breaks). */
export const MOMENT_CUES = ['farcry', 'skewer', 'deeper', 'seachain', 'seabreath', 'seaair', 'seachoke', 'seagrab', 'seagate', 'seachoir', 'seaeyes', 'seaplunge', 'eelbite', 'cslam', 'clift', 'chaul', 'cpant', 'crelief', 'cband', 'cgate', 'cpour', 'flesh', 'bellhit', 'body', 'chainbreak', 'rip', 'wstone', 'daze', 'mtug', 'mcatch', 'mrip', 'wood', 'gcatch', 'grattle', 'grace', 'hcatch', 'sob', 'gwheel', 'burnt', 'lsplash', 'uclank', 'ecut', 'ehit', 'eend', 'eglow', 'vcount', 'vcatch', 'vcrack', 'gdrag', 'swim', 'anvil', 'quench', 'obell', 'ochain', 'oiron', 'ostorm', 'ocry', 'osob'];
