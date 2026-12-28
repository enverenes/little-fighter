import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Actor, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { MOVES } from '../src/papa/moves';
import { aloft, slashes, SLASHES, TWICE } from '../src/papa/slash';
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

test('in the air he strikes twice, once around him and once down, and never a third time', () => {
  const { w } = tower(); assert.deepEqual(blows(w, i => ({ jump: i < 30, attack: i > 12 && i % 9 === 0 }), 64).filter(m => m.startsWith('air')), ['air1', 'air2']); assert.equal(slashes(TWICE, false), null); assert.equal(slashes(TWICE, true), null);
});
test('the second goes on where the first has left the blade: behind him, over his head, down before him; and he comes down with it, and ends it on the ground if that comes first', () => {
  const { w, h, f } = tower('jailer', 40); const pics: string[] = [], fell: number[] = []; let hits = 0, hp = f!.hp;
  for (let i = 0; i < 90; i++) { w.step(press({ jump: i < 30, attack: i === 14 || i === 26 })); if (h.move === 'air2') { const s = w.now(h); if (s.hit) fell.push(h.vy); if (pics.at(-1) !== s.pic) pics.push(s.pic); } if (h.move === 'thuds' && !pics.includes('thuds')) pics.push('thuds'); if (f!.hp < hp) { hits++; hp = f!.hp; } }
  const way = pics.filter(p => p.startsWith('Xw')).map(p => +p.slice(2)); assert.ok(way[0] <= 2 && way.length > 9 && way.every((n, i) => !i || n > way[i - 1]), `${way}`); assert.ok(fell.length && fell.every(v => v < -3), `he hangs in the air: ${fell}`); assert.equal(pics.at(-1), 'thuds'); assert.ok(hits <= 2, `one leap, ${hits} hits`);
  const seen = MOVES.hero.air2.steps.map(s => s.pic); assert.equal(new Set(seen).size, seen.length, 'no drawing twice');
});
test('whoever looks up strikes over his head, and whoever looks down falls on them', () => {
  assert.deepEqual(blows(tower().w, i => ({ jump: i < 30, z: i > 10 ? -1 : 0, attack: i === 18 }), 40), ['airup']); assert.equal(blows(tower().w, i => ({ jump: i < 30, z: i > 10 ? 1 : 0, attack: i === 18 }), 40)[0], 'dive');
});
test('from the ground he throws up whoever is small, and meets him again up there', () => {
  const { w, h, f } = tower('fisher', 34); let high = 0, hp = f!.hp; const seen = blows(w, i => ({ z: i < 24 || i > 34 ? -1 : 0, attack: i === 2 || i === 44, jump: i > 18 && i < 40 }), 80, () => { high = Math.max(high, f!.y - (f!.z + h.at!) + 0); });
  assert.equal(seen[0], 'cut6'); assert.ok(hp - f!.hp >= 10, `${hp - f!.hp}`); assert.ok(high > 40, `so high: ${high}`); assert.ok(seen.includes('airup') || seen.includes('air1'), `${seen}`);
});
test('without looking up it is the string of cuts as ever', () => { assert.equal(blows(tower().w, i => ({ attack: i % 8 === 0 }), 90).filter(m => m.startsWith('cut')).slice(0, 4).join(' '), 'cut1 cut2 cut3 cut4'); });
test('every one of them is somebody who strikes, counts for the watchers, and is over in time', () => {
  for (const [m, d] of [...Object.entries(aloft), ['cut6', MOVES.hero.cut6] as const]) { assert.ok(d.steps.some(s => s.hit), m); assert.ok(d.steps.some(s => s.free), `${m} lets him go`); assert.ok(DEED[m], m); assert.ok(d.steps.reduce((n, s) => n + s.ticks, 0) <= 46, m); if (m !== 'cut6' && m !== 'thuds') assert.ok(SLASHES.test(m)); }
});
