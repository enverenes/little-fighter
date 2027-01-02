// Every move of the story mode: which picture shows, for how many ticks (60 a second),
// when the blade can hit, and which sound plays on that exact picture.
// Rule from the owner: no move without its own sound (tests/papa.test.ts checks it).

import { taught } from './taught';
import { diver, eel } from './breath';
import { BREATHES, beats, cels, round, safe, swings } from './cels';
import { child, father, man } from './child';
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
import { quills, windward } from './quill';
import { sevrin } from './sevrin';
import { ram } from './hammer';
import { crowned } from './scythe';
import { lurk, mower, searcher } from './straw';
import { stoker } from './stoker';
import { anchor, echo, lurer } from './tide';
import { twin } from './twin';
import { veyra } from './veyra';
import { dips } from './dips';
import { bonds } from './bonds';
import { aloft } from './slash';
import { kneels } from './kneels';
import { deep, ember, flit, shard } from './won';
import { yoke } from './yoke';

export type Who = 'hero' | 'pair' | 'dad' | 'girl' | 'wife' | 'boy' | 'giant' | 'mender' | 'morrow' | 'sevrin' | 'veyra' | 'child' | 'twin' | 'yoke' | 'stoker' | 'ram' | 'diver' | 'eel' | 'angler' | 'collector' | 'searcher' | 'man' | 'crowned' | Small;
/** The drowned that come in numbers. */
export type Small = 'fisher' | 'hound' | 'whaler' | 'bearer' | 'jailer' | 'wretch' | 'ladler' | 'husk' | 'shrike' | 'warden' | 'echo' | 'lurer' | 'listener' | 'mower';
const TALL = new Set<Who>(['hero', 'pair', 'dad', 'girl', 'wife', 'boy', 'giant', 'mender', 'morrow', 'sevrin', 'veyra', 'child', 'twin', 'yoke', 'stoker', 'ram', 'diver', 'eel', 'angler', 'collector', 'searcher', 'man', 'crowned']);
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
  /** He is not to be seen at all. */
  gone?: boolean;
  /** Where one beat of a move has several drawings: which beat this one belongs to. */
  beat?: number;
  /** Borrowed from a blow, but it is none: no light around him, or only the fire on his blade. */
  light?: 'none' | 'blade';
  /** What else happens when this drawing comes, apart from its sound (world.ts, `acts`; the last two: mount.ts). */
  act?: 'swings' | 'lends' | 'throws' | 'burns' | 'appears' | 'looses' | 'cuts' | 'tears' | 'tolls' | 'kneels';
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
  /** Which step its later rounds begin with: what comes before it is only seen once. */
  later?: number;
  /** Whoever crawls comes on in heaves: so many units with the first tick of each step. The hand that holds on stays where it is, and the eye sees them there and nowhere else. */
  heaves?: readonly number[];
}

/** What his full bar lets loose: nobody can touch him, and with its last beat he is free again. */
const feat = (steps: Step[]): Move => ({ steps: steps.map(s => ({ ...s, safe: true, ...(s.beat === steps[steps.length - 1].beat ? { free: true } : {}) })) });

/** What each of his blows does, and how far its light reaches. */
const SLASH: Hit = { dmg: 9, from: -4, to: 56, depth: 17, push: 2.2, stop: 5, shake: 2 }, FALLING: Hit = { dmg: 10, from: -4, to: 54, depth: 18, push: 2.6, stop: 6, shake: 3 }, ROUND: Hit = { dmg: 10, from: -76, to: 68, depth: 26, push: 2.6, stop: 5, shake: 3 };
/** It throws them up. */
const UPWARD: Hit = { dmg: 10, from: -12, to: 58, depth: 19, up: 96, push: .5, lift: 6.6, stop: 6, shake: 3 };
const DOWN: Hit = { dmg: 17, from: -50, to: 58, depth: 24, push: 4.4, lift: 2.8, stop: 9, shake: 5, breaks: true }, CRUSH: Hit = { dmg: 28, from: -6, to: 72, depth: 22, push: 5.5, lift: 3.6, stop: 11, shake: 7, breaks: true }, FELL: Hit = { ...CRUSH, dmg: 20 }, PIERCE: Hit = { ...FELL, from: -4, to: 88, depth: 16, lift: 2.4, stop: 10 },
  /** The great arc at the end of his run: it begins behind him and ends in the ground before him. */
  OVER: Hit = { dmg: 27, from: -86, to: 72, depth: 22, push: 3.4, stop: 8, shake: 5 };

const hero: Record<string, Move> = {
  /** He stands upright and breathes. For how long he keeps the sword ready after a blow only the eye knows (flow.ts). */
  idle: { loop: true, hum: 'breath', steps: [...BREATHES] },
  /** Upright, the point of the sword close to the ground. The first steps out of his stance are in flow.ts. A foot lands on 3 and on 19. */
  walk: { loop: true, hum: 'drag', stride: 52, first: 24, steps: round('Wu25-56', 1, { 3: { cue: ['step'] }, 19: { cue: ['step'] } }) },
  /** Fifteen drawings for each leg: a foot lands on 0 and on 15. */
  run: { loop: true, stride: 119, steps: round('Ru23-52', 1, { 0: { cue: ['runstep'] }, 7: { cue: ['cloth'] }, 15: { cue: ['runstep'] }, 22: { cue: ['cloth'] } }) },
  /* His blows. Their light is drawn apart from him (strokes.ts): it stays in the air where he has struck, and he goes on.
     Four of them in a row go like a slow drum: they land on 7, 26, 44 and 70 if nobody is in the way, so that each of them has its weight, and every sound is loudest when its blow lands, so it begins before it. */
  /** From the ground up into the air, all the way over his head. There the sword stays, in case there is a second one. */
  cut1: {
    steps: beats([4, 'C9-10', { cue: ['effort'] }], [2, 'C11'], [1, 'C12', { move: 5, cue: ['slash'] }], [2, 'C13-14', { move: 6, hit: SLASH }], [5, 'C15-17', { move: 4, hit: SLASH }], [4, 'C18-20'],
      [2, 'E2-4/2', { free: true }], [5, 'E6-12/2', { free: true, cue: ['cloth'] }], [6, 'E14-22/2', { free: true }]),
  },
  /** And from up there down into the stones in front of him. */
  cut2: {
    steps: beats([4, 'C25-28', { move: 3 }], [3, 'C29-31', { move: 4, cue: ['wide'] }], [1, 'C32', { move: 9 }], [2, 'C33', { move: 9, hit: FALLING, cue: ['bites'] }], [3, 'C34', { move: 5, hit: FALLING }], [2, 'C35-36', { move: 3 }], [3, 'C37-39', { move: 2 }],
      [3, 'C40-42', { free: true }], [4, 'C43-45 L2', { free: true, cue: ['cloth'] }], [6, 'L3-13/2', { free: true }]),
  },
  /** Once round, the blade as far out as his arms are long: it meets whoever is in front of him, and then whoever is behind him. */
  cut3: {
    steps: beats([3, 'C44-45', { move: 1 }], [5, 'C47-49', { move: 4, cue: ['round'] }], [2, 'C51-52', { move: 5, hit: ROUND }], [4, 'C53-56', { move: 8, hit: ROUND }], [4, 'C57-58 C66-67', { move: 5 }], [1, 'C68', { cue: ['step'] }],
      [3, 'C69-71', { free: true }], [5, 'C72-76', { free: true, cue: ['cloth'] }], [6, 'C77-82', { free: true }]),
  },
  /** Out of the turn over his shoulder, and all of him goes into it. */
  cut4: {
    steps: beats([4, 'H7-13/2'], [3, 'H15-19/2'], [3, 'H22-28/3', { cue: ['heavy'] }], [3, 'H33 H37 H42', { cue: ['effort'] }], [2, 'G7-8', { move: 12 }], [2, 'G9-10', { move: 7, hit: FELL, cue: ['ground'], shake: 6 }], [6, 'G11-13', { hit: FELL }], [5, 'G14-16/2'], [5, 'G18-20/2'],
      [4, 'G22-28/2', { free: true }], [4, 'G30-36/2', { free: true, cue: ['cloth'] }], [8, 'G38-52/2', { free: true }]),
  },
  /** Where there are no stones before him for that one: he draws the sword back beside him, and thrusts it out over the edge (bounds.ts). */
  cut5: {
    steps: beats([8, 'D22-29', { cue: ['effort'] }], [3, 'D29', { cue: ['thrust'] }], [1, 'D30', { move: 5 }], [2, 'D72', { move: 5, hit: PIERCE }], [5, 'D73-77', { hit: PIERCE }], [9, 'D78-86'],
      [5, 'D87-91', { free: true }], [6, 'D92-97', { free: true, cue: ['cloth'] }]),
  },
  /** He looks up, and the blade comes out of the ground before him and up over his head. Whoever is no heavier than he is goes along with it, and he can leap after them (slash.ts). Only where the ground has heights. */
  cut6: { steps: beats([3, 'Xd1', { cue: ['effort'] }], [3, 'Xd2', { move: 4, cue: ['slash'] }], [1, 'Xd3', { move: 5 }], [2, 'Xd4', { move: 5, hit: UPWARD }], [4, 'Xd5-7', { move: 2, hit: UPWARD }], [4, 'Xd8-10'], [5, 'Xd11-12', { free: true }], [8, 'Xd13-16', { free: true, cue: ['cloth'] }]) },
  /** He takes it back over his shoulder, and it catches light on the way. Then all of him goes into it. Out of the first blow the sword is up there already (world.ts). */
  slam: {
    steps: beats([4, 'H5-7/2', { cue: ['cloth'] }], [3, 'H9-11'], [3, 'H12-14'], [3, 'H15-17'], [3, 'H18-22/2', { cue: ['yspark'] }], [3, 'H25-31/3', { cue: ['effort'] }], [3, 'H34-40/3'], [3, 'H42-46/2', { cue: ['heavy'] }],
      [4, 'G7-8', { move: 16 }], [3, 'G9-10', { move: 6, hit: CRUSH, cue: ['ground'], shake: 6 }], [6, 'G11-13', { hit: CRUSH }], [5, 'G14-16/2'], [5, 'G18-20/2'], [4, 'G22-24/2'],
      [6, 'G28-36/4', { free: true }], [5, 'G40-44/4', { free: true, cue: ['cloth'] }], [4, 'G48-52/4', { free: true }]),
  },
  /** Out of a roll: he runs, the sword trailing behind him, slams his front boot down, turns his back on them, and the blade comes over in one great arc. Then he slides on. */
  dash: {
    steps: beats([2, 'K25 K29', { move: 10, cue: ['rush'] }], [2, 'Rc1-2', { move: 25 }], [5, 'Rc3-7', { move: 66, cue: ['runstep'] }], [1, 'Rc10', { move: 13 }],
      [1, 'Rc11', { move: 11, cue: ['land', 'heavy'] }], [3, 'Rc13 Rc15 Rc18', { move: 21, cue: ['effort'] }], [2, 'Rc19-20', { move: 22 }],
      [2, 'Rc21-22', { move: 12, hit: OVER, cue: ['ground'], shake: 6 }], [4, 'Rc23-26', { move: 20, hit: OVER }], [6, 'Rc27-31/2 Rc34-40/3', { move: 14, cue: ['skid'] }], [4, 'Rc43-46', { move: 4, free: true, cue: ['cloth'] }],
      [10, 'Rc48-56/2', { free: true }]),
  },
  crouch: { steps: beats([4, 'J5-13/4 J15', { cue: ['effort', 'jump'] }]) },
  rise: { loop: true, steps: beats([9, 'J16-19', { cue: ['cloth'] }], [12, 'J20-24/2 J26-30/2'], [99, 'J32']) },
  /** Once more, out of the air: he kicks off, over himself as a ball in his cloak, and opens again. */
  eddy: { loop: true, steps: beats([2, 'J17', { cue: ['eddy', 'effort'] }], [2, 'O16'], [4, 'O19 O25'], [9, 'O28 O31 O32 O34'], [3, 'J28'], [99, 'J32', { free: true }]) },
  float: { loop: true, steps: beats([10, 'J32-40/2', { cue: ['cloth'] }], [99, 'J42']) },
  drop: { loop: true, steps: beats([14, 'J42-48/2 J50-52', { cue: ['cloth'] }], [4, 'J53'], [99, 'J54']) },
  land: { steps: beats([6, 'J57-61/2', { cue: ['land'], free: true }]) },
  /** The blade goes up over his head and draws one ring of light around him, he turns the point down, and he drops with it. */
  dive: { steps: beats([4, 'A1-3/2', { cue: ['effort', 'cloth'] }], [3, 'A6-10/2'], [3, 'A12-14', { cue: ['yspark'] }], [3, 'A16-20/2'], [3, 'A22-24/2 A25'], [3, 'P11-13'], [3, 'P14-16'], [3, 'P17-19', { cue: ['heavy'] }]) },
  plunge: { loop: true, steps: [0, 1, 2].flatMap(k => round('P38-49', 3, k ? {} : { 0: { cue: ['wide'] } })).map(s => ({ ...s, move: 0, hit: { dmg: 10, from: -8, to: 54, depth: 20, up: 70, push: 3.4, stop: 8, shake: 4, breaks: true } })) },
  crash: {
    steps: beats([7, 'A41-42', { cue: ['ground'], shake: 5, hit: { dmg: 19, from: -50, to: 58, depth: 24, push: 4.4, lift: 2.8, stop: 9, shake: 5, breaks: true } }],
      [4, 'A44-46/2'], [4, 'A48-51/3'], [4, 'A54-57/3', { free: true }], [5, 'A60-64/2', { free: true }], [5, 'A67-71/2', { free: true, cue: ['cloth'] }], [3, 'A74-77/3', { free: true }]),
  },
  /* onto whoever staggers: mount.ts says where he is and when each of these begins */
  mount: { steps: safe(beats([4, 'J13 J15', { cue: ['jump'] }], [19, 'J16-28/2 A1-25/3', { cue: ['effort', 'flip'] }], [9, 'P11-19', { cue: ['cloth'] }], [8, 'P38-41', { cue: ['wide'] }], [99, 'P42'])) },
  pierce: { steps: safe(beats([3, 'A60', { cue: ['cloth'], light: 'none' }], [25, 'A61-72 A74 A76', { light: 'none' }], [99, 'A79', { light: 'none' }])) },
  /** The blade comes all the way out, over his head, and with both hands down again. */
  deeper: { steps: safe(beats([6, 'A80 A83', { cue: ['effort'], light: 'none' }], [27, 'A60-64 A66-72 A74 A76', { light: 'none', act: 'cuts' }], [99, 'A79', { light: 'none' }])) },
  /** Out of it again, with everything that comes along. */
  wrest: { steps: safe(beats([11, 'A80 A83 A80 A83', { cue: ['effort', 'wrench'], light: 'none' }], [6, 'C13-16', { act: 'tears' }], [99, 'C17'])) },
  vault: { steps: safe(beats([7, 'O34-28/2', { cue: ['flip', 'cloth'] }], [7, 'O26-20/2'], [12, 'J42-52/2'], [99, 'J54'])) },
  alight: { steps: beats([9, 'J57-61', { cue: ['land'], safe: true }], [9, 'J62-70/2', { cue: ['cloth'], free: true }]) },
  roll: {
    steps: beats([3, 'O8 O11 O13', { move: 9, cue: ['roll'], safe: true }], [4, 'O16-19/3', { move: 19, safe: true }], [4, 'O22-25/3', { move: 21, safe: true }], [4, 'Xq1-2', { move: 19, safe: true }], [4, 'Xq3-4', { move: 9, safe: true, cue: ['step'] }], [5, 'Xq5-7', { move: 3 }], [6, 'Xq8-11', { free: true }]),
  },
  guard: { steps: beats([3, 'U4 U6 U7', { cue: ['guard'] }]) },
  hold: { loop: true, hum: 'breath', steps: round('U17-35/2', 6) },
  /** Nothing came, or not in time: the blade sinks, and for as long as it does he has nothing before him. */
  lowers: { steps: beats([14, 'U86-91', { cue: ['cloth'] }], [9, 'U92-96', { free: true }]) },
  block: { steps: beats([9, 'U42-50', { cue: ['block'], move: -8 }], [6, 'U53-57/2', { free: true, cue: ['cloth'] }]) },
  hurt: { steps: beats([6, 'T10-14/2', { cue: ['hurt'], move: -8 }], [7, 'T16-20/2', { move: -5 }], [8, 'T22 T25 T28', { free: true, cue: ['step'] }]) },
  /** A net has closed around him. He stays on his feet and tears at it. */
  caught: { loop: true, steps: beats([9, 'T10-13/3', { cue: ['cloth'] }], [12, 'T16-19/3'], [10, 'T22-25/3'], [12, 'T19 T16']) },
  /** Arms around his legs: he can't take a step and has to shake them off. */
  gripped: { loop: true, steps: beats([11, 'T19-22/3', { cue: ['cloth'] }], [9, 'T16 T13'], [11, 'T16-19/3'], [12, 'T22-25/3', { cue: ['step'] }]) },
  /** An iron hook in his coat takes him along, heels in the stones. */
  dragged: { loop: true, steps: beats([12, 'T12-15/3', { cue: ['skid'] }], [12, 'T18 T15']) },
  /* won from Morrow: his chain (chain.ts). What is small comes to him, and he flies to what is not. */
  toss: { steps: beats([3, 'Ch6-10/2', { cue: ['cloth'] }], [4, 'Ch12-15', { cue: ['effort'] }], [4, 'Ch16-19'], [3, 'Ch20-22', { cue: ['hchain'], act: 'throws' }]) },
  reach: { loop: true, steps: beats([32, 'Ch23-38', { cue: ['cloth'] }], [42, 'Ch37-24']) },
  reel: { loop: true, steps: beats([5, 'Ch48 Ch50-51', { cue: ['hpull'] }], [18, 'Ch53-70']) },
  ride: { loop: true, steps: safe(beats([1, 'Ch82', { cue: ['hpull', 'flip'] }], [8, 'Ch83-84'], [39, 'Ch85-97'], [60, 'Ch97'])) },
  /** Down to something that lies there, out to something that hangs, and pulling with his whole weight. */
  pick: { steps: beats([15, 'Ha4-20/2', { cue: ['cloth'] }], [13, 'Ha21-27'], [8, 'Ha28-34/2', { free: true, cue: ['cloth'] }]) },
  grasp: { steps: beats([6, 'Ha76-80/2', { cue: ['cloth'] }], [12, 'Ha82-93'], [10, 'Ha94-97', { free: true }]) },
  /** A small thing in his hand, held up to a light. And down into a hole with it: one blow, and then another. */
  weighs: { steps: beats([6, 'Ha56-60/2', { cue: ['cloth'] }], [7, 'Ha64-74/3'], [124, 'Ha76-97'], [9, 'Ha79-75', { cue: ['cloth'] }]) },
  drives: {
    steps: beats([8, 'Ha4-10/2'], [18, 'Ha12-28/2', { cue: ['cloth'] }], [14, 'Ha38-46/2', { cue: ['effort'] }], [14, 'Ha42 Ha38 Ha30-34/2'], [15, 'Ha38-46/2', { cue: ['effort'] }], [30, 'Ha42 Ha38 Ha30-37'], [16, 'Ha38-48/2', { cue: ['cloth'] }], [20, 'Ha50-58/2']),
  },
  /** With his knuckles on a wall: one press, one note (den.ts). And out of the water, over the edge of a hole in the floor. */
  /** An arm between somebody and what lies ahead. */
  stay: { steps: beats([10, 'Ha75-79', { cue: ['cloth'] }], [62, 'Ha80-97'], [12, 'Ha79-75']) },
  /** Down over the edge of a stone, with somebody's hand in his. */
  catch: swings('Ha23-36', 8, 'cloth', { hum: 'breath' }, { safe: true }),
  /** His hand on a shell, and somebody talks in it. */
  hark: swings('Ha88-97', 4, 'cloth', { hum: 'breath' }),
  /** By one hand on an edge (land.ts): he catches it and swings against the wall and off it again, hangs there until he is told, and goes over it around that hand (as long as GRIP.pulls). Then he only gets up. */
  /** What he stands on goes down with him: his feet wide apart, low, one hand out. */
  braces: { loop: true, first: 4, steps: beats([6, 'Wu19', { cue: ['cloth'], free: true }], [6, 'Wu13 Wu7 Si9', { free: true }], [7, 'Si13-23/2', { free: true }], [7, 'Si21-15/2', { free: true }]) },
  clings: { steps: beats([2, 'Lg1', { cue: ['cloth', 'pebble'] }], [6, 'Lg2-4'], [3, 'Lg5', { cue: ['step', 'pebble'] }], [3, 'Lg6'], [4, 'Lg7'], [20, 'Lg8']) },
  hang: { loop: true, hum: 'breath', steps: beats([64, 'Lg9-16']) },
  /** The edge is no higher than he is: both hands on it and up, without hanging there first. He comes in wherever his boots are just then (land.ts). */
  // from a leap with his chest at the edge, and with his knees at it: he reaches for it, and is already on his way up
  scales1: { steps: beats([8, 'Ln5-8', { cue: ['effort'] }], [6, 'Lm9-11', { cue: ['cloth'] }], [6, 'Lm12-15'], [4, 'Lq16-17', { cue: ['step'] }], [12, 'Lq18-24', { free: true, cue: ['cloth'] }]) },
  scales2: { steps: beats([8, 'Ln1-4', { cue: ['effort'] }], [5, 'Lm13-15', { cue: ['cloth'] }], [4, 'Lq16-17', { cue: ['step'] }], [12, 'Lq18-24', { free: true, cue: ['cloth'] }]) },
  scales: { steps: beats([4, 'Lm4-5', { cue: ['effort'] }], [3, 'Lm6-7'], [8, 'Lm8-11', { cue: ['cloth'] }], [6, 'Lm12-15'], [4, 'Lq16-17', { cue: ['step'] }], [12, 'Lq18-24', { free: true, cue: ['cloth'] }]) },
  pull: { steps: beats([7, 'Lq1-3', { cue: ['effort'] }], [10, 'Lq4-10', { cue: ['cloth'] }], [6, 'Lq11-15'], [4, 'Lq16-17', { cue: ['step'] }], [14, 'Lq18-24', { free: true, cue: ['cloth'] }]) },
  /** His chain in an iron ring (hook.ts): he throws it, and flies along it, or goes straight up. */
  casts: { steps: safe(beats([3, 'Ch14-16/2', { cue: ['cloth', 'effort'] }], [2, 'Ch18-19', { cue: ['hchain'] }], [40, 'Ch20-23'])) },
  soars: { loop: true, steps: safe(beats([1, 'Ch82', { cue: ['hpull', 'flip'] }], [5, 'Ch83-84'], [26, 'Ch85-97'], [40, 'Ch97'])) },
  /** On the back of a bird his chain has taken hold of: down through it with the blade, and off again (hook.ts). */
  pins: { steps: safe(beats([10, 'P38-42', { cue: ['wide'] }], [40, 'P44-49'])) },
  hoist: { loop: true, steps: safe(beats([3, 'A5-7', { cue: ['hpull', 'flip'], light: 'none' }], [24, 'A8-20/2', { light: 'none' }], [40, 'A20', { light: 'none' }])) },
  climb: { steps: beats([58, 'Ha20-37', { cue: ['wade', 'effort'] }], [18, 'Ha38-55', { cue: ['step', 'cloth'] }]) },
  dig: { loop: true, hum: 'breath', steps: beats([26, 'Ha12-36/3', { cue: ['cloth'] }], [12, 'Ha38-42/2 Ha40-36/2']) },
  drag: { loop: true, hum: 'breath', steps: beats([14, 'Ch52-58/2', { cue: ['cloth'] }], [20, 'Ch60-78/2'], [8, 'Ch58-52/2']) },
  touch: { steps: beats([7, 'J57-61/2', { cue: ['land'], safe: true }], [9, 'J62-70/2', { free: true, cue: ['cloth'] }]) },
  thrown: { loop: true, steps: beats([24, 'F10-17', { cue: ['hurt'], safe: true }], [99, 'F18', { safe: true }]) },
  floor: {
    steps: beats([7, 'F19-22', { cue: ['fall'], shake: 3, safe: true }], [20, 'F23-31 F40', { safe: true }], [8, 'F52-58/2', { safe: true, cue: ['getup'] }], [8, 'F60-66/2', { safe: true }], [8, 'F68-72/2 F76', { safe: true, cue: ['effort'] }], [8, 'F80-86/2', { safe: true }]),
  },
  /** Only the story uses it: he hears her suffer and screams the whole church down. */
  howl: {
    steps: safe(beats([16, 'Ho6-24/2', { cue: ['heavy'] }], [3, 'Ho27-28', { cue: ['scream', 'burst'], shake: 9, hit: { dmg: 10, from: -90, to: 90, depth: 60, push: 5, lift: 2.6, stop: 6, breaks: true } }], [15, 'Ho29-41/2'], [12, 'Ho43-53/2', { shake: 5 }], [12, 'Ho55-65/2', { shake: 4 }], [8, 'Ho79-88/2'])),
  },
  /* What his full bar lets loose, one move for each idea in ulti.ts. He never goes down in any of them. */
  /** He lifts the blade over his head and drives it into the street. The rest is not his doing: he leans on it with all he has, and only his coat moves. */
  hand: feat(beats([8, 'H5-12/2', { cue: ['cloth', 'suck'] }], [10, 'H14-22/2', { cue: ['effort'] }], [8, 'H25-34/3'], [8, 'H40-46/2 G7-10'], [10, 'G11-13', { cue: ['heavy', 'ground'], shake: 9 }],
    [128, 'G14-34/2 G32-20/2 G22-34/2 G32-20/2 G22-34/2', { light: 'blade' }], [18, 'G32-46/3', { cue: ['cloth'], light: 'blade' }], [4, 'G49-52/3', { light: 'blade' }])),
  /** The blade goes back and he waits. Then he is on the other side of them, with his back turned, and still nothing has happened. */
  line: feat(beats([4, 'D23', { cue: ['cloth', 'suck'] }], [4, 'D25'], [62, 'D25-28 D27-26 D25-28 D27-26', { cue: ['guard'] }], [4, 'D31', { gone: true, cue: ['dash'] }],
    [10, 'D73-77', { cue: ['skid'], move: 17 }], [6, 'D79-83/2', { cue: ['step'] }], [30, 'D84-87'], [46, 'D88-90', { cue: ['glass'] }], [14, 'D91-97/2', { cue: ['cloth'] }])),
  /** Three slow, wide blows into empty air. What stands behind him lands them. */
  shade: feat(beats([22, 'I1-9/2', { cue: ['cloth', 'suck', 'deep'] }], [6, 'C9-11', { cue: ['effort'] }], [6, 'C12-14', { cue: ['slash'] }], [5, 'C15-17'], [6, 'C19 C22 C25'], [6, 'C27-31/2', { cue: ['wide'] }], [4, 'C32-34', { cue: ['thrust'] }], [8, 'C35-42/2'],
    [13, 'H7-14', { cue: ['effort'] }], [16, 'H15-36/3'], [10, 'H40-46/3 G7-10', { cue: ['heavy'] }], [10, 'G11-13'], [26, 'G14-30/2', { light: 'blade' }], [18, 'G32-52/4', { cue: ['cloth'], light: 'blade' }], [24, 'G54-68/2', { light: 'blade' }])),
  /** Won from the bell: he lets it ring once through his own blade. */
  knell: { steps: beats([6, 'H5-9/2', { cue: ['cloth'] }], [13, 'H11-17', { cue: ['effort'] }], [6, 'C29-34', { cue: ['heavy'] }], [15, 'C35-41', { cue: ['knell'], shake: 8 }], [10, 'C42-45'], [17, 'L2-12/2', { free: true, cue: ['cloth'] }]) },
  /** He is still on his feet when the sword falls out of his hand. Then he sinks down, and then forward. */
  dying: { steps: beats([12, 'Y9-15/2', { cue: ['hurt'] }], [12, 'Y17-25/2'], [22, 'Y27-39/2', { cue: ['sworddrop'] }], [14, 'Y43-51/2', { cue: ['cloth'] }], [12, 'Y53-65/4', { cue: ['body'] }], [9, 'Y69-75/2'], [8, 'Y77-83/2', { cue: ['body'] }], [52, 'Y97']) },
  wake: { steps: beats([13, 'F49 F52 F54 F58', { cue: ['getup'] }], [13, 'F60-66/2'], [13, 'F68-76/2', { cue: ['effort'] }], [13, 'F78-88/2', { cue: ['step'] }]) },
  ...shard, ...kneels, ...ember, ...deep, ...quills, ...flit, ...windward, ...anchor, ...father, ...aloft, ...taught, ...dips, ...bonds, takes: TAKES,
};

const SLAM: Hit = { dmg: 20, from: 42, to: 118, depth: 21, push: 5, lift: 3.6, stop: 10, shake: 9, breaks: true };
const SWEEP: Hit = { dmg: 14, from: -66, to: 116, depth: 30, up: 12, push: 5, lift: 2.8, stop: 7, shake: 5, breaks: true };
/** Whoever only ever stands before him and strikes gets the bell itself against his chest: it doesn't go through a guard, and it doesn't reach behind him. */
const FEND: Hit = { dmg: 4, from: -4, to: 100, depth: 26, up: 44, push: 8.6, lift: 3.4, stop: 8, shake: 7 };
/** Down it comes, and then it has to be pulled out of the stones again. */
const slamTail: Step[] = [
  { pic: 'bu4', ticks: 3, cue: ['bswing'] }, { pic: 'bu4b', ticks: 11, cue: ['bslam'], shake: 10, hit: SLAM },
  { pic: 'bu5', ticks: 12 }, { pic: 'bu6', ticks: 22, cue: ['bdrag'] }, { pic: 'b20', ticks: 14 },
];
const giant: Record<string, Move> = {
  idle: { loop: true, steps: run('b2', 0, 7, 13, { 1: { cue: ['bchain'] } }) },
  /** After a sheet that was made from one drawing of him: long steps, the heel first, and the whole man comes down onto it. The bell stays behind and is pulled along over the ground. */
  walk: { loop: true, stride: 136, first: 2, rest: [5, 13], steps: run('gw', 0, 15, 8, { 1: { cue: ['bstep'], shake: 2 }, 3: { cue: ['bdrag'] }, 9: { cue: ['bstep'], shake: 2 }, 11: { cue: ['bdrag'] } }) },
  /** Drawn after a sheet that was made from one drawing of him: he tears the bell off the ground, swings it low behind him, stretches to his full height and brings it down. */
  slam: { steps: [{ pic: 'bu1', ticks: 24, cue: ['bchain'] }, { pic: 'bu2', ticks: 16, cue: ['bswing'], move: 10 }, { pic: 'bu3', ticks: 22, cue: ['bstep'], move: 18 }, ...slamTail] },
  /** Every further blow of a string: he heaves the bell straight back up. */
  again: { steps: [{ pic: 'bu6', ticks: 6, cue: ['bchain'] }, { pic: 'bu4', ticks: 8, cue: ['bswing'], move: 10 }, { pic: 'bu3', ticks: 18, cue: ['bstep'], move: 24 }, ...slamTail] },
  sweep: {
    steps: [
      { pic: 'b36', ticks: 9, beat: 0, cue: ['bdrag'] }, { pic: 'b36b', ticks: 8, beat: 0 }, { pic: 'b37', ticks: 8, beat: 1, cue: ['bchain'] }, { pic: 'b37b', ticks: 5, beat: 1 },
      { pic: 'b38', ticks: 4, beat: 2, cue: ['bswing'], hit: { ...SWEEP, from: -66, to: 60 } }, { pic: 'b39', ticks: 5, beat: 3, hit: SWEEP }, { pic: 'b39c', ticks: 5, beat: 4, hit: { ...SWEEP, from: 0, to: 96 } },
      { pic: 'b39d', ticks: 6, beat: 4 }, { pic: 'b39e', ticks: 14, beat: 5, cue: ['bslam'], shake: 6 }, { pic: 'b20', ticks: 14, beat: 6 },
    ],
  },
  /** Enough. He draws the bell in to his belly, and then he has room again. */
  fends: { steps: [{ pic: 'b36', ticks: 24, cue: ['bchain'] }, { pic: 'b38', ticks: 4, cue: ['bswing'] }, { pic: 'bs1', ticks: 7, cue: ['heavy'], shake: 5, hit: FEND }, { pic: 'bs1', ticks: 9 }, { pic: 'b20', ticks: 12, cue: ['bdrag'] }] },
  toll: {
    steps: [
      { pic: 'b40', ticks: 15, cue: ['bchain'] }, { pic: 'b41', ticks: 14, cue: ['bswing'] },
      { pic: 'b42', ticks: 14, cue: ['toll'], shake: 6 }, { pic: 'b43', ticks: 16 },
    ],
  },
  /** He sits there with the bell over his head, and nobody is so quiet. */
  sits: { loop: true, steps: [{ pic: 'b411', ticks: 58, cue: ['mdrip'], safe: true }, { pic: 'b411', ticks: 83, cue: ['plop'], safe: true }] },
  /** It swells again, out there. He holds the bell with both hands, and that is not enough. */
  covers: { steps: [{ pic: 'b410', ticks: 16, cue: ['bchain'], safe: true }, { pic: 'b47', ticks: 64, cue: ['bgasp'], safe: true }] },
  /** Then he strikes it, with his own fist. */
  beats: { steps: [{ pic: 'b40', ticks: 10, cue: ['bswing'], safe: true }, { pic: 'b41', ticks: 8, safe: true }, { pic: 'b42', ticks: 13, cue: ['toll'], shake: 6, safe: true }, { pic: 'b43', ticks: 13, safe: true }] },
  /** The bell is cracked. What was in it runs out, and what he has never wanted to hear comes in. */
  bursts: { steps: [{ pic: 'b44', ticks: 34, cue: ['bcrack', 'bhurt'], safe: true, shake: 8 }, { pic: 'b45', ticks: 46, cue: ['bgasp'], safe: true }, { pic: 'b46', ticks: 70, cue: ['bknees'], safe: true, shake: 7 }] },
  /** A bell rings right beside him. He holds his own with both hands, and hears nothing else. */
  winces: { steps: [{ pic: 'b44', ticks: 12, cue: ['bhurt', 'bcrack'] }, { pic: 'b45', ticks: 26, cue: ['bgasp'] }, { pic: 'b44', ticks: 14 }, { pic: 'b45', ticks: 22 }, { pic: 'b43', ticks: 12, cue: ['bstep'] }] },
  hurt: { steps: [{ pic: 'b19', ticks: 13, cue: ['bhurt', 'bcrack'] }, { pic: 'b110', ticks: 40, move: -8 }, { pic: 'b111', ticks: 12, cue: ['bstep'] }] },
  dying: {
    steps: [
      { pic: 'b44', ticks: 26, cue: ['bcrack', 'bhurt'], safe: true, shake: 8 }, { pic: 'b45', ticks: 26, safe: true, cue: ['broar'] },
      { pic: 'b46', ticks: 22, safe: true, cue: ['bknees'], shake: 9 }, { pic: 'b47', ticks: 60, safe: true }, { pic: 'b48', ticks: 80, safe: true, cue: ['bchain'] },
      { pic: 'b49', ticks: 60, safe: true, cue: ['bcrack'] }, { pic: 'b410', ticks: 24, safe: true, cue: ['bknees'] }, { pic: 'b411', ticks: 120, safe: true },
    ],
  },
};

/** Whoever has lost his footing: the drawing in which he is on his knees. How he gets there and up again everybody has drawn already. */
export const KNEELS: Partial<Record<Who, readonly [down: string, knees: string, up: string]>> = { fisher: ['fish21', 'fish210', 'fish211'], warden: ['zb3', 'zb4', 'zb2'], bearer: ['bb6', 'bb1', 'bb2'], whaler: ['wb6', 'wb1', 'wb2'], ladler: ['lb3', 'lb7', 'lb2'], jailer: ['jb3', 'jb7', 'jb2'] };
export const MOVES: Record<Who, Record<string, Move>> = { hero, pair, dad, girl, wife, boy, giant, mender, morrow, sevrin, veyra, child, twin, yoke, stoker, ram, diver, eel, angler, collector, searcher, man, crowned, fisher: { ...fisher, lurk: lurk('fs0') }, hound: { ...hound, lurk: lurk('hha6') }, mower: { ...mower, lurk: lurk('xb4') }, whaler, bearer, jailer, wretch, ladler, husk, shrike, warden, echo, lurer, listener };

for (const [who, [down, knees, up]] of Object.entries(KNEELS)) MOVES[who as Who].kneels = { steps: [{ pic: down, ticks: 9 }, { pic: knees, ticks: 118, act: 'kneels', cue: ['body'] }, { pic: up, ticks: 12 }] };

/** Sounds of a moment rather than of a move (a landed blow, a parry that breaks). */
export const MOMENT_CUES = ['farcry', 'skewer', 'deeper', 'seachain', 'seabreath', 'seaair', 'seachoke', 'seagrab', 'seagate', 'seachoir', 'seaeyes', 'seaplunge', 'eelbite', 'cslam', 'clift', 'chaul', 'cpant', 'crelief', 'cband', 'cgate', 'cpour', 'flesh', 'bellhit', 'body', 'chainbreak', 'rip', 'wstone', 'daze', 'mtug', 'mcatch', 'mrip', 'wood', 'gcatch', 'grattle', 'grace', 'hcatch', 'sob', 'gwheel', 'burnt', 'lsplash', 'uclank', 'ecut', 'ehit', 'eend', 'eglow', 'vcount', 'vcatch', 'vcrack', 'gdrag', 'swim', 'anvil', 'quench', 'obell', 'ochain', 'oiron', 'ostorm', 'ocry', 'osob', 'zap', 'fizz', 'fcrack', 'fthunder', 'fboom'];
