import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Actor, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { MOVES } from '../src/papa/moves';
import { aloft, slashes, SLASHES } from '../src/papa/slash';
import { DEED } from '../src/papa/won';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['bell', 'chain', 'ember', 'storm'];
/** He alone in the tower, and if wanted somebody so far in front of him. */
function tower(who?: 'fisher' | 'jailer', far = 40, x = 100, y = 5) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: GIFTS }), l = w.land!, h = w.hero; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 120; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; let f: Actor | null = null;
  if (who) { f = w.person(who, h.x + far, h.z, -1, 0); f.hp = f.max = 60; w.actors.push(f); l.stands(f, h.x + far, y * CELL); w.set(f, 'stand'); f.wait = 999; } w.beats = []; return { w, l, h, f };
}
/** The blows he strikes while these keys are pressed, one after the other. */
function blows(w: World, pad: (i: number) => Partial<Pad>, ticks: number, each: () => void = () => {}) { const had: string[] = []; let last = w.hero.move; for (let i = 0; i < ticks; i++) { w.step(press(pad(i))); each(); const m = w.hero.move; if (m !== last) { if (/^(air|cut|dive|plunge)/.test(m)) had.push(m); last = m; } } return had; }

test('with the first press in the air he turns once with the blade and comes down on them, and further presses change nothing', () => {
  const { w, h } = tower(); let first = 0, high = 0; const had = blows(w, i => ({ jump: i < 30, attack: i > 12 && i % 9 === 0 }), 60, () => { if (h.move === 'dive') { first ||= h.at! + h.y; high = Math.max(high, h.at! + h.y); } }); assert.deepEqual(had.slice(0, 2), ['dive', 'plunge'], had.join(' ')); assert.ok(high > first, `${first} and then ${high}`); assert.equal(had.filter(m => m === 'dive' || m.startsWith('air')).length, 1, had.join(' '));
  assert.deepEqual([slashes(0, false), slashes(0, true), slashes(1, false), slashes(1, true)], [null, 'airup', null, null]);
});
test('one press is enough for it, and it meets whoever stands there', () => {
  const { w, f } = tower('jailer', 40); const hp = f!.hp, had = blows(w, i => ({ jump: i < 12, attack: i === 8 }), 90); assert.deepEqual(had.slice(0, 2), ['dive', 'plunge'], had.join(' ')); assert.ok(f!.hp < hp);
});
test('whoever looks up strikes over his head, and whoever looks down falls on them', () => {
  assert.deepEqual(blows(tower().w, i => ({ jump: i < 30, z: i > 10 ? -1 : 0, attack: i === 18 }), 40), ['airup']); assert.equal(blows(tower().w, i => ({ jump: i < 30, z: i > 10 ? 1 : 0, attack: i === 18 }), 40)[0], 'dive');
});
test('from the ground he throws up whoever is small, and meets him again up there', () => {
  const { w, h, f } = tower('fisher', 34); let high = 0, hp = f!.hp; const seen = blows(w, i => ({ z: i < 24 || i > 34 ? -1 : 0, attack: i === 2 || i === 44, jump: i > 18 && i < 40 }), 80, () => { high = Math.max(high, f!.y - (f!.z + h.at!) + 0); });
  assert.equal(seen[0], 'cut6'); assert.ok(hp - f!.hp >= 10, `${hp - f!.hp}`); assert.ok(high > 40, `so high: ${high}`); assert.ok(seen.includes('airup') || seen.includes('air1'), `${seen}`);
});
test('without looking up it is the string of cuts as ever', () => { assert.equal(blows(tower().w, i => ({ attack: i % 8 === 0 }), 90).filter(m => m.startsWith('cut')).slice(0, 4).join(' '), 'cut1 cut2 cut3 cut4'); });
test('every one of them is somebody who strikes, counts for the watchers, and is over in time; only the leap off somebody strikes nobody', () => {
  assert.ok(aloft.airspring.steps.every(s => !s.hit) && aloft.airspring.steps.some(s => s.safe));
  for (const [m, d] of [...Object.entries(aloft).filter(([m]) => m !== 'airspring'), ['cut6', MOVES.hero.cut6] as const]) { assert.ok(d.steps.some(s => s.hit), m); assert.ok(d.steps.some(s => s.free), `${m} lets him go`); assert.ok(DEED[m], m); assert.ok(d.steps.reduce((n, s) => n + s.ticks, 0) <= 46, m); if (m !== 'cut6') assert.ok(SLASHES.test(m)); }
});
