import assert from 'node:assert/strict';
import { isSmall } from '../src/papa/moves';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { BEATS, SITS, type Hearths } from '../src/papa/hearths';
import { HEARTHS as TOWER, type Belfry } from '../src/papa/belfry';
import { HEARTHS as VILLAGE } from '../src/papa/roofs';
import { MOVES } from '../src/papa/moves';
import { FRESH, mend } from '../src/papa/save';

const HERO = MOVES.hero;
const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone beside a cold fire. */
function beside(place: 'belfry' | 'roofs', x: number, y: number, o: { fires?: readonly string[]; wave?: number } = {}) {
  const w = new World(place, { seed: 3, wave: o.wave ?? 1, gifts: [], fires: o.fires ?? [] }), l = w.land!, h = w.hero, q = (w.stretch as unknown as { hearths: Hearths }).hearths; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 40; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); h.y = h.vy = 0; w.set(h, 'idle'); h.face = 1; w.beats = []; for (let i = 0; i < 4; i++) w.step(REST); return { w, l, h, q };
}
const SAYS = (w: World, what: string) => w.beats.some(b => b.k === 'own' && b.what === what);

test('he goes down by the wood, his blood wakes it, and then he sits there with all his life back', () => {
  const { w, h, q } = beside('belfry', TOWER[0].x - 2.2, 5); h.hp = 20; assert.equal(q.lit[0], -1); assert.equal(q.near(w), 0); w.step(press({ z: -1 })); assert.equal(h.move, 'wakes');
  let fell = 0, woken = '', caught = -1, rests = -1, i = 0; for (; i < 400 && rests < 0; i++) { w.beats = []; w.step(REST); if (SAYS(w, 'falls')) { fell++; assert.equal(w.beat(h), BEATS.falls); assert.equal(q.lit[0], -1, 'not before the blood has fallen'); } for (const b of w.beats) { if (b.k === 'woken') { woken = b.of; caught = i; } if (b.k === 'rests') rests = i; } }
  assert.ok(fell >= 3, `${fell} drops`); assert.equal(woken, 'belfry0'); assert.ok(caught > 90 && caught < 190, `it caught after ${caught}`); assert.ok(rests > caught && rests < 345, `he sat down after ${rests}`); assert.equal(h.move, 'sits'); assert.equal(h.hp, h.max); assert.ok(Math.abs(h.x - (TOWER[0].x * CELL - SITS.off)) < 1); assert.equal(h.face, 1);
  for (let k = 0; k < 200; k++) w.step(REST); assert.equal(h.move, 'sits', 'as long as he likes'); w.step(press({ attack: true })); assert.equal(h.move, 'departs', 'any key, and he gets up'); for (let k = 0; k < 80; k++) w.step(REST); assert.equal(h.move, 'idle'); assert.equal(q.at, -1); assert.ok(q.lit[0] > 0);
});
test('a fire that burns he only has to sit down by, and it goes faster', () => {
  const { w, h, q } = beside('roofs', VILLAGE[0].x + 2, 10, { fires: ['roofs0'] }); assert.ok(q.lit[0] > 100); w.step(press({ z: -1 })); assert.equal(h.move, 'warms'); let i = 0; for (; i < 300 && h.move !== 'sits'; i++) w.step(REST); assert.ok(i < 130, `${i} ticks`); assert.equal(h.face, -1, 'from the other side he looks the other way'); assert.ok(h.x > VILLAGE[0].x * CELL);
});
test('with somebody near who means him harm, or in the air, he doesn’t kneel', () => {
  const { w, h, q } = beside('belfry', TOWER[0].x - 2.2, 5), f = w.person('fisher', h.x - 120, 0, 1, 40); w.actors.push(f); w.land!.stands(f, h.x - 120, 5 * CELL); assert.equal(q.near(w), -1); w.step(press({ z: -1 })); assert.notEqual(h.move, 'wakes'); w.actors.splice(w.actors.indexOf(f), 1); assert.equal(q.near(w), 0); h.y = 20; assert.equal(q.near(w), -1);
});
test('whoever has woken one gets up beside it when he begins there again', () => {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [], fires: ['belfry0'] }), q = (w.stretch as unknown as Belfry).hearths; assert.equal(w.hero.move, 'departs'); assert.ok(q.lit[0] > 0); assert.ok(Math.abs(w.hero.x - (TOWER[0].x * CELL - SITS.off)) < 1); for (let i = 0; i < 90; i++) w.step(REST); assert.equal(w.hero.move, 'idle');
  const c = new World('belfry', { seed: 3, wave: 1, gifts: [], fires: [] }); assert.notEqual(c.hero.move, 'departs');
});
test('the sea puts it out', () => {
  const { w, q } = beside('belfry', TOWER[1].x - 2.2, 5, { fires: ['belfry1'], wave: 2 }), b = w.stretch as unknown as Belfry; assert.ok(q.lit[1] > 0); b.surge.was(40 * CELL); (b.surge as { level: number }).level = 12 * CELL; let out = false; for (let i = 0; i < 20; i++) { w.beats = []; w.step(REST); out ||= SAYS(w, 'drowns'); } assert.ok(out); assert.equal(q.lit[1], -1);
});
test('his moves by the fire keep to the beats the rules count by, and nobody can harm him there', () => {
  const beats = new Set(HERO.wakes.steps.map(s => s.beat)); assert.deepEqual([...beats], Object.values(BEATS)); for (const m of ['wakes', 'warms', 'sits'] as const) assert.ok(HERO[m].steps.every(s => s.safe), m); assert.ok(HERO.departs.steps.at(-1)!.free);
});
test('only names are kept, each once', () => { const s = mend({ ...FRESH, fires: ['belfry0', 'belfry0', 7, 'roofs1'] } as never); assert.deepEqual(s.fires, ['belfry0', 'roofs1']); });
test('whoever comes running with the key already down, or whose thumb slides upwards on the stick, still goes down to it', () => {
  { const { w, h } = beside('belfry', TOWER[0].x - 6, 5); for (let i = 0; i < 26; i++) w.step(press({ x: 1 })); for (let i = 0; i < 3; i++) w.step(press({ x: 1, z: -1 })); for (let i = 0; i < 16 && h.move !== 'wakes'; i++) w.step(press({ z: -1 })); assert.equal(h.move, 'wakes'); }
  { const { w, h } = beside('belfry', TOWER[0].x - 2.2, 5); w.step(press({ x: .6 })); w.step(press({ x: .5, z: -.4 })); for (let i = 0; i < 14 && h.move !== 'wakes'; i++) w.step(press({ x: .3, z: -.9 })); assert.equal(h.move, 'wakes'); }
  { const { w, h } = beside('belfry', TOWER[0].x - 2.2, 5, { fires: ['belfry0'] }); h.move = 'land'; h.step = h.t = 0; for (let i = 0; i < 400; i++) { w.step(press({ z: -1 })); } assert.ok(/^(warms|sits)$/.test(h.move), h.move); for (let i = 0; i < 400; i++) w.step(press({ z: -1 })); assert.equal(h.move, 'sits', 'a key that stays down does nothing more'); }
});
test('beside every fire of the long way he sits on ground, whichever side he comes from', () => {
  for (const place of ['roofs', 'marsh', 'hulk', 'belfry', 'mole', 'ward'] as const) { const w = new World(place, { seed: 1, wave: 0, gifts: [] }), l = w.land!, q = (w.stretch as unknown as { hearths: Hearths }).hearths; for (const [i, f] of q.all.entries()) for (const side of [-1, 1]) { const at = f.y * CELL; l.stands(w.hero, f.x * CELL + side * 12, at); q.begins(w, i, 'sits'); assert.equal(l.under(w.hero.x, at + 2, 2), at, `${place} ${i} ${side}`); assert.ok(!l.stone(w.hero.x, at + 20), `${place} ${i} ${side}: in the stone`); } }
});
test('a fire is a place of peace: nobody waits beside one, and nobody touches him there, also if they were after him', () => {
  for (const place of ['roofs', 'marsh', 'hulk', 'belfry', 'mole', 'ward', 'cistern', 'tread', 'tideway', 'works', 'delve'] as const) for (let i = 0, n = 1; i < n; i++) for (const comes of [0, -1, 1]) {
    const w = new World(place, { seed: 3 + i, gifts: ['chain'] as never[] }), l = w.land!, h = w.hero, fires = (w.stretch as unknown as { hearths: { all: { x: number; y: number }[]; calm(x: number, y: number): number } }).hearths, q = fires.all[i]; n = fires.all.length; w.step(REST); const [a, b] = l.reach(q.x * CELL, q.y * CELL, 14), x = Math.max(a + 4, Math.min(b - 4, q.x * CELL + comes * 330)), small = w.actors.filter(o => o !== h && isSmall(o.who));
    for (const o of small) assert.ok(Math.abs(o.x - q.x * CELL) > 150 || Math.abs(o.at! + o.y - q.y * CELL) > 70, `${place} ${i}: ${o.who} waits at ${o.x / CELL}`); l.stands(h, x, q.y * CELL); w.set(h, 'idle'); let inside = -1, now = 0;
    const was = w.hurt.bind(w); w.hurt = (o, hit, by, ...r) => { const had = o.hp, yes = was(o, hit, by, ...r); if (o === h && o.hp < had && inside >= 0 && now > inside + 60 && isSmall(by.who) && by !== h) assert.fail(`${place} ${i}: ${by.who} ${by.move}`); return yes; };
    for (let t = 0; t < 60 * 12; t++) { now = t; const d = q.x * CELL - h.x, go = comes && t > 100 && Math.abs(d) > 40; h.hp = h.max; w.step({ ...REST, x: go ? Math.sign(d) : 0 }); w.beats = []; if (inside < 0 && t > 40 && fires.calm(h.x, h.at! + h.y) === i) inside = t; }
  }
});
