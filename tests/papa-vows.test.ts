import assert from 'node:assert/strict';
import test from 'node:test';
import { deep, STAR, WORDS } from '../src/papa/hard';
import { REST, World, type Pad } from '../src/papa/world';
import { OATHS, type Oath } from '../src/papa/sworn';
import { FLOATS, VOWS, Vows } from '../src/papa/vows';
import { beaten, FRESH, mend, owes } from '../src/papa/save';
import { POINTS } from '../src/papa/save';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const go = (v: Vows, n: number, p: Pad = REST) => { const given: Oath[] = []; for (let i = 0; i < n; i++) { v.tick(p); if (v.gives) given.push(v.gives); } return given; };
const at = (v: Vows, id: Oath) => { v.pick = FLOATS.find(f => f.id === id)!; return v; };

test('every word hangs there once, and what comes after another one hangs under it', () => {
  assert.deepEqual([...FLOATS.map(f => f.id)].sort(), [...OATHS].sort()); for (const f of FLOATS) if (f.after) { const q = FLOATS.find(g => g.id === f.after)!; assert.ok(Math.abs(q.x - f.x) <= 16); assert.ok(q.y < f.y); }
});
test('he has to hold the key until his word is given, and whoever lets go too early has given nothing', () => {
  const mine: Oath[] = [], v = new Vows(mine, 2, false); assert.equal(v.pick.id, 'heavy'); assert.deepEqual(go(v, VOWS.comes + 1), []); go(v, VOWS.holds - 5, press({ attack: true })); assert.ok(v.part > .9); go(v, 60); assert.equal(v.part, 0); assert.deepEqual(mine, []);
  assert.deepEqual(go(v, VOWS.holds, press({ attack: true })), ['heavy']); assert.deepEqual(mine, ['heavy']); assert.equal(v.owes, 1); assert.deepEqual(go(v, VOWS.holds * 2, press({ attack: true })), [], 'one press, one word'); assert.equal(v.state(FLOATS.find(f => f.id === 'split')!), 'open');
});
test('a key that was down when the board came gives nothing', () => { const v = new Vows([], 2, false); assert.deepEqual(go(v, VOWS.comes + VOWS.holds + 20, press({ attack: true })), []); });
test('the great blow is only there once one of the great ones has fallen, and nothing without the word before it', () => {
  for (const yes of [false, true]) { const v = at(new Vows(['edge'], 3, yes), 'great'); assert.equal(v.state(v.pick), yes ? 'open' : 'far'); go(v, VOWS.comes + 1); assert.deepEqual(go(v, VOWS.holds + 2, press({ attack: true })), yes ? ['great'] : []); }
  const v = at(new Vows([], 3, true), 'steady'); go(v, VOWS.comes + 1); assert.deepEqual(go(v, VOWS.holds + 2, press({ attack: true })), []);
});
test('without a word left he can look, and leap, guard and flame all let him go', () => {
  const v = new Vows(['heavy'], 0, true); go(v, VOWS.comes + 1); assert.deepEqual(go(v, VOWS.holds + 5, press({ attack: true })), []); go(v, 3); const was = v.pick.id; go(v, 2, press({ x: 1 })); assert.notEqual(v.pick.id, was);
  for (const key of ['jump', 'guard', 'rage'] as const) { const q = new Vows([], 1, true); go(q, VOWS.comes + 2); go(q, 1, press({ [key]: true })); assert.equal(q.going, 0); go(q, VOWS.goes); assert.ok(q.shut); }
});
test('from every float every other one can be reached with the arrows', () => {
  for (const from of FLOATS) { const seen = new Set<string>([from.id]), todo = [from.id]; while (todo.length) { const id = todo.pop()!; for (const p of [{ x: 1 }, { x: -1 }, { z: 1 }, { z: -1 }]) { const v = at(new Vows([], 1, true), id); go(v, VOWS.comes + 1); go(v, 1, press(p)); if (!seen.has(v.pick.id)) { seen.add(v.pick.id); todo.push(v.pick.id); } } } assert.equal(seen.size, FLOATS.length, from.id); }
});
test('each of the great ones is worth one word, and what is sworn is kept', () => {
  const s = mend({ ...FRESH }); assert.equal(owes(s), 0); assert.equal(beaten(s), false); assert.equal(owes(s, 2), 2); const far = mend({ ...FRESH, reach: POINTS.length - 1, oaths: ['heavy', 'great'] }); assert.ok(beaten(far)); assert.equal(owes(far), 8, 'eleven hang there, and he has ten words'); assert.ok(FLOATS.length > 10); assert.deepEqual([...far.oaths].sort(), ['great', 'heavy']);
});
test('more life and a deeper blade count at once, and never make a great one easy', () => {
  const w = new World('belfry', { seed: 3, wave: 5, gifts: [], sworn: [] }), h = w.hero, was = h.max; assert.equal(was, 100); h.hp = 40; w.swears(['life']); assert.equal(h.max, 100 + WORDS.life); assert.equal(h.hp, h.max); w.swears(['life', 'life2', 'edge']); assert.equal(h.max, 100 + 2 * WORDS.life); w.swears(['life', 'life2', 'edge', 'edge2']); assert.equal(h.max, 100 + 2 * WORDS.life);
  assert.equal(new World('belfry', { seed: 3, gifts: [], sworn: ['life', 'life2'] }).hero.max, 100 + 2 * WORDS.life); assert.equal(new World('belfry', { seed: 3, gifts: [] }).hero.max, 100);
  const cut = (sworn: Oath[]) => { const q = new World('belfry', { seed: 3, wave: 5, gifts: [], sworn }), g = q.person('bearer', q.hero.x + 30, 0, -1, 200); g.move = 'walk'; q.actors.push(g); q.land!.stands(g, g.x, q.hero.at!); g.face = 1; q.hurt(g, { dmg: 10, from: 0, to: 40, depth: 9, push: 0, stop: 0 }, q.hero, 1); return 200 - g.hp; }, plain = cut([]), both = cut(['edge', 'edge2']); assert.ok(plain > 0); assert.ok(Math.abs(both / plain - 1 - 2 * WORDS.edge) < .01, `${both} ${plain}`); assert.ok(both / plain < 1.3);
});
test('a good blow of a great one takes nearly half of him, and with both words for life never less than a quarter', () => {
  for (const dmg of [12, 16, 20, 24]) { const d = deep(dmg, 'great'); assert.ok(d >= 34 && d <= 52, `${dmg}: ${d}`); assert.ok(d / (100 + 2 * WORDS.life) > .25); for (const lights of [10, 29]) assert.ok(deep(dmg, 'great', lights) / (100 + lights * STAR + 2 * WORDS.life) > .22, `${lights} lights`); } assert.ok(deep(3, 'great') < 8);
});
