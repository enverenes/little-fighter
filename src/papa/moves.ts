// Every move of the story mode: which picture shows, for how many ticks (60 a second),
// when the blade can hit, and which sound plays on that exact picture.
// Rule from the owner: no move without its own sound (tests/papa.test.ts checks it).

import { diver, eel } from './breath';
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
}

/** Pictures that come from one filmed attack: `list` names them, everything else is given per picture. */
const film = (sheet: string, list: number[], ticks: number | ((i: number) => number), extra: Record<number, Partial<Step>> = {}): Step[] =>
  list.map(i => ({ pic: sheet + i, ticks: typeof ticks === 'number' ? ticks : ticks(i), ...extra[i] }));
const span = (from: number, to: number, by = 1): number[] => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

/** The whirl: the blade points forward on pictures 16.5, 25.5, 33, 40, 47 and backward halfway between. */
const TURNS: [number, number][] = [[16.5, 0], [21, .5], [25.5, 1], [29, 1.5], [33, 2], [37, 2.5], [40, 3], [43, 3.5], [47, 4]];
const spin = (i: number) => { for (let k = 1; k < TURNS.length; k++) if (i <= TURNS[k][0]) { const [a, u] = TURNS[k - 1], [b, v] = TURNS[k]; return u + (v - u) * (i - a) / (b - a); } return 4; };
/** Where the blade is while he brings it down from over his head. */
const DOWN: Record<number, Partial<Step>> = { 30: { blade: [-12, -87, 24, -64] }, 31: { blade: [-1, -93, 30, -61] }, 32: { blade: [18, -98, 32, -49] }, 33: { blade: [45, -82, 33, -33] }, 34: { blade: [72, -64, 31, -24] }, 35: { blade: [81, -19, 27, -16] }, 36: { blade: [78, -3, 24, -14] } };
const whirl = (from: number, to: number, ticks: (i: number) => number, extra: Record<number, Partial<Step>>) => film('w', span(from, to), ticks, extra).map((s, i) => ({ ...s, spin: spin(from + i) }));
/** Each pass of the blade is a new blow: hit on two pictures, nothing on the next. */
const passes = (list: number[], hit: Hit) => Object.fromEntries(list.flatMap(i => [[i, { hit }], [i + 1, { hit }]])) as Record<number, Partial<Step>>;
const join = (a: Record<number, Partial<Step>>, b: Record<number, Partial<Step>>) => { const o = { ...a }; for (const k in b) o[k] = { ...o[k], ...b[k] }; return o; };
const smash = (dmg: number, before = 1): Step[] => {
  const hit: Hit = { dmg, from: -6, to: 80, depth: 22, push: 5.5, lift: 3.6, stop: 11, shake: 7, breaks: true };
  return film('s', span(30, 36), before, {
    30: { blade: [-12, -87, 24, -64], move: 3 }, 31: { blade: [-1, -93, 30, -61], move: 5, cue: ['heavy'] }, 32: { blade: [18, -98, 32, -49], move: 5 }, 33: { blade: [45, -82, 33, -33], move: 5 },
    34: { blade: [72, -64, 31, -24], move: 4, hit }, 35: { blade: [81, -19, 27, -16], hit }, 36: { blade: [78, -3, 24, -14], ticks: 6, hit, cue: ['ground'], shake: 6 },
  });
};

/** Over his own head, forwards, with the sword up at the end of it. */
const OVER = film('a', [...span(26, 42), 44, 46, 48, 50], i => i > 42 ? 2 : 1, {
  26: { cue: ['effort', 'flip'], blade: [-29, -78, -6, -55] }, 27: { blade: [-54, -61, -15, -50] }, 28: { blade: [-69, -37, -24, -41] }, 29: { blade: [-68, -22, -24, -34] }, 30: { blade: [-63, -10, -21, -25] }, 31: { blade: [-56, -2, -15, -18] },
  32: { blade: [-45, 4, -9, -15] }, 33: { blade: [-28, 12, -5, -8] }, 34: { blade: [-8, 16, -2, -4] }, 35: { blade: [16, 13, 4, -4] }, 36: { blade: [34, 6, 10, -10] }, 37: { blade: [46, -8, 18, -16] }, 38: { blade: [50, -20, 24, -24] },
  39: { blade: [50, -34, 28, -32] }, 40: { blade: [48, -50, 28, -40] }, 41: { blade: [42, -60, 26, -44] }, 42: { blade: [32, -68, 22, -48] }, 44: { blade: [6, -76, 14, -54] }, 50: { cue: ['heavy'] },
});
const feat = (steps: Step[]): Move => ({ steps: steps.map((s, i) => ({ ...s, safe: true, ...(i === steps.length - 1 ? { free: true } : {}) })) });

const hero: Record<string, Move> = {
  /** He stands low, the sword behind him, and breathes. */
  idle: { loop: true, hum: 'breath', steps: [0, 1, 2, 3, 3, 2, 1].map((i, k) => ({ pic: 'fi' + i, ticks: [16, 8, 8, 12, 8, 8, 8][k], ...(k ? {} : { cue: ['cloth'] }) })) },
  walk: { loop: true, hum: 'drag', stride: 42, steps: film('fw', span(0, 9), i => [4, 4.5, 2, 4.2, 3.9][i % 5], { 0: { cue: ['step'] }, 5: { cue: ['step'] } }) },
  /** Eleven drawings for each leg: he lands on 9 and on 20 and is in the air from 6 to 8 and from 17 to 19. */
  run: { loop: true, stride: 102, steps: film('fr', span(0, 21), i => [.8, .8, 1.6, 2.2, 1.7, 1.5, 1.5, 2.5, 2.5, 2.2, 2.6][i % 11], { 4: { cue: ['cloth'] }, 9: { cue: ['runstep'] }, 15: { cue: ['cloth'] }, 20: { cue: ['runstep'] } }) },
  cut1: {
    steps: film('fc', span(0, 10), 2, {
      0: { ticks: 3, cue: ['effort'] }, 1: { ticks: 3, blade: [-42, -31, -27, -40] },
      2: { ticks: 1, move: 4, blade: [55, -46, 38, -40], cue: ['slash'], hit: { dmg: 8, from: -4, to: 62, depth: 17, push: 2.2, stop: 5, shake: 2 } },
      3: { ticks: 1, move: 4, blade: [62, -22, 43, -23], hit: { dmg: 8, from: -4, to: 62, depth: 17, push: 2.2, stop: 5, shake: 2 } },
      4: { move: 3, blade: [54, -4, 42, -9], hit: { dmg: 8, from: -4, to: 62, depth: 17, push: 2.2, stop: 5, shake: 2 } },
      5: { ticks: 2 }, 6: { ticks: 3, free: true }, 7: { ticks: 5, free: true }, 8: { ticks: 3, free: true, cue: ['cloth'] }, 9: { ticks: 3, free: true }, 10: { ticks: 3, free: true },
    }),
  },
  /** Low down with the sword behind him, and then all of him goes into the point of it. */
  cut2: {
    steps: ([[8, 2], [7, 4, { cue: ['wide'] }], [6, 2], [3, 1, { move: 4 }], [3, 1, { move: 9 }], [3, 2, { move: 10, cue: ['thrust'], hit: { dmg: 10, from: 0, to: 84, depth: 18, push: 2.6, stop: 6, shake: 3 } }],
      [3, 2, { move: 4, hit: { dmg: 10, from: 0, to: 84, depth: 18, push: 2.6, stop: 6, shake: 3 } }], [3, 4], [4, 3, { free: true }], [5, 5, { free: true }], [6, 3, { free: true }], [8, 3, { free: true }], [9, 3, { free: true, cue: ['cloth'] }], [10, 2, { free: true }]] as [number, number, Partial<Step>?][]).map(([i, ticks, more]) => ({ pic: 'fc' + i, ticks, ...more })),
  },
  cut3: {
    steps: [
      ...film('w', [14, 15], 2, { 14: { cue: ['effort', 'whirl'] } }),
      ...whirl(16, 33, i => i > 24 && i % 2 ? 1 : 2, join(passes([16, 20, 25, 28, 32], { dmg: 5, from: -62, to: 66, depth: 26, push: 1.4, stop: 3, shake: 2 }), Object.fromEntries(span(16, 33).map(i => [i, { move: 1.2 }])))),
      ...film('w', span(47, 52), 2, { 47: { free: true, ticks: 3 }, 48: { free: true }, 49: { free: true, cue: ['cloth'] }, 50: { free: true }, 51: { free: true, cue: ['step'] }, 52: { free: true } }),
    ],
  },
  slam: {
    steps: [
      ...film('s', [16, 18, 19, 20, 21, 22, 24, 26, 28, 29], i => i > 28 ? 4 : i > 22 ? 3 : 2, { 16: { cue: ['cloth'] }, 24: { cue: ['effort'] } }),
      ...smash(28),
      ...film('s', [40, 44, 48, 52, 56, 58, 59, 60, 61, 62, 63], i => i < 50 ? 5 : i < 58 ? 4 : 2, { 52: { free: true }, 56: { free: true }, 58: { free: true, cue: ['cloth'] }, 59: { free: true }, 60: { free: true }, 61: { free: true }, 62: { free: true }, 63: { free: true } }),
    ],
  },
  /** Out of a roll: he runs through them with two turns of the blade and comes up standing. */
  dash: {
    steps: film('d', [...span(25, 32), 35, 36, ...span(39, 48), 58, 61, 64], i => i > 50 ? 3 : i === 32 || i === 35 || i === 36 || i === 40 ? 4 : 2, join(join(join(
      Object.fromEntries(([[27, .4], [28, .6], [29, .8], [30, 1], [31, 1.08], [32, 1.16], [35, 1.55], [36, 2.1], [39, 2.6], [40, 3], [41, 3.1]] as const).map(([i, u]) => [i, { spin: u }])),
      { ...passes([30], { dmg: 9, from: -24, to: 84, depth: 22, push: 3, stop: 5, shake: 3 }), ...passes([36, 40], { dmg: 9, from: -74, to: 84, depth: 22, push: 3, stop: 5, shake: 3 }) }),
      Object.fromEntries([...span(26, 45).map(i => [i, { move: 6.4 }] as const), [46, { move: 5, free: true }], [47, { move: 4, free: true }], [48, { move: 3, free: true }], [58, { move: 2, free: true }], [61, { free: true }], [64, { free: true }]])),
      { 25: { cue: ['dash'] }, 29: { cue: ['effort'] }, 36: { cue: ['runstep'] }, 46: { cue: ['step'] }, 58: { cue: ['cloth'] } })),
  },
  crouch: { steps: [{ pic: 'fc7', ticks: 4, cue: ['effort', 'jump'] }] },
  rise: { loop: true, steps: [{ pic: 'fr6', ticks: 9, cue: ['cloth'] }, { pic: 'fr7', ticks: 99 }] },
  float: { loop: true, steps: [{ pic: 'fr8', ticks: 99, cue: ['cloth'] }] },
  drop: { loop: true, steps: [{ pic: 'fr18', ticks: 99, cue: ['cloth'] }] },
  land: { steps: [{ pic: 'fc7', ticks: 6, cue: ['land'], free: true }] },
  /** A full somersault first, then the blade goes up and he drops with it. */
  dive: { steps: OVER },
  plunge: { loop: true, steps: [{ pic: 'air2', ticks: 99, cue: ['wide'], move: 0, hit: { dmg: 10, from: -8, to: 54, depth: 20, up: 70, push: 3.4, stop: 8, shake: 4, breaks: true } }] },
  crash: {
    steps: [
      { pic: 'air3', ticks: 7, cue: ['ground'], shake: 5, hit: { dmg: 19, from: -8, to: 58, depth: 24, push: 4.4, lift: 2.8, stop: 9, shake: 5, breaks: true } },
      ...film('s', [48, 52, 56, 58, 59, 60, 61, 62, 63], i => i < 57 ? 4 : 2, Object.fromEntries([56, 58, 59, 60, 61, 62, 63].map(i => [i, { free: true, ...(i === 58 ? { cue: ['cloth'] } : {}) }]))),
    ],
  },
  /* onto whoever staggers: mount.ts says where he is and when each of these begins */
  mount: { steps: [{ pic: 'jump0', ticks: 4, cue: ['jump'] }, ...OVER.slice(0, 19).map(s => ({ pic: s.pic, ticks: 1, cue: s.cue })), { pic: 't0', ticks: 9, cue: ['cloth'] }, { pic: 't1', ticks: 99, cue: ['wide'] }].map(s => ({ ...s, safe: true })) },
  pierce: { steps: [{ pic: 't2', ticks: 10, cue: ['cloth'], safe: true }, { pic: 't3', ticks: 99, safe: true }] },
  deeper: { steps: [{ pic: 't4', ticks: 6, cue: ['effort'], safe: true }, { pic: 't3', ticks: 99, safe: true }] },
  wrest: { steps: [{ pic: 't5', ticks: 10, cue: ['effort', 'wrench'] }, { pic: 't5', ticks: 1, blade: [5, 2, 5, -28] as const }, { pic: 't6', ticks: 1, blade: [44, -30, 14, -38] as const }, { pic: 't6', ticks: 1, blade: [30, -98, 8, -62] as const }, { pic: 't6', ticks: 1, blade: [-14, -106, -7, -62] as const }, { pic: 't6', ticks: 99, blade: [-43, -31, -13, -54] as const }].map(s => ({ ...s, safe: true })) as Step[] },
  vault: { steps: [{ pic: 't7', ticks: 7, cue: ['flip', 'cloth'], safe: true }, { pic: 't8', ticks: 7, safe: true }, { pic: 't9', ticks: 99, safe: true }] },
  alight: { steps: [{ pic: 't10', ticks: 9, cue: ['land'], safe: true }, { pic: 't11', ticks: 9, cue: ['cloth'], free: true }] },
  roll: {
    steps: [
      { pic: 'roll0', ticks: 3, move: 9, cue: ['roll'], safe: true },
      { pic: 'roll1', ticks: 4, move: 19, safe: true },
      { pic: 'roll2', ticks: 4, move: 21, safe: true },
      { pic: 'roll3', ticks: 4, move: 19, safe: true },
      { pic: 'roll4', ticks: 4, move: 9, safe: true, cue: ['step'] },
      { pic: 'roll5', ticks: 5, move: 3, free: true },
    ],
  },
  guard: { steps: [{ pic: 'roll6', ticks: 3, cue: ['guard'] }] },
  hold: { loop: true, hum: 'breath', steps: [{ pic: 'roll7', ticks: 60 }] },
  block: { steps: [{ pic: 'roll8', ticks: 9, cue: ['block'], move: -8 }, { pic: 'roll7', ticks: 6, free: true, cue: ['cloth'] }] },
  hurt: { steps: [{ pic: 'roll9', ticks: 6, cue: ['hurt'], move: -8 }, { pic: 'roll10', ticks: 7, move: -5 }, { pic: 'roll11', ticks: 8, free: true, cue: ['step'] }] },
  /** A net has closed around him. He stays on his feet and tears at it. */
  caught: { loop: true, steps: [{ pic: 'roll9', ticks: 9, cue: ['cloth'] }, { pic: 'roll10', ticks: 12 }, { pic: 'roll11', ticks: 10 }, { pic: 'roll10', ticks: 12 }] },
  /** Arms around his legs: he can't take a step and has to shake them off. */
  gripped: { loop: true, steps: [{ pic: 'roll10', ticks: 11, cue: ['cloth'] }, { pic: 'roll9', ticks: 9 }, { pic: 'roll10', ticks: 11 }, { pic: 'roll11', ticks: 12, cue: ['step'] }] },
  /** An iron hook in his coat takes him along, heels in the stones. */
  dragged: { loop: true, steps: [{ pic: 'roll9', ticks: 12, cue: ['skid'] }, { pic: 'roll10', ticks: 12 }] },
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
  thrown: { loop: true, steps: [{ pic: 'jump5', ticks: 99, cue: ['hurt'], safe: true }] },
  floor: {
    steps: [
      { pic: 'jump6', ticks: 7, cue: ['fall'], shake: 3, safe: true },
      { pic: 'jump7', ticks: 20, safe: true },
      { pic: 'jump8', ticks: 8, safe: true, cue: ['getup'] },
      { pic: 'jump9', ticks: 8, safe: true },
      { pic: 'jump10', ticks: 8, safe: true, cue: ['effort'] },
      { pic: 'jump11', ticks: 8, safe: true },
    ],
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
  dying: {
    steps: [
      { pic: 'air6', ticks: 12, cue: ['hurt'] }, { pic: 'air7', ticks: 12, cue: ['body'] }, { pic: 'air8', ticks: 22, cue: ['sworddrop'] },
      { pic: 'air9', ticks: 26, cue: ['cloth'] }, { pic: 'air10', ticks: 9, cue: ['body'] }, { pic: 'air11', ticks: 60 },
    ],
  },
  wake: { steps: run('jump', 8, 11, 13, { 8: { cue: ['getup'] }, 10: { cue: ['effort'] }, 11: { cue: ['step'] } }) },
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
