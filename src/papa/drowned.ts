// The moves of the drowned: the fisherman with his hook, the hound on its broken chain, the whaler with his harpoon
// and the bearer behind a ship's door. How they think is in foes.ts, how a move is described in moves.ts.
import type { Hit, Move, Step } from './moves';

/** Pictures `from` to `to` of a sheet, all shown equally long; `extra` adds to single ones. */
export const run = (sheet: string, from: number, to: number, ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => {
  const out: Step[] = [];
  for (let i = from; i <= to; i++) out.push({ pic: sheet + i, ticks, ...extra[i] });
  return out;
};

/** Gets up out of the water, and makes its sound. */
export const lift = (sheet: string, from: number, to: number, ticks: number, cue: string): Step[] => run(sheet, from, to, ticks, { [from]: { cue: ['frise'], safe: true }, [from + 1]: { safe: true }, [to]: { cue: [cue] } });
/** Lies there, turns to water, and is gone. */
export const melt = (sheet: string, from: number, cue: string, ticks: number): Step[] => [
  { pic: sheet + from, ticks, cue: [cue], safe: true }, { pic: sheet + (from + 1), ticks: 11, safe: true, cue: ['frise'] }, { pic: sheet + (from + 2), ticks: 11, safe: true }, { pic: sheet + (from + 3), ticks: 60, safe: true },
];

export const fisher: Record<string, Move> = {
  rise: { steps: lift('fish2', 8, 11, 13, 'fgrowl') },
  walk: { loop: true, stride: 35, rest: [4, 10], steps: run('fw', 0, 11, 4, { 0: { cue: ['fstep'] }, 6: { cue: ['fstep'] } }) },
  stand: { loop: true, steps: run('fs', 0, 3, 15, { 0: { cue: ['fstep'] } }) },
  hook: {
    steps: [
      { pic: 'fish6', ticks: 15, cue: ['fgrowl'] },
      { pic: 'fish7', ticks: 15 },
      { pic: 'fish8', ticks: 4, move: 8, cue: ['fswing'], hit: { dmg: 9, from: 0, to: 54, depth: 13, push: 2.4, stop: 5, shake: 3 } },
      { pic: 'fish9', ticks: 7, move: 5, hit: { dmg: 9, from: 0, to: 66, depth: 13, push: 2.4, stop: 5, shake: 3 } },
      { pic: 'fish10', ticks: 16, cue: ['fstep'] },
      { pic: 'fish11', ticks: 10 },
    ],
  },
  hurt: { steps: [{ pic: 'fish20', ticks: 5, cue: ['fhurt'], move: -4 }, { pic: 'fish21', ticks: 9, move: -6 }, { pic: 'fish22', ticks: 8, free: true, cue: ['fstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'fish21', ticks: 99, cue: ['fhurt'] }] },
  /** Out of the ropes over his head. */
  tumble: { loop: true, steps: [{ pic: 'fish21', ticks: 99, cue: ['wrope'] }] },
  floor: { steps: [{ pic: 'fish27', ticks: 26, cue: ['body'], safe: true }, ...run('fish2', 9, 11, 9, { 9: { cue: ['frise'], safe: true } })] },
  dying: {
    steps: [
      { pic: 'fish23', ticks: 9, cue: ['fdie'], safe: true }, { pic: 'fish24', ticks: 10, safe: true }, { pic: 'fish25', ticks: 9, safe: true, cue: ['frise'] },
      { pic: 'fish26', ticks: 11, safe: true }, { pic: 'fish27', ticks: 60, safe: true },
    ],
  },
  /** He stands before his own door. The hook falls out of his hand, and the sea runs off him from his head to the ground (homing.ts). He never gets up again. */
  homes: {
    loop: true, steps: [
      { pic: 'fs0', ticks: 58, safe: true }, { pic: 'home0', ticks: 74, safe: true, cue: ['stick', 'creak'] }, { pic: 'home1', ticks: 5, safe: true, cue: ['frise'] }, ...run('home', 2, 6, 5, {}).map(s => ({ ...s, safe: true })),
      { pic: 'home7', ticks: 26, safe: true, cue: ['odrip'] }, { pic: 'home8', ticks: 30, safe: true }, { pic: 'home9', ticks: 60, safe: true },
    ],
  },
};

const BITE: Hit = { dmg: 8, from: -8, to: 24, depth: 12, push: 2.6, stop: 6, shake: 3 };
export const hound: Record<string, Move> = {
  rise: { steps: lift('hhb', 0, 2, 12, 'hgrowl') },
  walk: { loop: true, stride: 60, rest: [2, 5], steps: run('hha', 0, 5, 4, { 0: { cue: ['hstep'] }, 3: { cue: ['hstep'] } }) },
  /** It has found its place in the circle around him, listens, and shows its teeth. */
  stand: { loop: true, steps: [{ pic: 'hhb3', ticks: 34, cue: ['hstep'] }, { pic: 'hha6', ticks: 40, cue: ['hgrowl'] }] },
  spring: { steps: [{ pic: 'hha6', ticks: 9, cue: ['hgrowl'] }, { pic: 'hha7', ticks: 17 }] },
  leap: { loop: true, steps: [{ pic: 'hha8', ticks: 7, cue: ['hleap'], hit: BITE }, { pic: 'hha9', ticks: 99, cue: ['hbite'], hit: BITE }] },
  skid: { steps: [{ pic: 'hha10', ticks: 6, move: 12, cue: ['hstep'] }, { pic: 'hha11', ticks: 20, move: 16, cue: ['skid'] }] },
  hurt: { steps: [{ pic: 'hhb4', ticks: 9, cue: ['hhurt'], move: -9 }, { pic: 'hhb3', ticks: 12, cue: ['hstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'hhb5', ticks: 5, cue: ['hhurt'] }, { pic: 'hhb6', ticks: 5 }, { pic: 'hhb7', ticks: 99 }] },
  floor: { steps: [{ pic: 'hhb8', ticks: 24, cue: ['body'], safe: true }, { pic: 'hhb2', ticks: 9, cue: ['hstep'], safe: true }, { pic: 'hhb3', ticks: 9 }] },
  dying: { steps: melt('hhb', 8, 'hdie', 16) },
};

export const whaler: Record<string, Move> = {
  rise: { steps: lift('wb', 0, 2, 14, 'waim') },
  walk: { loop: true, stride: 41, rest: [4, 10], steps: run('ww', 0, 11, 4, { 0: { cue: ['fstep'] }, 6: { cue: ['fstep'] } }) },
  stand: { loop: true, steps: run('ws', 0, 3, 16, { 0: { cue: ['fstep'] } }) },
  /** A long, honest wind-up. On `wa8` the harpoon leaves his hand (foes.ts takes it from there). */
  cast: { steps: [{ pic: 'wa6', ticks: 15, cue: ['waim'] }, { pic: 'wa7', ticks: 21, move: -5 }, { pic: 'wa8', ticks: 6, move: 6, cue: ['wthrow'] }, { pic: 'wa9', ticks: 14 }] },
  /** Hand over hand, until it is back. */
  haul: { loop: true, steps: [{ pic: 'wa10', ticks: 14, cue: ['wrope'] }, { pic: 'wa11', ticks: 13 }, { pic: 'wa10', ticks: 14 }, { pic: 'wa11', ticks: 13 }] },
  stab: {
    steps: [
      { pic: 'wb3', ticks: 21, cue: ['waim'], move: -4 }, { pic: 'wb4', ticks: 6, move: 12, cue: ['wstab'], hit: { dmg: 10, from: 0, to: 52, depth: 11, push: 3.4, stop: 6, shake: 3 } },
      { pic: 'wb5', ticks: 22, cue: ['fstep'] },
    ],
  },
  hurt: { steps: [{ pic: 'wb6', ticks: 15, cue: ['whurt'], move: -9 }, { pic: 'ws0', ticks: 6, cue: ['fstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'wb7', ticks: 99, cue: ['whurt'] }] },
  floor: { steps: [{ pic: 'wb8', ticks: 26, cue: ['body'], safe: true }, { pic: 'wb1', ticks: 10, cue: ['frise'], safe: true }, { pic: 'wb2', ticks: 10 }] },
  dying: { steps: [{ pic: 'wb6', ticks: 6, cue: ['whurt'], safe: true }, ...melt('wb', 8, 'wdie', 15)] },
};

const RAM: Hit = { dmg: 13, from: 0, to: 34, depth: 14, push: 6, lift: 3.2, stop: 9, shake: 7, breaks: true };
export const bearer: Record<string, Move> = {
  rise: { steps: lift('bb', 0, 2, 16, 'dstep') },
  walk: { loop: true, stride: 52, rest: [4, 10], steps: run('bw', 0, 11, 7, { 0: { cue: ['dstep'], shake: 1 }, 6: { cue: ['dstep'], shake: 1 } }) },
  stand: { loop: true, steps: run('bs', 0, 3, 18, { 0: { cue: ['dstep'] } }) },
  /** He sinks behind the door, then comes down the street with it. A guard does not hold him, but a guard raised in the last moment does. */
  charge: {
    steps: [
      { pic: 'ba6', ticks: 30, cue: ['dcharge'], move: -5 },
      ...Array.from({ length: 12 }, (_, i): Step => ({ pic: 'br' + i % 8, ticks: 3, move: 13, hit: RAM, cue: i % 4 ? undefined : ['dstep'] })),
      { pic: 'ba9', ticks: 12, move: 16, hit: RAM, cue: ['dram'] }, { pic: 'bb5', ticks: 34 },
    ],
  },
  chop: {
    steps: [
      { pic: 'ba10', ticks: 25, cue: ['dlift'] }, { pic: 'ba11', ticks: 7, move: 8, cue: ['dchop'], shake: 4, hit: { dmg: 14, from: 0, to: 50, depth: 13, push: 4, stop: 8, shake: 5 } }, { pic: 'ba11', ticks: 20 },
      { pic: 'bs0', ticks: 8, cue: ['dstep'] },
    ],
  },
  /** A cut from the front ends in the wood. */
  block: { steps: [{ pic: 'bb3', ticks: 12, cue: ['dclang'], move: -4 }] },
  /** The door has been struck aside: now he can be hurt. */
  open: { steps: [{ pic: 'bb4', ticks: 12, cue: ['dbreak'], move: -10 }, { pic: 'bb5', ticks: 74 }, { pic: 'bs0', ticks: 8, cue: ['dstep'] }] },
  hurt: { steps: [{ pic: 'bb6', ticks: 16, cue: ['dhurt'], move: -5 }] },
  thrown: { loop: true, steps: [{ pic: 'bb7', ticks: 99, cue: ['dhurt'] }] },
  floor: { steps: [{ pic: 'bb8', ticks: 32, cue: ['body', 'dstep'], safe: true, shake: 4 }, { pic: 'bb1', ticks: 13, cue: ['frise'], safe: true }, { pic: 'bb2', ticks: 13 }] },
  dying: { steps: [{ pic: 'bb6', ticks: 8, cue: ['dhurt'], safe: true }, ...melt('bb', 8, 'ddie', 20)] },
};
