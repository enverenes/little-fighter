import assert from 'node:assert/strict';
import test from 'node:test';
import { Gore } from '../src/papa/gore';
import type { Ink } from '../src/papa/ink';

/** Paper that only remembers where somebody has put a dot. */
const paper = () => { const dots = new Map<string, number>(), color = (s: string) => parseInt(s.slice(1), 16); return { dots, ink: { color, seen: color, dot: (x: number, y: number, c: number) => { assert.ok(Number.isInteger(x) && Number.isInteger(y), `half a dot at ${x}, ${y}`); dots.set(`${x},${y}`, c); } } as unknown as Ink }; };
const on = (g: Gore, ticks: number, bare?: (x: number, y: number) => boolean) => { for (let i = 0; i < ticks; i++) g.tick(bare); };
const heights = (dots: Map<string, number>) => [...dots.keys()].map(k => +k.split(',')[1]);

test('it leaves him on the way the blow went, comes down where he stands, and stays there', () => {
  for (const way of [1, -1]) {
    const g = new Gore(); g.burst('blood', 300, 250, 300, way, 2); on(g, 6); assert.ok(g.drops.length > 60, `${g.drops.length}`); assert.ok(g.drops.filter(d => (d.x - 300) * way > 0).length > g.drops.length * .7, 'most of it goes with the blade');
    on(g, 240); assert.equal(g.drops.length, 0, 'nothing hangs in the air'); assert.ok(g.stains > 60, `${g.stains}`); const p = paper(); g.lying(p.ink, 0); for (const y of heights(p.dots)) assert.ok(y > 285 && y < 325, `${y}`);
  }
});
test('it is whole dots from the first to the last tick', () => {
  const g = new Gore(); for (const f of [1, 2, 3, 4] as const) g.burst('blood', 200 + f * 40.37, 240.6, 300.2, 1, f); g.burst('sea', 100.4, 230, 299, -1, 3); g.cloud('blood', 320.5, 180.2, 30); const p = paper(); for (let i = 0; i < 200; i++) { g.tick(); g.lying(p.ink, 0); g.flying(p.ink, 0, true); g.flying(p.ink, 0, false); } assert.ok(p.dots.size > 500);
});
test('a harder blow gives more of it', () => {
  const all = ([1, 2, 3, 4] as const).map(f => { let n = 0; for (let i = 0; i < 6; i++) { const g = new Gore(); g.burst('blood', 300, 250, 300, 1, f); on(g, 240); n += g.stains; } return n; }); for (let i = 1; i < all.length; i++) assert.ok(all[i] > all[i - 1], all.join());
});
test('it grows dark, goes out dot by dot, and the street never drowns in it', () => {
  const g = new Gore(), look = () => { const p = paper(); g.lying(p.ink, 0); const c = [...p.dots.values()]; return c.reduce((a, n) => a + (n >> 16), 0) / c.length; }; g.burst('blood', 300, 250, 300, 1, 3); on(g, 120); const fresh = look(), most = g.stains; on(g, 700); assert.ok(look() < fresh, 'darker'); on(g, 700); assert.ok(g.stains > 0 && g.stains < most, `${g.stains} of ${most}`); on(g, 3000); assert.equal(g.stains, 0);
  for (let i = 0; i < 40; i++) { g.burst('blood', 40 + i * 14, 250, 270 + i % 8 * 8, 1, 4); on(g, 12); } assert.ok(g.stains <= 1900, `${g.stains}`);
});
test('over the sea nothing stays, under water it hangs there, and where the ground breaks away it goes too', () => {
  const sea = new Gore(); sea.burst('blood', 300, 250, 300, 1, 3, false); on(sea, 240); assert.equal(sea.stains + sea.drops.length, 0); const deep = new Gore(); deep.cloud('blood', 300, 180, 60); on(deep, 30); const ys = deep.drops.map(d => d.y); assert.ok(ys.length > 30 && Math.max(...ys) < 240, 'it does not fall'); on(deep, 300); assert.equal(deep.stains + deep.drops.length, 0);
  const g = new Gore(); g.burst('blood', 300, 250, 300, 1, 3); on(g, 120); assert.ok(g.stains > 0); on(g, 12, () => true); assert.equal(g.stains, 0); g.burst('blood', 300, 250, 300, 1, 3); on(g, 60); g.fresh(); assert.equal(g.stains + g.drops.length, 0, 'a new place is clean');
});
test('what is thrown over the paper grows, and is the same every time', () => {
  const shot = (grow: number, seed: number) => { const p = paper(); new Gore().paper(p.ink, 300, 180, 1, 1, grow, seed); return p.dots; }; const half = shot(.3, 4), full = shot(1, 4); assert.ok(half.size > 20 && full.size > half.size * 1.2, `${half.size} ${full.size}`); assert.deepEqual([...shot(1, 4)], [...full]); assert.notDeepEqual([...shot(1, 5)], [...full]);
});
