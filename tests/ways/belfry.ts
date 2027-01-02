// How the test player gets through: src/papa/belfry.ts. Null: he plays on as he does everywhere else.
import { CRACK, LEVER, TOP, WHEEL, type Belfry } from '../../src/papa/belfry';
import { CELL } from '../../src/papa/land';
import { climber, type Again, type Goal } from './heights';

const lamp = (r: Belfry) => r.land.slab('lamp')!, near = (r: Belfry, side: 1 | -1) => r.lain >= 0 || (lamp(r).x + 31 - 96 * CELL) * side < -9;
/** The seat of the wheel that comes up on his side and is just at his height. */
const seat = (r: Belfry) => r.land.slabs.filter(s => s.id.startsWith('seat') && s.x + s.w / 2 < WHEEL.x - 30).sort((a, b) => Math.abs(a.top - 66 * CELL) - Math.abs(b.top - 66 * CELL))[0];
export const WAY: readonly Goal<Belfry>[] = [
  { x: 12, y: 5 }, { x: 18.6, y: 5, from: 12.3 }, { x: 24, y: 7, from: 21.4 }, { x: 28.6, y: 5 }, { x: 34.4, y: 6, from: 30.4 }, { x: 39.4, y: 7, from: 35.3 }, { x: 45, y: 5, from: 40.3 }, { x: 53.4, y: 11, from: 49.3 }, { x: 58, y: 5 },
  { x: 78.6, y: 5 }, { x: 81.4, y: 7, from: 78.8 }, { x: 86, y: 9, from: 82.2 }, { x: 86.6, y: 12, from: 86 }, { x: 90.6, y: 12 }, { x: 96, y: 12, from: 91.2, on: 'lamp', waits: r => near(r, 1) }, { x: 98.1, y: 5, takes: r => r.w.gifts.has('chain') }, { x: 104.6, y: 12, from: 100.4, flies: 1 },
  { x: 109.6, y: 12, does: { x: LEVER.x, done: r => r.lever >= 0 } }, { x: 104, y: 12 }, { x: 104, y: 5, drops: true }, { x: 113, y: 5 }, { x: 123, y: 5, waits: r => !r.land.slab('gate')!.on },
  { x: 128.6, y: 8, from: 125.4 }, { x: 137.4, y: 11, from: 132.3 }, { x: 133.8, y: 14, from: 136.8 }, { x: 125.6, y: 17, from: 129.8 }, { x: 128, y: 20, from: 126.2 }, { x: 135.8, y: 20, from: 130.2, on: 'weight', waits: r => r.ride === 0 },
  { x: 129.6, y: 33, from: 134.2, waits: r => r.ride === 2 }, { x: 137.4, y: 33 }, { x: 140.3, y: 36, from: 137.4 }, { x: 135.8, y: 39, from: 139.4 }, { x: 140, y: 42, from: 136.4 }, { x: 142.4, y: 45, from: 139.6 }, { x: 144.8, y: 45, does: { x: CRACK.x, done: r => r.crack >= 0 } }, { x: 147.6, y: 45 },
  { x: 137.4, y: 48, from: 141.6 }, { x: 130.6, y: 51, from: 134.6 }, { x: 135.4, y: 54, from: 131.4 }, { x: 142.4, y: 57, from: 138.4 }, { x: 135.6, y: 62, from: 141.6 },
  { x: 125, y: 65, from: 124 }, { x: 129.6, y: 66, from: 126.2, on: 'seat', slab: seat, waits: r => { const s = seat(r); return !!s && Math.abs(s.top - 66 * CELL) < 24; } }, { x: 125, y: 72, from: 129.8, waits: r => r.w.hero.at! > 69.4 * CELL }, { x: 127, y: 78, from: 124.4 }, { x: 132, y: 78 },
];
const AGAIN: readonly Again[] = [{ x: 89.6, y: 5, lo: 76, hi: 114, to: [86, 9] }];
/** Out from under a falling bell; everything else he does as he does everywhere. */
export const play = (rnd: () => number, skill: number) => climber<Belfry>(rnd, skill, WAY, AGAIN, (r, w, h, p) => { if (!w.giant) return undefined; const b = r.bells.loose; if (r.part === 2) { const q = w.yard!.get('bell'); if (q && !w.scene) { const d = q.x - h.x, way = Math.sign(d) || 1; if (Math.abs(d) > 40 || h.face !== way) p.x = way; else p.attack = w.tick % 23 === 0; return p; } return r.brims >= 0 && !w.quiet ? null : p; } if (!b || b.s === 'gives' && b.t < 8 + (1 - skill) * 40 || Math.abs(h.x - b.x) > 46 || h.y > 0) return null; p.x = b.x < 120.5 * CELL + 46 ? 1 : b.x > 147.5 * CELL - 46 ? -1 : Math.sign(h.x - b.x) || 1; return p; });
export { TOP };
