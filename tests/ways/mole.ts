// How the test player gets along the road out to the prison: src/papa/mole.ts. Null: he plays on as he does everywhere else.
import { BRAND } from '../../src/papa/lamps';
import { CELL } from '../../src/papa/land';
import { BEACON } from '../../src/papa/beacon';
import { DRAW, HEAP, POSTS, WAVES, type Mole } from '../../src/papa/mole';
import type { Pad, World } from '../../src/papa/world';
import { climber, type Goal } from './heights';

const lit = (n: number) => (r: Mole) => r.lamps.all[n].lit >= 0, hot = (part: number) => (r: Mole) => r.w.hot > BRAND.burns * part, dry = (r: Mole) => r.breaker.level < 150 && r.breaker.part === 'out' && r.breaker.t < 120;
/** The sea is far away, and will be for as long as he needs for the next piece. */
const quiet = (r: Mole) => !r.breaker.near && r.breaker.part !== 'draws';
export const WAY: readonly Goal<Mole>[] = [
  { x: 15, y: 15, does: { x: POSTS[0][0], done: hot(.5) } }, { x: 26, y: 15, does: { x: POSTS[1][0], done: lit(1) } }, { x: 28.4, y: 15, does: { x: HEAP.x, done: r => !r.land.slab('heap')!.on } }, { x: 43.6, y: 15 }, { x: 49.4, y: 16, from: 44.6, does: { x: POSTS[2][0], done: r => lit(2)(r) || r.w.hot <= 0 } }, { x: 53, y: 16 }, { x: 58.6, y: 15, from: 53.6 },
  { x: 61.4, y: 19, from: 59.4 }, { x: 64, y: 22, from: 62 }, { x: 68, y: 15, waits: quiet }, { x: 71, y: 19, from: 68 }, { x: 76, y: 15, waits: quiet }, { x: 79, y: 19, from: 76 }, { x: 84.8, y: 15, waits: quiet }, { x: 88, y: 19, from: 85 }, { x: 92.6, y: 15, waits: r => r.breaker.part === 'draws' || dry(r) }, { x: 97, y: 7, waits: dry },
  { x: 102, y: 10, from: 99.4 }, { x: 104.6, y: 13, from: 102.2 }, { x: 107.2, y: 7, waits: dry }, { x: 113, y: 10, from: 107.4 }, { x: 115.6, y: 13, from: 113.2 }, { x: 119, y: 7, waits: dry }, { x: 122, y: 10, from: 119.6 }, { x: 124.4, y: 13, from: 122.2 }, { x: 126.8, y: 15, from: 125 },
  { x: 129.4, y: 15 }, { x: 144, y: 15 }, { x: 149, y: 19, from: 145 }, { x: 142.6, y: 23, from: 147 }, { x: 148.4, y: 27, from: 144 }, { x: 149.4, y: 27, does: { x: 150.6 * CELL, done: hot(.4) } }, { x: 142.6, y: 30, from: 147.8 }, { x: 143, y: 34, from: 142.6 }, { x: 145.4, y: 34, does: { x: BEACON.x, done: r => r.beacon.on >= 0 } },
  { x: 155, y: 34 }, { x: 158, y: 28 }, { x: 162, y: 22 }, { x: 163.2, y: 15 }, { x: 169, y: 15, from: 163.6 }, { x: 172.6, y: 15 }, { x: 176, y: 18, from: 172.8 }, { x: 183, y: 15 }, { x: 186, y: 15 }, { x: 191.6, y: 15, from: 186.6 }, { x: 194.4, y: 15 }, { x: 197.4, y: 18, from: 194.6 }, { x: 201, y: 15 }, { x: 206.6, y: 15 }, { x: 209, y: 19, from: 206.8 }, { x: 212, y: 15 },
  { x: 219.4, y: 15 }, { x: 224.4, y: 16, from: 219.6 }, { x: 227.6, y: 16 }, { x: 229.9, y: 16, from: 227.7, on: 'rot0' }, { x: 233.3, y: 15, on: 'rot1', from: 229.9 }, { x: 236.6, y: 15, from: 233.3 }, { x: 239.4, y: 15 }, { x: 244, y: 17, from: 239.6 }, { x: 247, y: 19, from: 244.8 }, { x: 250, y: 22, from: 247.2 },
  { x: 254.2, y: 22, does: { x: 255.4 * CELL, done: r => r.w.hot > 0 || r.ends >= 0 } }, { x: 257, y: 22, does: { x: POSTS[6][0], done: r => r.ends >= 0 } }, { x: 267, y: 22 },
];
/** Whoever has let his fire go out walks back to the last lamp that burns before he does anything with it. In the light of the great lamp he goes as fast as that does. */
export const play = (rnd: () => number, skill: number) => {
  const goes = climber<Mole>(rnd, skill, WAY, [], (r, w, h, p) => {
    if (r.throng.holds && h.y <= 0) { p.attack = w.tick % 5 === 0; return p; } const at = h.at! / CELL;
    if (at === 15 && h.x < HEAP.x && w.hot <= 0 && r.land.slab('heap')!.on && h.x > POSTS[0][0] + 30) { const l = r.lamps.all[1].lit >= 0 ? POSTS[1][0] : POSTS[0][0], d = l - 14 - h.x; if (Math.abs(d) > 8) p.x = Math.sign(d); else p.attack = w.tick % 16 === 0; if (!p.x && h.face < 0) p.x = .4; return p; }
    if (at === 15 && h.x > 126 * CELL && h.x < DRAW.x && r.draw < 0) { // the lamp whose rope holds the bridge
      if (w.hot > 0) { const d = DRAW.rope.x - 26 - h.x; if (Math.abs(d) > 6) p.x = Math.sign(d) * .7; else if (h.face < 0) p.x = .4; else p.attack = w.tick % 16 === 0; return p; } const f = 128 * CELL, d = f + 36 - h.x; if (h.move !== 'idle' && !/^(run|walk|land)/.test(h.move)) { p.jump = r.hearths.lit[1] >= 0 && h.move === 'sits' && w.tick % 40 === 0; return p; } if (Math.abs(d) > 5) p.x = Math.sign(d) * .6; else if (h.face > 0) p.x = -.4; else if (r.hearths.lit[1] < 0) p.z = -1; else p.attack = w.tick % 16 === 0; return p;
    }
    if (r.draw >= 0 && r.draw < DRAW.falls) return p; const s = r.beacon.spot; if (at === 15 && r.beacon.on > 0 && h.x > 154 * CELL && h.x < 162 * CELL && h.y <= 0 && !r.throng.all.some(d => d.wild > 0) && (s === null || Math.abs(s - h.x) > 50 && s > h.x)) return p; return undefined;
  });
  return (w: World): Pad | null => goes(w);
};
void WAVES;
