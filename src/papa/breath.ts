// The cellar under the cells stands full of water: how long it is, what lies where, and how he and the thing that lives there move.
// Only numbers and pictures (moves.ts and world.ts need them first). The rules are in sunk.ts, the great eel is in eel.ts, what it looks like is in silt.ts.
import type { Move, Step } from './moves';

/** Every picture of the wall is this long, every other one is mirrored. In some of them light falls through two gratings, and under each there is air. */
export const HALL = 1080, LIT: readonly number[] = [0, 3, 5, 6];
/** The gratings and the great drain in one picture of the wall. */
const GRATES = [246, 773] as const, DRAIN = 524;
const on = (tile: number, x: number) => tile * HALL + (tile % 2 ? HALL - x : x);
/** Where he can put his head out of the water. */
export const POCKETS: readonly number[] = LIT.flatMap(t => GRATES.map(x => on(t, x))).sort((a, b) => a - b);
/** How long the cellar is, the five places he remembers, the gate and the weight that holds it down, where her boat floats, and the place where it lives. */
export const SUNK = { wide: 7560, from: [150, 1130, 3300, 5480, 6620], gate: 3240, weight: 3172, boat: on(5, GRATES[1]), sees: 6800, lair: [on(6, DRAIN) - 320, on(6, DRAIN) + 320], drain: on(6, DRAIN) } as const;
/** Heights over the ground: how high he can swim, how high his chest is while he breathes, how low he gets, and how high the great drain is. */
export const DEPTH = { top: 244, air: 262, low: 17, drain: 77 } as const;
/** How fast he swims, along and up; what a dart is worth and what it costs. */
export const STROKE = { along: 1.78, up: 1.5, soft: .085, dart: 5.4, rest: 34, price: 5 } as const;
/** How much air he has, how much every tick takes, what the last breath of a dead man gives, and what every tick without any costs him. Calm, rough, wild. */
export const AIR = { most: 100, takes: [.068, .086, .096], gives: [58, 50, 48], drowns: [.13, .19, .22] } as const;

/** Somebody who has been down here for a long time: where his chain is fixed, how long it is, man or woman, and whether he still reaches out. */
export const SOULS: readonly (readonly [x: number, high: number, who: 0 | 1, wakes?: boolean])[] = [
  [520, 40, 0], [968, 78, 1],
  [1345, 52, 0], [1690, 100, 1], [2075, 38, 0, true], [2470, 96, 1], [2655, 44, 0, true], [3035, 70, 1],
  [3440, 46, 1], [3830, 60, 0, true], [4330, 92, 1], [4690, 44, 0, true], [4850, 84, 1, true], [5120, 50, 0], [5370, 96, 1, true],
  [6764, 40, 0], [7086, 30, 1], [7252, 58, 0],
];
/** Broken pillars. Behind one of them the current can't reach him. */
export const STUMPS: readonly number[] = [1470, 1850, 2260, 2730, 3120, 4520, 4960, 5290];
/** Where the sea pushes in from time to time, against him. */
export const TIDES: readonly (readonly [number, number])[] = [[1400, 3160], [4440, 5420]];
/** Ticks: it swells, it runs, and then there is quiet. And how hard it pushes. */
export const TIDE = { swell: 72, run: 112, calm: 200, push: [1.6, 2.1, 2.4] } as const;
/** Where it comes past him before he meets it. `from`: 1 out of the dark ahead, -1 from behind. */
export const PASSES: readonly (readonly [at: number, from: 1 | -1])[] = [[4180, 1], [4790, -1], [5180, 1]];
/** He sees it once before that, behind the pillars. */
export const SHADOW = 3620;

/* ---------- him ---------- */
const pics = (names: string[], ticks: number, cue: string, at: number): Step[] => names.map((pic, i) => ({ pic, ticks, ...(i === at ? { cue: [cue] } : {}) }));
export const diver: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'dv6', ticks: 36, cue: ['cloth'] }, { pic: 'dv7', ticks: 32 }] },
  swim: { loop: true, steps: pics(['dv0', 'dv1', 'dv2', 'dv3', 'dv4', 'dv5'], 8, 'seastroke', 1) },
  /** One kick with everything he has. */
  dart: { steps: [{ pic: 'dv11', ticks: 17, cue: ['seadart'] }, { pic: 'dv5', ticks: 7, free: true }] },
  /** Down here a stroke is slow, and it carries him forward. */
  cut: { steps: [{ pic: 'dv8', ticks: 8, cue: ['effort'] }, { pic: 'dv9', ticks: 4, cue: ['seacut'] }, { pic: 'dv10', ticks: 13 }, { pic: 'dv10', ticks: 6, free: true }] },
  hurt: { steps: [{ pic: 'dv12', ticks: 24, cue: ['seahurt'] }] },
  /** Somebody holds him by the leg. */
  held: { loop: true, steps: [{ pic: 'dv12', ticks: 20, cue: ['gurgle'] }, { pic: 'dv13', ticks: 20, cue: ['cloth'] }] },
  /** Nothing is left in him. */
  choke: { loop: true, steps: [{ pic: 'dv13', ticks: 46, cue: ['gurgle'] }, { pic: 'dv7', ticks: 20 }] },
  gasp: { steps: [{ pic: 'dv14', ticks: 40, cue: ['seagasp'] }] },
  drink: { loop: true, steps: [{ pic: 'dv14', ticks: 90, cue: ['cloth'] }] },
  drift: { loop: true, steps: [{ pic: 'dv15', ticks: 200, cue: ['cloth'] }] },
  dying: { steps: [{ pic: 'dv12', ticks: 30, cue: ['seahurt', 'gurgle'], safe: true }, { pic: 'dv13', ticks: 40, cue: ['gurgle'], safe: true }, { pic: 'dv15', ticks: 120, cue: ['swordlost'], safe: true }] },
};

/* ---------- it ---------- */
/** How long it is behind its collar and how far its jaws reach in front of it, how thick it is, how much a band takes. */
export const EEL = { long: 352, jaws: 66, thick: 21, band: 110, bands: 3, step: 8, slow: [7, 8.2, 9.2], aims: [100, 80, 64], hangs: [200, 172, 146], bites: [12, 16, 21], grazes: [4, 5, 7] } as const;
/** Two old gates hang over the place where it lives, one of them is always down. Under `clear` there is room below it. */
export const BARS = { at: [SUNK.drain - 138, SUNK.drain + 138], clear: 64, falls: 26 } as const;
export const eel: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'eh0', ticks: 240, cue: ['gurgle'], gone: true }] },
  rush: { loop: true, steps: [{ pic: 'eh1', ticks: 14, cue: ['eelrush'] }, { pic: 'eh2', ticks: 240 }] },
  /** Its collar hangs in the iron. */
  hung: { loop: true, steps: [{ pic: 'eh3', ticks: 14, cue: ['eelthrash'] }, { pic: 'eh4', ticks: 22 }, { pic: 'eh1', ticks: 12 }, { pic: 'eh4', ticks: 18 }] },
  torn: { loop: true, steps: [{ pic: 'eh4', ticks: 40, cue: ['eelcry'] }, { pic: 'eh1', ticks: 200 }] },
  /** Its face in the drain, and what it does with it. */
  peer: { loop: true, steps: [{ pic: 'eh6', ticks: 400, cue: ['eelcry'] }] },
  swallow: { loop: true, steps: [{ pic: 'eh7', ticks: 400, cue: ['seasurge'] }] },
  snap: { loop: true, steps: [{ pic: 'eh6', ticks: 400, cue: ['eelbite'] }] },
  hurt: { loop: true, steps: [{ pic: 'eh4', ticks: 60, cue: ['eelhurt'] }] },
  dying: { loop: true, steps: [{ pic: 'eh5', ticks: 900, cue: ['eelcry'], safe: true }] },
};
