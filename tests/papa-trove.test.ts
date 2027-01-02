import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad, type Place } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import type { Trove } from '../src/papa/trove';
import { ROADS, roads } from '../src/papa/roads';
import { FRESH, mend, owes } from '../src/papa/save';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const trove = (w: World) => (w.stretch as unknown as { trove: Trove }).trove;
/** Where each of it hangs over his head: its ring, what lies behind it, and from where to where he can stand below. */
const HIGH = [['roofs', 0, 'anchor', 158, 168, 28, 30], ['marsh', 0, 'word', 238, 250, 13, 15], ['hulk', 0, 'cord', 44, 58, 29, 34]] as const;
function there(place: Place, gifts: readonly string[], wave: number) { const w = new World(place, { seed: 4, wave, gifts, back: true }); w.actors.splice(0, w.actors.length, w.hero); return w; }
/** Every place on the ground there from which he might try it. */
function spots(w: World, x0: number, x1: number, y0: number, y1: number) { const l = w.land!, all: [number, number][] = []; for (let x = x0; x <= x1; x += .5) { const at = l.under(x * CELL, y1 * CELL, 8); if (at >= y0 * CELL && !l.blocked(x * CELL, at + 1, 8, 50)) all.push([x * CELL, at]); } return all; }
function tries(w: World, x: number, at: number, way: number, how: (i: number) => Partial<Pad>, over: number) { const h = w.hero, l = w.land!; l.stands(h, x, at); h.y = h.vy = h.vx = 0; h.hook = undefined; h.hp = h.max; w.set(h, 'idle'); h.face = way as 1; w.step(REST); for (let i = 0; i < 110; i++) { w.step(press(how(i))); if (h.y <= 0 && h.at! >= over) return true; } return false; }

for (const [place, ring, what, x0, x1, y0, y1] of HIGH) {
  test(`${place}: with the chain he gets up to the ${what}, and it is his; without it nobody gets there`, () => {
    const w = there(place, ['chain'], place === 'hulk' ? 6 : place === 'marsh' ? 5 : 3), t = trove(w), i = t.all.findIndex(q => q.what === what), q = t.all[i], over = q.y * CELL - 1, r = w.land!.rings[ring]; let up = 0; const all = spots(w, x0, x1, y0, y1); assert.ok(all.length > 3, 'nowhere to stand');
    for (const [x, at] of all) for (const wait of [2, 14]) { const way = Math.sign(r.x - x) || 1; if (tries(w, x, at, way, n => n < wait ? { jump: n === 0 && wait > 2, x: way } : n < wait + 3 ? { guard: true, jump: true, x: way } : { x: Math.abs(w.hero.x - q.x * CELL) > 8 ? Math.sign(q.x * CELL - w.hero.x) : 0 }, over)) up++; }
    assert.ok(up > all.length / 2, `only ${up} of ${all.length * 2}`);
    if (t.got[i] < 0) { for (let n = 0; n < 200 && Math.abs(w.hero.x - q.x * CELL) > 6; n++) w.step(press({ x: Math.sign(q.x * CELL - w.hero.x) })); w.beats = []; for (let n = 0; n < 90 && t.got[i] < 0; n++) w.step(press({ attack: n % 20 === 5 })); } assert.ok(t.got[i] >= 0, 'he stands there and has nothing');
    const v = there(place, [], place === 'hulk' ? 6 : place === 'marsh' ? 5 : 3); for (const [x, at] of spots(v, x0, x1, y0, y1)) for (const way of [1, -1]) for (const dash of [0, 10, 18, 26]) assert.ok(!tries(v, x, at, way, n => ({ x: n < 6 && dash % 4 ? 0 : way, jump: n < 14 || n > 20 && n < 24, guard: !!dash && n >= dash && n < dash + 3, attack: dash === 18 && n > 30 && n < 34, z: n > 30 ? -1 : 0 }), over), `up without the chain from ${x / CELL}`);
  });
}
test('on the deck of the ship in the marsh he can go to and fro, and the place only ends for him down on the road', () => {
  const w = there('marsh', ['chain'], 5), h = w.hero; w.land!.stands(h, 245 * CELL, 21.8 * CELL); w.beats = []; for (let i = 0; i < 90; i++) w.step(press({ x: h.x < 249.5 * CELL ? 1 : -1 })); assert.ok(!w.over && trove(w).got[0] >= 0, `${h.x / CELL}`);
});
test('the short blade lies in the hold, and what he has fetched once is not there again', () => {
  const w = there('hulk', [], 1), t = trove(w), i = t.all.findIndex(q => q.what === 'shard'); w.land!.stands(w.hero, (t.all[i].x - .4) * CELL, t.all[i].y * CELL); const said: string[] = []; for (let n = 0; n < 160; n++) { w.beats = []; w.step(press({ attack: n % 20 === 5 })); for (const b of w.beats) if (b.k === 'gets') said.push(b.of); }
  assert.deepEqual(said, ['hulk:shard']); assert.ok(w.two.all(w).includes('shard')); const v = new World('hulk', { seed: 4, wave: 1, trove: said }); assert.ok(!v.yard!.get('shard')); assert.equal(trove(v).got[i], 999);
});
test('a word he has found is one more to give, and the save keeps it', () => {
  const s = mend({ ...structuredClone(FRESH), trove: ['marsh:word', 'marsh:word', 'x:y', 3] } as never); assert.deepEqual(s.trove, ['marsh:word']); assert.equal(owes(s), 1); assert.equal(owes(FRESH), 0);
});
test('every fire of the road stands where he begins there, and whoever comes back finds those who wait but none of the great ones and no film', () => {
  for (const [road, [, part]] of Object.entries(ROADS)) { const place = road.slice(0, -1) as Place, w = new World(place, { seed: 5, wave: part, back: true, fires: [road], gifts: ['chain'] }), s = w.stretch as unknown as { hearths: { at: number } }; assert.equal(place + s.hearths.at, road); assert.ok(w.actors.length > 3, road); for (let i = 0; i < 400; i++) w.step(REST); assert.ok(!w.scene && !w.mender && !w.giant && w.hero.hp > 0, road); }
  assert.deepEqual(roads(['roofs0', 'mole0', 'belfry1'], 'belfry1'), ['roofs0']);
});
test('at the end of a place he has come back to the way is open', () => {
  for (const [place, wave, x, y] of [['roofs', 3, 0, 24], ['marsh', 5, 0, 14], ['hulk', 6, 108, 33], ['belfry', 5, 145, 78]] as const) { const w = there(place, ['chain'], wave), h = w.hero; const X = x ? x * CELL : w.wide - 90, at = x ? w.land!.under(X, (y + 4) * CELL, 8) : w.land!.under(X, 60 * CELL, 8); w.land!.stands(h, X, at); let out = false; for (let i = 0; i < 300 && !out; i++) { w.beats = []; w.step(press({ x: 1 })); out = w.beats.some(b => b.k === 'cleared'); } assert.ok(out, `${place}: ${h.x / CELL}, ${h.at! / CELL}`); }
});
