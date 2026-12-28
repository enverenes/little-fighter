// How the test player gets through the marsh: src/papa/marsh.ts. Null: he plays on as he does everywhere else.
import { CELL } from '../../src/papa/land';
import { BOAT, LOADS, TREE, type Marsh } from '../../src/papa/marsh';
import type { Pad, World } from '../../src/papa/world';
import { climber, type Again, type Goal } from './heights';

const side = (n: number, way: 1 | -1) => (r: Marsh) => (r.land.slab('load' + n)!.x + LOADS[n].w / 2 - LOADS[n].x) * way < -6, floats = (n: number) => (r: Marsh) => r.canes.mats[n].slab.on && r.canes.mats[n].deep < 9;
export const WAY: readonly Goal<Marsh>[] = [
  { x: 2, y: 5 }, { x: 13.4, y: 7, from: 11.2 }, { x: 23, y: 5 }, { x: 29, y: 2.9, on: 'mat0', from: 25.2, waits: floats(0) }, { x: 37, y: 5, from: 32, waits: () => true }, { x: 40.2, y: 5 }, { x: 46, y: 2.9, on: 'mat1', from: 42.2, waits: floats(1) }, { x: 53.4, y: 6, from: 49, waits: () => true }, { x: 60, y: 5, from: 54.7 },
  { x: 62, y: 8, from: 60.3 }, { x: 65.2, y: 10, from: 62.7 }, { x: 74, y: 10 }, { x: 78, y: 10, from: 74.6, on: 'load0', waits: side(0, 1) }, { x: 82, y: 10, from: 78, waits: side(0, -1) }, { x: 87, y: 10 }, { x: 91.4, y: 6 }, { x: 96, y: 3.3, from: 92.7, on: 'punt', waits: r => r.punt.slab.x < BOAT.x + 4 }, { x: 137, y: 5, from: 134, waits: r => r.punt.slab.x > BOAT.to - BOAT.w - 24 },
  { x: 139.5, y: 9, from: 137.4 }, { x: 144.4, y: 12.6, from: 140.7, on: 'load1', waits: side(1, 1) }, { x: 151, y: TREE.boughs[0][2] / CELL, from: 145 }, { x: 144, y: TREE.boughs[1][2] / CELL, from: 149.4 }, { x: 136.4, y: 26.8, from: 140.4, on: 'load2', waits: side(2, -1) }, { x: 143, y: TREE.boughs[3][2] / CELL, from: 137, waits: side(2, -1) },
  { x: 150.6, y: TREE.boughs[4][2] / CELL, from: 146.6 }, { x: 150.6, y: TREE.boughs[4][2] / CELL, does: { x: TREE.knot[0], done: r => r.bole.cut >= 0 } }, { x: 180, y: 14, waits: r => r.bole.down }, { x: 194.4, y: 14, from: 192 }, { x: 203.6, y: 14, from: 201 }, { x: 211, y: 14 },
];
const AGAIN: readonly Again[] = [{ x: 191.6, y: 9, lo: 190, hi: 193, to: [194.4, 14] }, { x: 200.6, y: 9, lo: 199, hi: 202, to: [203.6, 14] }, { x: 151, y: 5, lo: 141, hi: 158, to: [139.5, 9] }];
/** What stands in his way he cuts. In the field he fights as he does everywhere else. */
export const play = (rnd: () => number, skill: number) => {
  const goes = climber<Marsh>(rnd, skill, WAY, AGAIN, (r, _w, h) => h.at === 14 * CELL && h.x > 209 * CELL && r.part !== 'way' ? null : undefined);
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Marsh, h = w.hero, p = goes(w); if (w.scene || h.hp <= 0 || h.y > 0 || h.grip || r.fell >= 0) return p; const on = r.land.on(h) === r.punt.slab; if (on && w.foes().some(f => f.at === h.at && Math.abs(f.x - h.x) < 120)) return null; const s = p?.x ? Math.sign(p.x) : on ? 1 : h.face;
    const c = r.canes.all.find(q => !q.cut && (on ? q.at < h.at! : Math.abs(q.at - h.at!) < 1) && (q.x - h.x) * s > 0 && (q.x - h.x) * s < (on ? 150 : 46)); if (!c || !p && (r.part !== 'field' && r.part !== 'post' || w.foes().some(f => Math.abs(f.x - h.x) < 150))) return p;
    const q: Pad = { ...(p ?? { x: 0, z: 0, attack: false, guard: false, jump: false, rage: false, swap: false }), jump: false, x: 0 }; if (on && Math.abs(c.x - h.x) > 46) q.x = r.punt.slab.x + BOAT.w - 12 > h.x ? s : 0; else if (h.face !== s) q.x = s * .4; else q.attack = w.tick % 13 === 0; return q;
  };
};
