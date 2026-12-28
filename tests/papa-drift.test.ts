// Whoever is heavy gathers speed and comes to rest, to the eye (src/papa/drift.ts); the rules know nothing of it, and when a blow lands everybody is where the rules say.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { World, type Actor } from '../src/papa/world';
import { Drift } from '../src/papa/drift';
import { player } from './papa-player';

const near = (a: number, b: number, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
/** Somebody alone in an empty world, who goes so far in every tick. */
const alone = (who: string, hit = false, heaves?: number[]) => { const a = { id: 1, who, x: 300, freeze: 0, flash: 0 } as unknown as Actor, w = { actors: [a], now: () => ({ hit: hit ? {} : undefined }), def: () => ({ heaves }) } as unknown as World; return { a, w, d: new Drift() }; };

test('a heavy one sets off slowly, keeps up, and doesn\'t stand still at once', () => {
  const { a, w, d } = alone('veyra'), seen: number[] = []; d.tick(w); let was = 300;
  for (let i = 0; i < 60; i++) { a.x += i < 30 ? 6 : 0; d.tick(w); const at = a.x + d.off(a); seen.push(at - was); was = at; }
  assert.ok(seen[0] < 3 && seen[1] > seen[0] && seen[2] > seen[1], 'it gathers speed: ' + seen.slice(0, 4)); near(seen[25], 6, .5); assert.ok(seen[30] > 2 && seen[30] < 6 && seen[31] < seen[30], 'it comes to rest: ' + seen.slice(29, 34)); near(was, a.x, 1.5); assert.ok(seen.every((v, i) => i === 0 || Math.abs(v - seen[i - 1]) < 3.2), 'never from one speed to another');
});
test('he himself, the small ones and his likeness are seen where they are', () => {
  for (const who of ['hero', 'fisher', 'twin', 'girl']) { const { a, w, d } = alone(who); for (let i = 0; i < 20; i++) { a.x += i % 7; d.tick(w); assert.equal(d.off(a), 0, who); } }
});
test('whoever crawls holds on to the ground: they are seen exactly where the rules have them', () => {
  const { a, w, d } = alone('collector', false, [0, 8]); d.tick(w); for (let i = 0; i < 20; i++) { a.x += i % 9 ? 0 : 8; d.tick(w); assert.equal(d.off(a), 0); }
});
test('while something is painted they stand where they are seen, and afterwards where the rules have them', () => {
  const { a, w, d } = alone('giant'); d.tick(w); for (let i = 0; i < 4; i++) { a.x += 5; d.tick(w); } const x = a.x, off = d.off(a); assert.ok(off < -3); assert.equal(d.shown(w, () => a.x), x + off); assert.equal(a.x, x); assert.throws(() => d.shown(w, () => { throw new Error('ink'); })); assert.equal(a.x, x);
});
test('in every fight of theirs nobody is seen far from where they are, and next to nothing beside it when their blow lands', () => {
  for (const [place, opts, who] of [['church', {}, 'giant'], ['pier', {}, 'veyra'], ['cells', { out: true, wave: 4 }, 'yoke'], ['ebb', { wave: 1 }, 'crowned']] as const) {
    const w = new World(place as never, { seed: 3, ...opts } as never), p = player(3, { skill: .7 }), d = new Drift(), rest = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false }; let blows = 0;
    for (let i = 0; i < 2400 && !w.over; i++) { w.step(w.scene ? rest : p(w)); w.beats = []; const at = w.actors.map(a => a.x); d.tick(w); assert.deepEqual(w.actors.map(a => a.x), at, 'the rules know nothing of it'); for (const a of w.actors) { const off = Math.abs(d.off(a)); assert.ok(off <= 10, `${who} ${a.move} ${off}`); if (w.now(a).hit && a.freeze <= 0) { if (a.who === who) blows++; assert.ok(off <= 2, `${who} strikes ${off} beside himself in ${a.move}`); } } }
    assert.ok(blows > 0, who + ' never struck');
  }
});
