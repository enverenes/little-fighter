// What he walks on, and how it sounds there. The moves only know that a foot comes down (moves.ts, kin.ts); here it is said on what.
import type { Place } from './world';

/** A recording, how loud, and at which pitch. */
export type Note = readonly [cue: string, level: number, pitch: number];
export type Foot = 'step' | 'runstep' | 'land' | 'roll' | 'bare' | 'patter';
type Ground = Readonly<Partial<Record<Foot, readonly Note[]>>>;

/** Everything was recorded on stone. On every other ground he is as loud as there (a step -23, a landing -17 LUFS), the boy a little less. */
const STONE: Ground = {};
const PLANKS: Ground = { step: [['wood', 1, .95]], runstep: [['wood', .75, 1.1]], land: [['land', .8, 1], ['wood', 1.2, .7]], roll: [['roll', 1, 1], ['wood', .6, .8]], bare: [['wood', .56, 1.5]], patter: [['wood', .56, 1.6]] };
/** Stones the sea has just run over. */
const WET: Ground = { step: [['step', 1, 1], ['wade', .28, 1.5]], runstep: [['runstep', 1, 1], ['wade', .34, 1.6]], land: [['land', 1, 1], ['wade', .5, 1.2]], roll: [['roll', 1, 1], ['wade', .3, 1.3]] };
/** The floor of a mine: rock, and what has come off it. */
const GRIT: Ground = { step: [['step', 1, .94], ['pebble', .32, .8]], runstep: [['runstep', 1, .94], ['pebble', .4, .9]], land: [['land', 1, .9], ['pebble', .8, .7]], roll: [['roll', 1, .9], ['pebble', .6, .8]], bare: [['bare', 1.5, 1], ['pebble', .2, 1.2]], patter: [['patter', 1.6, 1], ['pebble', .24, 1.3]] };
/** A paved street at night. A child is heard in it. */
const STREET: Ground = { bare: [['bare', 1.5, 1]], patter: [['patter', 1.6, 1]] };
/** Snow on ice: it gives way under him, and what is underneath doesn't. */
const SNOW: Ground = { step: [['conchstep', 1.3, .84], ['step', .45, .8]], runstep: [['conchstep', 1.5, .92], ['runstep', .5, .85]], land: [['land', .8, .85], ['conchstep', 2.2, .66]], roll: [['roll', .8, .9], ['conchstep', 1.6, .74]], bare: [['conchstep', 1.25, 1.34]], patter: [['conchstep', 1.25, 1.4]] };
/** Wet sand. The water in it is heard in ebb.ts, more of it where a pool is. */
const SAND: Ground = { step: [['tread', 1.3, .86]], runstep: [['tread', 1.5, .96], ['runstep', .3, .8]], land: [['land', .8, .8], ['tread', 2, .7]], roll: [['roll', .9, .85], ['tread', 1.6, .8]], bare: [['tread', 1, 1.5]], patter: [['tread', 1, 1.5]] };

export const GROUND: Readonly<Record<Place, Ground>> = {
  home: STONE, village: STONE, hide: STONE, cove: STONE, reeds: STONE, wreck: PLANKS, church: STONE, causeway: WET, cells: STONE, sunk: STONE, den: STONE, wheel: STONE, raft: PLANKS, gate: STREET, foundry: STONE, mill: STONE, rails: PLANKS, lift: STONE, vein: GRIT,
  crucible: STONE, sluice: STREET, night: STONE, rise: STONE, flooded: STONE, shells: STONE, frost: SNOW, bridge: STONE, pier: STONE, ebb: SAND, belfry: STONE, roofs: STONE, marsh: STONE, hulk: PLANKS, mole: STONE, ward: STONE, cistern: STONE, pit: STONE, tread: STONE, tideway: PLANKS, works: STONE, delve: STONE, sea: STONE, deep: STONE,
};
/** What is heard instead of it here. Nothing: the recording itself. */
export const underfoot = (place: Place, cue: string): readonly Note[] | undefined => GROUND[place][cue as Foot];
