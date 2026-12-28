// How the test player gets through the ship: src/papa/hulk.ts. Null: he plays on as he does everywhere else.
import { CELL } from '../../src/papa/land';
import { HALL, LASH, SPARS, type Hulk } from '../../src/papa/hulk';
import type { Pad, World } from '../../src/papa/world';
import { climber, type Again, type Goal } from './heights';

const cask = (n: number) => (r: Hulk) => r.casks[n].d < 5;
export const WAY: readonly Goal<Hulk>[] = [
  { x: 11, y: 5 }, { x: 17.4, y: 7, from: 13.2, on: 'web0' }, { x: 23, y: 12, from: 17.4 }, { x: 28.6, y: 12 }, { x: 41, y: 9, from: 38.4 }, { x: 45, y: 9 }, { x: 58, y: 5 },
  { x: 63.4, y: 4.4, from: 59.3, on: 'cask0', waits: cask(0) }, { x: 67.5, y: 4.4, from: 63.4, on: 'cask1', waits: cask(1) }, { x: 71.6, y: 4.4, from: 67.5, on: 'cask2', waits: cask(2) }, { x: 75.4, y: 5, from: 71.6, waits: () => true },
  { x: 92.6, y: 5 }, { x: 98.2, y: 5, from: 93.2 }, { x: 101.6, y: 5, on: 'grate' }, { x: 101.5, y: 21, waits: r => r.hoist === 'up' }, { x: 81.4, y: 21 }, { x: 80, y: 21, does: { x: 79.1 * CELL, done: r => r.gun.part !== 'waits' } }, { x: 57.4, y: 21, waits: r => r.gun.part === 'rests' }, { x: 49.4, y: 21 }, { x: 11.4, y: 21 },
  { x: 7.5, y: 23, from: 10.9, on: 'web3' }, { x: 14.6, y: 30, from: 7.5 }, { x: 18, y: 30 }, { x: 23.5, y: 31, from: 18.4, on: 'web4' }, { x: 29, y: 37, from: 23.5 }, { x: 33.4, y: 37 }, { x: 36.4, y: 31 }, { x: 80.4, y: 31 },
];
const AGAIN: readonly Again[] = [{ x: 34, y: 5, lo: 30, hi: 40, to: [41, 9] }];
/** On the grating he strikes the lashing. In her net he goes for her, up on a yard too when she hangs over it. */
export const play = (rnd: () => number, skill: number) => {
  const goes = climber<Hulk>(rnd, skill, WAY, AGAIN, (r, w, h, p) => {
    if (r.part === 'net') return null; if (h.move === 'caught') { p.attack = w.tick % 5 === 0; return p; }
    if (h.at === 5 * CELL && r.land.on(h)?.id === 'grate' && h.y <= 0 && r.hoist === 'waits') { const d = LASH.x - 36 - h.x; if (Math.abs(d) > 6) p.x = Math.sign(d) * .6; else if (h.face < 0) p.x = .4; else p.attack = w.tick % 13 === 0; return p; }
    if (r.hoist === 'goes') return p; return undefined;
  });
  return (w: World): Pad | null => { const p = goes(w); return p; };
};
void HALL; void SPARS;
