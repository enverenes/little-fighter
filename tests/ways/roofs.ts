// How the test player gets through the village: src/papa/roofs.ts. Null: he plays on as he does everywhere else.
import { CELL } from '../../src/papa/land';
import { LOADS, STACK, type Roofs } from '../../src/papa/roofs';
import { climber, type Again, type Goal } from './heights';

/** The load hangs on his side, or on the other. */
const side = (n: number, way: 1 | -1) => (r: Roofs) => (r.land.slab('load' + n)!.x + LOADS[n].w / 2 - LOADS[n].x) * way < -9;
export const WAY: readonly Goal<Roofs>[] = [
  { x: -6, y: 2 }, { x: 3, y: 5, from: -5 }, { x: 11.5, y: 5 }, { x: 20.5, y: 5, from: 13 }, { x: 27.5, y: 5, from: 23 }, { x: 33.5, y: 5, from: 28.2 }, { x: 40.5, y: 8, from: 35, on: 'load0', waits: side(0, 1) }, { x: 47.4, y: 10, from: 40.5, waits: side(0, -1) },
  { x: 50, y: 12, from: 47.6 }, { x: 58, y: 10 }, { x: 61, y: 12, from: 59 }, { x: 70, y: 10 }, { x: 83, y: 10 }, { x: 99, y: 10 }, { x: 100.4, y: 10, does: { x: STACK.x + STACK.w / 2, done: r => r.stack.down } }, { x: 113, y: 11.8, from: 103, on: 'bridge' }, { x: 126, y: 10 },
  { x: 140, y: 10 }, { x: 153, y: 10 }, { x: 156, y: 14, from: 155.6 }, { x: 163, y: 18, from: 158.2 }, { x: 156.5, y: 21, from: 160.8 }, { x: 154.4, y: 25, from: 155.8 }, { x: 162.4, y: 29, from: 156.2 }, { x: 167, y: 29 },
  { x: 173, y: 27, from: 167.2, on: 'load1', waits: side(1, 1) }, { x: 180.4, y: 26, from: 173, on: 'load2', waits: side(2, 1) }, { x: 188.4, y: 24, from: 180.4, waits: side(2, -1) }, { x: 209, y: 24 },
];
const AGAIN: readonly Again[] = [];
/** First he takes his sword. At the end he does what there is to do there, and goes. */
export const play = (rnd: () => number, skill: number) => climber<Roofs>(rnd, skill, WAY, AGAIN, (r, w, h, p) => {
  if (w.surf && !w.surf.taken) { p.x = 1; p.attack = w.tick % 14 === 0 && h.x > -13 * CELL; return p; }
  return h.at === 24 * CELL && h.x > 207 * CELL ? null : undefined;
});
