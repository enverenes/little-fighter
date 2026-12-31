import assert from 'node:assert/strict';
import test from 'node:test';
import { deep, STAR } from '../src/papa/hard';
import { GROWS } from '../src/papa/grown';
import { REST, World, type Pad } from '../src/papa/world';
import { across, fits, forkOf, IRON, OATHS, type Limb, type Oath } from '../src/papa/sworn';
import { FLOATS, LIMBS, VOWS, Vows } from '../src/papa/vows';
import { beaten, FRESH, mend, owes } from '../src/papa/save';
import { POINTS } from '../src/papa/save';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const go = (v: Vows, n: number, p: Pad = REST) => { const given: Oath[] = []; for (let i = 0; i < n; i++) { v.tick(p); if (v.gives) given.push(v.gives); } return given; };
const at = (v: Vows, id: Oath) => { v.pick = FLOATS.find(f => f.id === id)!; return v; };

const page = (v: Vows, l: Limb) => { let n = 0; while (v.limb !== l && n++ < 9) { go(v, 1, press({ swap: true })); go(v, 1); } return v; };
const on = (id: Oath, sworn: Oath[] = [], owes = 9, gifts: string[] = ['chain', 'ember']) => { const v = new Vows(sworn, owes, LIMBS, new Set(gifts), 0, { iron: 99 }); go(v, VOWS.comes + 1); return at(page(v, forkOf(id)!.limb), id); };
const swears = (v: Vows) => go(v, VOWS.holds + 2, press({ attack: true }));

test('thirty-six words in eighteen pairs, and every one of them hangs there once', () => {
  assert.equal(OATHS.length, 36); assert.equal(new Set(OATHS).size, 36); assert.deepEqual([...FLOATS.map(f => f.id)].sort(), [...OATHS].sort()); for (const o of OATHS) assert.equal(across(across(o)!), o);
});
test('he has to hold the key until his word is given, and whoever lets go too early has given nothing', () => {
  const mine: Oath[] = [], v = on('breath', mine, 2); go(v, VOWS.holds - 5, press({ attack: true })); assert.ok(v.part > .9); go(v, 60); assert.equal(v.part, 0); assert.deepEqual(mine, []);
  assert.deepEqual(go(v, VOWS.holds, press({ attack: true })), ['breath']); assert.deepEqual(mine, ['breath']); assert.equal(v.owes, 1); assert.deepEqual(go(v, VOWS.holds * 2, press({ attack: true })), [], 'one press, one word');
});
test('what hangs under a blade costs iron and no word, each time more, and without iron it stays where it is', () => {
  const purse = { iron: 4 }, mine: Oath[] = [], v = new Vows(mine, 3, LIMBS, new Set(), 0, purse, 'sword'); assert.equal(v.limb, 'sword'); go(v, VOWS.comes + 1); at(v, 'heavy'); assert.equal(v.iron, 1); assert.deepEqual(swears(v), ['heavy']); assert.equal(purse.iron, 3); assert.equal(v.owes, 3); go(v, 60);
  at(v, 'kindled'); assert.equal(v.iron, 2); assert.deepEqual(swears(v), ['kindled']); assert.equal(purse.iron, 1); go(v, 60); const next = FLOATS.find(f => f.fork.limb === 'sword' && v.state(f) === 'open')!; v.pick = next; assert.equal(v.rich, false); assert.deepEqual(swears(v), []); assert.deepEqual(mine, ['heavy', 'kindled']); assert.equal(purse.iron, 1);
});
test('a key that was down when the board came gives nothing', () => { const v = new Vows([], 2); assert.deepEqual(go(v, VOWS.comes + VOWS.holds + 20, press({ attack: true })), []); });
test('one word closes the other one for good, and opens what hangs below', () => {
  for (const o of OATHS) { const f = forkOf(o)!; if (f.row) continue; const mine: Oath[] = [], v = on(o, mine), below = FLOATS.filter(q => q.fork.limb === f.limb && q.fork.col === f.col && q.fork.row === 1); for (const b of below) assert.equal(v.state(b), 'far', b.id);
    assert.deepEqual(swears(v), [o]); at(v, across(o)!); assert.equal(v.state(v.pick), 'shut'); go(v, 3); assert.deepEqual(swears(v), [], `${across(o)} is gone`); for (const b of below) assert.equal(v.state(b), 'open', b.id); }
});
test('what needs something he has not found yet stays far', () => { assert.equal(on('hook', [], 9, []).state(FLOATS.find(f => f.id === 'hook')!), 'far'); assert.equal(on('hook', [], 9, ['chain']).state(FLOATS.find(f => f.id === 'hook')!), 'open'); assert.equal(on('trail', ['hook'], 9, ['chain']).state(FLOATS.find(f => f.id === 'trail')!), 'far'); });
test('whatever was kept from before is mended: never both of a pair, nothing below a fork he has not sworn at', () => {
  assert.deepEqual(fits(['heavy', 'round', 'split', 'kindled', 'nonsense', 7]), ['heavy', 'kindled']); assert.deepEqual(fits(['kindled']), []); assert.deepEqual(fits(['kindled', 'round']), ['kindled', 'round']);
});
test('a new rope takes every word back, and he can give them all again', () => {
  const mine: Oath[] = ['heavy', 'kindled', 'breath'], v = new Vows(mine, 1, LIMBS, new Set(), 1); go(v, VOWS.comes + 1); let undone = 0; for (let i = 0; i < VOWS.unties - 5; i++) v.tick(press({ rage: true })); go(v, 60); assert.equal(mine.length, 3, 'let go too early');
  for (let i = 0; i < VOWS.unties * 3; i++) { v.tick(press({ rage: true })); if (v.undoes) undone++; } assert.equal(undone, 1); assert.deepEqual(mine, []); assert.equal(v.owes, 2); assert.equal(v.purse.iron, IRON[0] + IRON[1], 'and the iron comes back'); assert.equal(v.ropes, 0); mine.push('heavy'); go(v, 5); go(v, VOWS.unties * 2, press({ rage: true })); assert.deepEqual(mine, ['heavy'], 'no rope left');
});
test('without a word left he can look, and leap and guard let him go', () => {
  const v = on('round', ['heavy'], 0); assert.deepEqual(swears(v), []); go(v, 3); const was = v.pick.id; go(v, 2, press({ x: 1 })); assert.notEqual(v.pick.id, was);
  for (const key of ['jump', 'guard'] as const) { const q = new Vows([], 1); go(q, VOWS.comes + 2); go(q, 1, press({ [key]: true })); assert.equal(q.going, 0); go(q, VOWS.goes); assert.ok(q.shut); }
});
test('on every page every float can be reached with the arrows', () => {
  for (const limb of LIMBS) { const all = FLOATS.filter(f => f.fork.limb === limb); for (const from of all) { const seen = new Set<string>([from.id]), todo = [from.id]; while (todo.length) { const id = todo.pop()!; for (const p of [{ x: 1 }, { x: -1 }, { z: 1 }, { z: -1 }]) { const v = on(id); go(v, 1, press(p)); if (!seen.has(v.pick.id)) { seen.add(v.pick.id); todo.push(v.pick.id); } } } assert.equal(seen.size, all.length, from.id); } }
});
test('each of the great ones is worth one word, and what is sworn is kept', () => {
  const s = mend({ ...FRESH }); assert.equal(owes(s), 0); assert.equal(beaten(s), false); assert.equal(owes(s, 2), 2); const far = mend({ ...FRESH, reach: POINTS.length - 1, oaths: ['heavy', 'breath'] }); assert.ok(beaten(far)); assert.equal(owes(far), 9, 'only one of the two was a word'); assert.deepEqual([...far.oaths].sort(), ['breath', 'heavy']);
});
test('a good blow of a great one takes nearly half of him, and never less than a sixth of whoever has given everything for his life', () => {
  for (const dmg of [12, 16, 20, 24]) { const d = deep(dmg, 'great'); assert.ok(d >= 34 && d <= 52, `${dmg}: ${d}`); assert.ok(d / (100 + GROWS.life) > .165); for (const lights of [10, 29]) assert.ok(deep(dmg, 'great', lights) / (100 + lights * STAR + GROWS.life) > .15, `${lights} lights`); } assert.ok(deep(3, 'great') < 8);
});
