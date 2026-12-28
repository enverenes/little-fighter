import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { BREATH, SPLIT } from '../src/papa/given';
import type { Oath } from '../src/papa/sworn';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He in the nave of the church, and somebody beside him. */
function nave(sworn: readonly Oath[] | null, who: 'fisher' | 'giant' = 'fisher', away = 60) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = w.land!, h = w.hero; w.actors.splice(0, w.actors.length, h); w.sworn = sworn && new Set(sworn);
  l.stands(h, 98 * CELL, 5 * CELL); h.y = h.vy = 0; w.set(h, 'idle'); h.face = 1; const f = w.person(who, h.x + away, 0, -1, 400); w.actors.push(f); l.stands(f, h.x + away, 5 * CELL); f.y = f.vy = 0; f.stun = 9999; f.armor = 0; w.beats = [];
  return { w, l, h, f };
}
const BLOW = { dmg: 10, from: 0, to: 60, depth: 20, push: 1, stop: 4 };
/** So many ticks in which nobody thinks. */
const go = (w: World, n: number, pad: Pad = REST) => { for (let i = 0; i < n; i++) w.step(pad); };

test('breath: whoever rolls through a blow has everybody else slow for a while, and not again at once', () => {
  const { w, h, f } = nave(['breath']); w.set(h, 'roll'); let i = 0; while (!w.now(h).safe && i++ < 10) w.step(REST); assert.equal(w.hurt(h, BLOW, f, -1), false); assert.equal(w.given.breath, BREATH.lasts); assert.ok(w.beats.some(b => b.k === 'breath'));
  w.set(h, 'idle'); f.move = ''; w.set(f, 'stand'); const from = f.t + f.step * 1000; let his = 0; for (let k = 0; k < 30; k++) { const was = h.t + h.step * 1000; w.step(REST); if (h.t + h.step * 1000 !== was) his++; } assert.ok(his >= 28, `he goes on: ${his}`); assert.ok(f.t + f.step * 1000 - from <= 12 || f.step === 0 && f.t <= 11, 'the other one hardly moves');
  go(w, BREATH.lasts); assert.equal(w.given.breath, 0); w.set(h, 'roll'); i = 0; while (!w.now(h).safe && i++ < 10) w.step(REST); w.hurt(h, BLOW, f, -1); assert.equal(w.given.breath, 0, 'he has to wait for the next');
});
test('split: the ground tears open where the heavy blow comes down, as far as it goes, and throws up whoever is small', () => {
  for (const yes of [false, true]) {
    const { w, h, f } = nave(yes ? ['heavy', 'split'] : ['heavy'], 'fisher', 178), was = f.hp; w.set(h, 'slam'); let up = 0; for (let k = 0; k < 150; k++) { w.step(REST); up = Math.max(up, f.y); }
    if (yes) { assert.equal(was - f.hp, SPLIT.hit.dmg); assert.ok(up > 14, `thrown ${up}`); } else { assert.equal(f.hp, was, 'nothing without his word'); }
  }
});
test('split: it stops where the ground ends', () => {
  const { w, l, h, f } = nave(['heavy', 'split']); f.gone = true; let edge = h.x; while (l.under(edge, 5 * CELL + 4, 4) === 5 * CELL && !l.stone(edge, 5 * CELL + 6) && edge < h.x + 2000) edge += 4; l.stands(h, edge - 110, 5 * CELL); h.y = h.vy = 0; w.set(h, 'slam'); let far = 0; for (let k = 0; k < 120; k++) { w.beats = []; w.step(REST); for (const b of w.beats) if (b.k === 'tears') far = Math.max(far, b.x); } assert.ok(far > edge - 70 && far <= edge + 6, `${far} of ${edge}`);
});
test('turned: a blow met at the right moment goes back to whoever dealt it', () => {
  for (const yes of [false, true]) { const { w, h, f } = nave(yes ? ['turned'] : [], 'giant', 60), was = f.hp; w.step(press({ guard: true })); w.step(press({ guard: true })); assert.equal(w.hurt(h, BLOW, f, -1), true); assert.equal(h.hp, 100, 'nothing happens to him'); if (yes) assert.ok(was - f.hp >= 10, `${was - f.hp}`); else assert.equal(f.hp, was); }
});
test('steady: nobody stops his heavy blow, but it costs him what it costs', () => {
  for (const yes of [false, true]) { const { w, h, f } = nave(yes ? ['heavy', 'steady'] : ['heavy']); w.set(h, 'slam'); go(w, 3); const was = h.hp; assert.ok(!w.now(h).safe); w.hurt(h, { ...BLOW, lift: 3 }, f, -1); assert.ok(h.hp < was, 'it hurts'); assert.equal(h.move === 'slam', yes); }
});
test('whoever has never been asked has none of it', () => { const { w } = nave(null); for (const o of ['breath', 'split', 'turned', 'steady'] as const) assert.equal(w.given.has(w, o), false); });
