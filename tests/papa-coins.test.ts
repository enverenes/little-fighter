import assert from 'node:assert/strict';
import test from 'node:test';
import { COINS, worth } from '../src/papa/coins';
import { bears, burns, copy, curve, edge, force, fresh, GROWS, may, mendGrown, price, STATS, steps } from '../src/papa/grown';
import { GROWTH, Growth } from '../src/papa/growth';
import { SITS } from '../src/papa/hearths';
import { CELL } from '../src/papa/land';
import { FRESH, mend } from '../src/papa/save';
import { REST, World, type Pad } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), go = (w: World, n: number, p: Pad = REST) => { for (let i = 0; i < n; i++) { w.beats = []; w.step(p); } };
const roof = (o: ConstructorParameters<typeof World>[1] = {}) => { const w = new World('roofs', { seed: 5, gifts: [], sworn: [], ...o }); w.actors = w.actors.filter(a => a === w.hero); go(w, 60); return w; };
const beside = (w: World, who: 'fisher' | 'bearer', hp = 3) => { const h = w.hero, a = w.person(who, h.x + 30, 0, -1, hp); w.actors.push(a); w.land!.stands(a, h.x + 30, h.at!); a.wait = 999; go(w, 2); return a; };
const falls = (w: World, who: 'fisher' | 'bearer') => { const a = beside(w, who); a.hp = 0; a.move = ''; w.set(a, 'dying'); return a; };

test('whoever falls loses his silver once, it is his at once, and the number grows with every piece that arrives', () => {
  const w = roof(); falls(w, 'fisher'); go(w, 2); assert.equal(w.purse.have, worth('fisher')); assert.equal(w.purse.shown, 0); let last = 0, most = 0; for (let i = 0; i < 260; i++) { go(w, 1); assert.ok(w.purse.shown >= last); last = w.purse.shown; most = Math.max(most, w.purse.coins.length); } assert.equal(last, worth('fisher')); assert.equal(w.purse.coins.length, 0); assert.ok(most >= COINS.few); assert.equal(w.purse.have, worth('fisher'));
  const b = beside(w, 'fisher'); b.gone = true; go(w, 5); assert.equal(w.purse.have, worth('fisher'), 'who only leaves takes it with him');
});
test('every piece comes down on the ground and not through it', () => { const w = roof(); falls(w, 'bearer'); for (let i = 0; i < 60; i++) { go(w, 1); for (const c of w.purse.coins) if (c.t >= 0 && c.s !== 'flies') assert.ok(c.y >= Math.min(w.hero.at!, w.land!.under(c.x, c.y + 6, 1)) - .01, `${c.x} ${c.y}`); } });
test('where he dies it stays, whoever comes back for it has it, and a second death before that takes it for good', () => {
  const w = roof({ purse: { have: 300, lost: null, iron: 2 } }), at = w.land!.safe.x; w.hero.hp = 0; w.set(w.hero, 'dying'); go(w, 3); assert.equal(w.purse.have, 0); assert.equal(w.purse.iron, 2, 'iron is never lost'); assert.equal(w.purse.lost!.n, 300); assert.ok(Math.abs(w.purse.lost!.x - at) < 40);
  const lost = w.purse.lost!, back = roof({ purse: { have: 20, lost, iron: 0 } }); w.land!.stands(back.hero, lost.x, lost.at); back.hero.lx = lost.x; go(back, 2); assert.equal(back.purse.have, 320); assert.equal(back.purse.lost, null);
  const again = roof({ purse: { have: 0, lost: { ...lost, x: lost.x + 900 }, iron: 0 } }); again.hero.hp = 0; go(again, 3); assert.equal(again.purse.lost, null);
  const far = new World('belfry', { seed: 1, purse: { have: 0, lost, iron: 0 } }); assert.equal(far.purse.here(far), null);
});
test('each step costs more than the one before, there are forty of them, and none goes past twenty', () => {
  const g = fresh(); let was = 0; assert.equal(price(g), 100); for (let i = 0; i < 99; i++) { const s = STATS.find(q => may(g, q)); if (!s) break; assert.ok(price(g) > was); was = price(g); g.stats[s]++; } assert.equal(steps(g), GROWS.all); assert.ok(STATS.every(s => g.stats[s] <= GROWS.top));
  assert.equal(curve(1), 0); assert.equal(curve(10), .6); assert.equal(curve(20), 1); for (let n = 2; n <= 20; n++) assert.ok(curve(n) > curve(n - 1)); assert.equal(bears(g) + 100, 200);
});
test('a blade goes as deep as the hand that holds it is what it asks for', () => {
  const g = fresh(); for (const a of ['sword', 'shard', 'quill', 'anchor'] as const) assert.equal(edge(g, a), 1); const strong = copy(g), quick = copy(g); strong.stats.strength = 12; quick.stats.agility = 12; assert.ok(edge(strong, 'anchor') > 1.6); assert.equal(edge(strong, 'shard'), 1); assert.ok(edge(quick, 'shard') > 1.5); assert.equal(edge(quick, 'anchor'), 1); assert.equal(edge(strong, 'sword'), edge(quick, 'sword')); assert.equal(force(g), 1); assert.equal(burns(g), 1);
  const cut = (n: typeof g) => { const w = roof({ grown: n }), f = beside(w, 'fisher', 200); w.hurt(f, { dmg: 10, from: 0, to: 40, depth: 9, push: 0, stop: 0 }, w.hero, 1); return 200 - f.hp; }; assert.ok(Math.abs(cut(strong) / cut(g) - edge(strong, 'sword')) < .001);
});
test('by the fire he holds the key and pays, and whoever has too little gets nothing', () => {
  assert.equal(new Growth(fresh(), roof().purse, ['anchor'], false).limb, 'all'); const w = roof({ purse: { have: 230, lost: null, iron: 1 } }), g = new Growth(fresh(), w.purse, ['sword', 'anchor'], false), run = (n: number, p: Pad = REST) => { let k = 0; for (let i = 0; i < n; i++) { g.tick(p); if (g.gives === 'grows') { k++; w.grows(g.grown); } } return k; };
  run(GROWTH.comes + 2); w.hero.hp = 50; assert.equal(run(GROWTH.holds - 3, press({ attack: true })), 0); run(20); assert.equal(run(GROWTH.holds + 1, press({ attack: true })), 1); assert.equal(g.grown.stats.life, 2); assert.equal(w.hero.max, 107); assert.equal(w.hero.hp, 107); assert.equal(w.purse.have, 130); assert.equal(run(60, press({ attack: true })), 1); assert.equal(w.purse.have, 5); run(3); assert.equal(run(60, press({ attack: true })), 0);
  assert.equal(run(2, press({ z: -1 })), 0); assert.equal(g.row, 'blade'); assert.equal(g.limb, 'sword'); run(3); run(1, press({ attack: true })); assert.equal(g.gives, 'word', 'what is made of a blade hangs with his words'); assert.equal(w.purse.iron, 1); run(3); run(1, press({ jump: true })); run(GROWTH.goes + 1); assert.ok(g.shut);
});
test('while he sits by a fire whoever fell comes back, and never where he can see it', () => {
  const w = new World('roofs', { seed: 5, gifts: [], sworn: [] }), l = w.stretch as unknown as { hearths: { all: { x: number; y: number }[]; begins: (w: World, i: number, m: 'sits') => void }; site: { foes: readonly unknown[] } }; go(w, 5); for (const a of w.foes()) { a.hp = 0; a.gone = true; } go(w, 3); assert.equal(w.foes().length, 0);
  const q = l.hearths.all[0], h = w.hero; w.land!.stands(h, q.x * CELL - SITS.off, q.y * CELL); h.lx = h.x; l.hearths.begins(w, 0, 'sits'); const seen = new Set<number>(); let come = 0; for (let i = 0; i < 40; i++) { go(w, 1); for (const a of w.foes()) if (!seen.has(a.id)) { seen.add(a.id); come++; assert.ok(Math.abs(a.x - h.x) > 330 || Math.abs(a.at! - h.at!) > 200, `${a.who} ${a.x - h.x}`); } } assert.ok(come > l.site.foes.length / 2, `${come} of ${l.site.foes.length}`);
});
test('what he is and what he has is kept, and nonsense is not', () => {
  const s = mend({ ...FRESH, purse: 77, iron: 2, lost: { place: 'roofs', x: 5, at: 3, n: 9 }, grown: { stats: { life: 4, strength: 99, agility: 99, will: 99 }, blades: { sword: 9 } } }); assert.equal(s.purse, 77); assert.deepEqual(s.lost, { place: 'roofs', x: 5, at: 3, n: 9 }); assert.equal(s.grown.stats.life, 4); assert.ok(steps(s.grown) <= GROWS.all); assert.deepEqual(mend({ v: 9 }).grown, fresh()); assert.equal(mend({ v: 9, lost: { n: 0 } }).lost, null); assert.deepEqual(mendGrown('x'), fresh());
});
