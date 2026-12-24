// He, she and her mother, as they were before, and the house they lived in. The boy, and the three cells in a row. Only pictures and numbers: moves.ts and world.ts need them first.
// What happens there is in eve.ts, den.ts and lad.ts.
import type { Move, Step } from './moves';

const pace = (pics: string[], ticks: number, cue: string, on: number[]): Step[] => pics.map((pic, i) => ({ pic, ticks, ...(on.includes(i) ? { cue: [cue] } : {}) }));
const row = (sheet: string, n: number): string[] => Array.from({ length: n }, (_, i) => sheet + i);
/** He, without a beard and without a scar, and with a stick for a sword. */
export const dad: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'da0', ticks: 70, cue: ['cloth'] }, { pic: 'da1', ticks: 58 }] },
  walk: { loop: true, stride: 51, steps: pace(row('ds', 12), 3, 'tread', [0, 6]) },
  cut: { steps: [{ pic: 'da8', ticks: 5, cue: ['cloth'] }, { pic: 'da9', ticks: 5, cue: ['stick'] }, { pic: 'da10', ticks: 6 }, { pic: 'da11', ticks: 10, free: true }] },
  crouch: { steps: [{ pic: 'db6', ticks: 5, cue: ['cloth'] }] },
  rise: { loop: true, steps: [{ pic: 'db7', ticks: 99, cue: ['jump'] }] },
  land: { steps: [{ pic: 'db6', ticks: 6, cue: ['land'] }] },
  guard: { loop: true, steps: [{ pic: 'db8', ticks: 200, cue: ['cloth'] }] },
  clash: { steps: [{ pic: 'db8', ticks: 12, cue: ['clack'] }] },
  /** Down on one knee: he picks it up, and he lays it down. */
  take: { steps: [{ pic: 'db9', ticks: 20, cue: ['wood', 'cloth'] }] },
  lay: { steps: [{ pic: 'db9', ticks: 34, cue: ['wood', 'cloth'] }] },
  /** With nothing in his hands. And then with open arms. */
  stand: { loop: true, steps: [{ pic: 'db10', ticks: 200, cue: ['cloth'] }] },
  kneel: { loop: true, steps: [{ pic: 'db11', ticks: 200, cue: ['phuddle'] }] },
  /** His hand lies flat over her head, and stays there. Then the knife goes along where it was. */
  level: { loop: true, steps: [{ pic: 'dc0', ticks: 200, cue: ['cloth'] }] },
  mark: { steps: [{ pic: 'dc1', ticks: 12, cue: ['cloth'] }, { pic: 'dc2', ticks: 26, cue: ['scratch'] }] },
  /** Evenings on which he had nothing in his hands. */
  bare: { loop: true, steps: [{ pic: 'dd0', ticks: 84, cue: ['cloth'] }, { pic: 'dd1', ticks: 66 }] },
  stroll: { loop: true, stride: 51, steps: pace(row('dw', 12), 3, 'tread', [0, 6]) },
  /** Into the reeds with one hand, and to the side with them. */
  parts: { steps: [{ pic: 'dd8', ticks: 6, cue: ['cloth'] }, { pic: 'dd9', ticks: 24, cue: ['reedrush'] }, { pic: 'dd11', ticks: 8 }] },
  /** A flat stone has to be found, and then it has to be thrown low. */
  picks: { steps: [{ pic: 'dd12', ticks: 24, cue: ['cloth', 'pebble'] }] },
  /** In his cell, seen from the other side (wait.ts): how he sits, how he lifts his head, and how he pulls at what holds him. */
  crouches: { loop: true, steps: [{ pic: 'dd12', ticks: 200, cue: ['cloth'] }] },
  hears: { loop: true, steps: [{ pic: 'de0', ticks: 200, cue: ['cloth'] }] },
  strains: { loop: true, steps: [{ pic: 'db11', ticks: 200, cue: ['cloth'] }] },
  aims: { loop: true, steps: [{ pic: 'dd8', ticks: 200, cue: ['cloth'] }] },
  throws: { steps: [{ pic: 'dd10', ticks: 6, cue: ['twig'] }, { pic: 'dd9', ticks: 14 }, { pic: 'dd11', ticks: 16 }] },
};
/** She is six. */
export const girl: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'ga0', ticks: 34, cue: ['cloth'] }, { pic: 'ga1', ticks: 30 }] },
  run: { loop: true, stride: 40, steps: pace(row('gs', 8), 2, 'patter', [0, 4]) },
  cut: { steps: [{ pic: 'ga6', ticks: 5, cue: ['cloth'] }, { pic: 'ga7', ticks: 6, cue: ['twig'] }, { pic: 'ga8', ticks: 12 }] },
  back: { steps: [{ pic: 'gb6', ticks: 5, cue: ['cloth'] }, { pic: 'gb7', ticks: 14, cue: ['twig'] }] },
  crouch: { steps: [{ pic: 'ga1', ticks: 4, cue: ['cloth'] }] },
  rise: { loop: true, steps: [{ pic: 'ga9', ticks: 99, cue: ['hya'] }] },
  land: { steps: [{ pic: 'ga1', ticks: 6, cue: ['patter'] }] },
  guard: { loop: true, steps: [{ pic: 'ga10', ticks: 200, cue: ['cloth'] }] },
  /** High over her head, for as long as somebody needs who has never held a sword. */
  aim: { steps: [{ pic: 'ga6', ticks: 34, cue: ['cloth'] }] },
  strike: { steps: [{ pic: 'ga7', ticks: 6, cue: ['twig', 'hya'] }, { pic: 'ga8', ticks: 12 }] },
  /** Thrown back by a stick that hardly moved. Nothing in the world is funnier. */
  pushed: { steps: [{ pic: 'gb8', ticks: 34, cue: ['giggle'] }] },
  laugh: { steps: [{ pic: 'ga11', ticks: 62, cue: ['giggle'] }] },
  take: { steps: [{ pic: 'gb9', ticks: 18, cue: ['wood', 'cloth'] }] },
  lay: { steps: [{ pic: 'gb9', ticks: 26, cue: ['wood', 'cloth'] }] },
  empty: { steps: [{ pic: 'gb10', ticks: 26, cue: ['cloth'] }] },
  stand: { loop: true, steps: [{ pic: 'gb0', ticks: 200, cue: ['cloth'] }] },
  /** As tall as anybody can be who isn't on tiptoe. */
  tall: { loop: true, steps: [{ pic: 'gb10', ticks: 200, cue: ['cloth'] }] },
  cheer: { steps: [{ pic: 'gb11', ticks: 14, cue: ['hya'] }, { pic: 'ga11', ticks: 16 }] },
  /** Both arms out to him, and she can't come any nearer. */
  reach: { loop: true, steps: [{ pic: 'gb11', ticks: 46, cue: ['cloth'] }, { pic: 'gb10', ticks: 34 }] },
  /** To the swords, and into his arms. */
  fly: { loop: true, stride: 40, steps: pace(row('gf', 8), 2, 'patter', [0, 4]) },
  /** On tiptoe, and with both hands out so that she doesn't fall over for laughing. In the reeds nobody sees her at all. */
  sneak: { loop: true, stride: 26, steps: pace(row('gt', 8), 3, 'cloth', [0]) },
  hid: { loop: true, steps: [{ pic: 'gb0', ticks: 200, gone: true, cue: ['cloth'] }] },
  /** Years later, in her cell (wait.ts). Knuckles against the wall, and the ear. A figure out of chalk. And how she sits there: with her head up, with her head down, and as small as she can make herself. */
  knocks: { steps: [{ pic: 'gb1', ticks: 7, cue: ['cloth'] }, { pic: 'gb0', ticks: 9 }] },
  listens: { loop: true, steps: [{ pic: 'gb10', ticks: 200, cue: ['cloth'] }] },
  draws: { steps: [{ pic: 'gb1', ticks: 9, cue: ['cloth'] }, { pic: 'gb0', ticks: 6 }, { pic: 'gb1', ticks: 11 }] },
  sits: { loop: true, steps: [{ pic: 'gw0', ticks: 200, cue: ['cloth'] }] },
  bows: { loop: true, steps: [{ pic: 'gw1', ticks: 200, cue: ['cloth'] }] },
  small: { loop: true, steps: [{ pic: 'gw2', ticks: 200, cue: ['cloth'] }] },
  hop: { steps: [{ pic: 'gb11', ticks: 13, cue: ['patter'] }, { pic: 'gb10', ticks: 15 }] },
  /** Her own stone, with all her strength. */
  lobs: { steps: [{ pic: 'gb1', ticks: 16, cue: ['cloth'] }, { pic: 'gb0', ticks: 22, cue: ['twig'] }] },
};
/** She stands in the doorway and dries her hands. */
export const wife: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'wa0', ticks: 96, cue: ['cloth'] }, { pic: 'wa1', ticks: 120 }] },
  laugh: { steps: [{ pic: 'wa2', ticks: 14, cue: ['cloth'] }, { pic: 'wa3', ticks: 40 }, { pic: 'wa2', ticks: 20 }] },
  call: { steps: [{ pic: 'wa4', ticks: 16, cue: ['cloth'] }, { pic: 'wa5', ticks: 16 }, { pic: 'wa4', ticks: 16 }, { pic: 'wa5', ticks: 16 }, { pic: 'wa4', ticks: 24 }] },
  walk: { loop: true, steps: pace(['wb0', 'wb1', 'wb2', 'wb3'], 9, 'cloth', [0, 2]) },
  /** Over the hair of somebody who is asleep (carry.ts). Then she makes room, looks after them into the house, and turns round once more with her hand on the door. */
  strokes: { steps: [{ pic: 'wb4', ticks: 26, cue: ['cloth'] }, { pic: 'wb5', ticks: 100 }, { pic: 'wb4', ticks: 18, cue: ['cloth'] }] },
  turns: { steps: [{ pic: 'wb6', ticks: 24, cue: ['cloth'] }] },
  watches: { loop: true, steps: [{ pic: 'wb8', ticks: 200, cue: ['cloth'] }] },
  holds: { loop: true, steps: [{ pic: 'wb7', ticks: 200, cue: ['cloth'] }] },
  within: { loop: true, steps: [{ pic: 'wa0', ticks: 200, gone: true, cue: ['cloth'] }] },
};

/** He lives behind the second wall. Nobody has ever asked him how old he is. Eight, perhaps (lad.ts). */
export const boy: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'ba0', ticks: 66, cue: ['cloth'] }, { pic: 'ba1', ticks: 54 }] },
  walk: { loop: true, stride: 28, steps: pace(row('bb', 6), 4, 'bare', [0, 3]) },
  run: { loop: true, stride: 46, steps: pace(['ba4', 'ba5', 'ba6', 'ba7', 'ba8', 'ba9'], 3, 'bare', [0, 3]) },
  start: { steps: [{ pic: 'bb14', ticks: 46, cue: ['boygasp'] }] },
  /** Small, close to the ground, but he looks. And when it comes too near he doesn't look any more. */
  hide: { loop: true, steps: [{ pic: 'ba10', ticks: 200, cue: ['cloth'] }] },
  duck: { loop: true, steps: [{ pic: 'ba11', ticks: 200, cue: ['boygasp'] }] },
  sit: { loop: true, steps: [{ pic: 'ba12', ticks: 200, cue: ['cloth'] }] },
  whistle: { steps: [{ pic: 'ba2', ticks: 30, cue: ['whistle'] }] },
  call: { steps: [{ pic: 'ba3', ticks: 54, cue: ['cloth'] }] },
  point: { loop: true, steps: [{ pic: 'ba3', ticks: 200, cue: ['cloth'] }] },
  /** With his ear at a wall, and with his knuckles. */
  listen: { loop: true, steps: [{ pic: 'bb6', ticks: 200, cue: ['cloth'] }] },
  knock: { steps: [{ pic: 'bb7', ticks: 9, cue: ['tap'] }, { pic: 'ba1', ticks: 9 }, { pic: 'bb7', ticks: 9, cue: ['tap'] }, { pic: 'ba1', ticks: 16 }] },
  give: { steps: [{ pic: 'bb7', ticks: 26, cue: ['cloth'] }] },
  sad: { loop: true, steps: [{ pic: 'bb8', ticks: 200, cue: ['cloth'] }] },
  smile: { loop: true, steps: [{ pic: 'ba15', ticks: 200, cue: ['cloth'] }] },
  /** Somebody has walked into him. */
  fell: { steps: [{ pic: 'bb12', ticks: 32, cue: ['boygasp'] }, { pic: 'ba12', ticks: 12 }] },
  /** Over a gap. And over the sea: by both hands, and then by one. */
  hop: { loop: true, steps: [{ pic: 'bb13', ticks: 99, cue: ['patter'] }] },
  hang: { loop: true, steps: [{ pic: 'bb9', ticks: 200, cue: ['cloth'] }] },
  dangle: { loop: true, steps: [{ pic: 'bb10', ticks: 200, cue: ['boygasp'] }] },
  row: { loop: true, steps: [{ pic: 'bb11', ticks: 30, cue: ['creak'] }, { pic: 'bb12', ticks: 38, cue: ['wade'] }] },
  /** Over here! There is somebody! */
  wave: { loop: true, steps: [{ pic: 'ba13', ticks: 13, cue: ['cloth'] }, { pic: 'ba3', ticks: 15 }] },
  sleep: { loop: true, steps: [{ pic: 'bb15', ticks: 200, cue: ['cloth'] }] },
  /** On something that is far too heavy for him: up, and then with all his weight. */
  pull: { steps: [{ pic: 'ba13', ticks: 16, cue: ['cloth'] }, { pic: 'ba14', ticks: 44, cue: ['creak'] }] },
};

/** The stones beside the door where they scratch in how tall she is: where that is in the picture behind the street, how high the step in front of the house lies, and how high the marks are over it, hers of this evening last. */
export const POST = { at: 938, step: 42, marks: [25, 29, 33, 37.5] } as const;
/** When they light up one after another: on that evening, and in her cell first his and then hers. How long his stay. */
export const LIGHTS = { from: 18, each: 11, his: 44, step: 15, hers: 118, stay: 186 } as const;
/** The cove: where they stand and where her mother isn't, over which spot of the horizon the sun hangs, how far along the way there every touch of a stone lies, and how high up in the picture. */
export const COVE = { cam: 250, he: 404, wife: 706, sun: 540, far: [0, .43, .7, .87, .96, 1], rows: [246, 229, 214, 202, 192, 184] } as const;
/** The end of the way through the reeds, years earlier: which of them stand there in both times, where her mother stands, and from where one sees all of it. */
export const HIDE = { rows: [[2398, 8, 62], [2474, 35], [2790, 10, 39, 66], [2866, 23, 57]], wife: 2548, cam: 2312 } as const;
/** The same street when he carries her home (carry.ts): from where, and from where the first time, where she asks him something, from where her mother sees them, how near he has to be to go up to the door, and where he stands on the step. Where she stands, in the door and then in the room, in the picture behind the street, and how high that lies. From where on nobody sees him any more in the house. */
export const BEAR = { from: 560, again: 760, asks: 884, sees: 1090, near: 1262, he: 1310, she: 914, room: 918, sill: 54, gone: 1374, cam: 860, ahead: 260 } as const;
/** How long it is, where they come from, where the evening bell reaches them, where she lets go of his hand, and where the two sticks lie. `door`: where it is in the picture behind the street. */
export const HOME = { wide: 1500, from: 96, boat: 262, bell: 470, lets: 985, stick: 1012, twig: 1128, wife: 1284, door: 908, cam: 860 } as const;
/** The raft in the sea, from one end to the other, and where it breaks when something bites off an end. The mast, how deep one can stand on it, where he sits down to talk, and where a light comes to rest behind it, and how high. `begins`: where he stands. */
export const RAFT = { wide: 1000, from: 200, to: 800, left: 326, right: 674, mast: 500, back: 4, front: 56, begins: 452, light: 690, high: 46 } as const;
/** Three cells: the hole in the floor he comes out of, the two walls between them and half of their thickness, what she has drawn, the bunk the boy hides behind, and the door. `again`: where he stands when he tries the fight there once more. */
export const DEN = { wide: 1080, hole: 98, walls: [356, 722], thick: 47, draws: 487, tall: 539, grown: [41, 44.5, 48], boy: 902, bunk: 936, door: 1026, again: 800 } as const;
/** The lift: its two ends, how far one can go on it, the row on the screen where it ends at the back, the lever that starts it and the brake nobody has touched for years. How far down the two gangways lie, where it gets hot, where the chains give and where the bottom is, and which length of the wall comes past again and again while it falls. What stands down there: the mould and the door. */
export const LIFT = { wide: 640, from: 56, to: 584, lo: 70, hi: 570, back: 252, begins: 132, lever: 470, brake: 146, stops: [308, 521], hot: 800, snaps: 1056, deep: 1560, loop: [900, 1340], mould: 322, door: 512 } as const;
/** The market under the ribs. The shells one can put a hand on, and the last of them, which is hers. The racks with voices on cords, the heap that isn't one, how far he may go before he has heard her, where they fight it out, and where a light stops following him. `boy`: where he fell asleep. `slips`: the rack he is too curious for. */
export const MART = { wide: 2340, from: 84, boy: 326, ears: [262, 556, 1236, 1484], hers: 1716, racks: [664, 1010, 1130, 1376, 1846, 2190], slips: 1, heap: 1604, lo: 1500, hi: 2296, again: 1850, stops: 2106 } as const;
/** The way through the reeds, from the last house to the ship. Where somebody stands in them with a lantern, where something comes through the field, where a piece of bread lies behind them, the post with the things of the others, and the way into the ship. */
export const REED = { wide: 3240, from: 64, lamp: 1330, runs: 1944, bread: 2130, post: 2640, hull: 3108, again: [0, 1500, 2300] } as const;
