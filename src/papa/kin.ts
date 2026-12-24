// He, she and her mother, as they were before, and the house they lived in. Only pictures and numbers: moves.ts and world.ts need them first.
// What happens there is in eve.ts.
import type { Move, Step } from './moves';

const pace = (pics: string[], ticks: number, cue: string, on: number[]): Step[] => pics.map((pic, i) => ({ pic, ticks, ...(on.includes(i) ? { cue: [cue] } : {}) }));
/** He, without a beard and without a scar, and with a stick for a sword. */
export const dad: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'da0', ticks: 70, cue: ['cloth'] }, { pic: 'da1', ticks: 58 }] },
  walk: { loop: true, steps: pace(['db0', 'db1', 'db2', 'db3', 'db4', 'db5'], 8, 'tread', [0, 3]) },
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
};
/** She is six. */
export const girl: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'ga0', ticks: 34, cue: ['cloth'] }, { pic: 'ga1', ticks: 30 }] },
  run: { loop: true, steps: pace(['ga2', 'ga3', 'ga4', 'ga5'], 5, 'patter', [0, 2]) },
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
  cheer: { steps: [{ pic: 'gb11', ticks: 14, cue: ['hya'] }, { pic: 'ga11', ticks: 16 }] },
  /** To the swords, and into his arms. */
  fly: { loop: true, steps: pace(['gb2', 'gb3', 'gb4', 'gb5'], 5, 'patter', [0, 2]) },
};
/** She stands in the doorway and dries her hands. */
export const wife: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'wa0', ticks: 96, cue: ['cloth'] }, { pic: 'wa1', ticks: 120 }] },
  laugh: { steps: [{ pic: 'wa2', ticks: 14, cue: ['cloth'] }, { pic: 'wa3', ticks: 40 }, { pic: 'wa2', ticks: 20 }] },
  call: { steps: [{ pic: 'wa4', ticks: 16, cue: ['cloth'] }, { pic: 'wa5', ticks: 16 }, { pic: 'wa4', ticks: 16 }, { pic: 'wa5', ticks: 16 }, { pic: 'wa4', ticks: 24 }] },
};

/** How long it is, where they come from, where the evening bell reaches them, where she lets go of his hand, and where the two sticks lie. `door`: where it is in the picture behind the street. */
export const HOME = { wide: 1500, from: 96, bell: 470, lets: 985, stick: 1012, twig: 1128, wife: 1284, door: 908, cam: 860 } as const;
