import test from 'node:test';
import assert from 'node:assert/strict';
import { Lessons, LESSONS, type Lesson } from '../src/papa/lesson';
import { FRESH, mend } from '../src/papa/save';
import { REST, World, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
test('he is shown one key at a time, only until he has used it', () => {
  const w = new World('village', { seed: 3, intro: true }), l = new Lessons([]); for (let i = 0; i < 40; i++) { w.step(REST); l.watch(w); w.beats = []; } assert.equal(l.shown?.of, 'walk'); assert.deepEqual(l.shown?.keys, ['on']);
  for (let i = 0; i < 200 && !l.learned.includes('walk'); i++) { w.step(press({ x: 1 })); l.watch(w); w.beats = []; } w.step(REST); l.watch(w); assert.equal(l.shown, null, 'first he has to have something in his hands');
  const p = player(3); for (let i = 0; i < 400 && w.quiet; i++) { w.step(p(w)); l.watch(w); w.beats = []; } assert.ok(w.surf!.taken); for (let i = 0; i < 30; i++) { w.step(REST); l.watch(w); w.beats = []; } assert.equal(l.shown?.of, 'depth'); for (let i = 0; i < 60; i++) { w.step(press({ z: i % 40 < 20 ? 1 : -1 })); l.watch(w); w.beats = []; } assert.ok(l.learned.includes('depth')); w.step(REST); l.watch(w); assert.equal(l.shown, null);
});
test('before the first blow that comes at him time slows down, and the way past it is shown', () => {
  const w = new World('village', { seed: 3 }), l = new Lessons(['walk', 'depth', 'cut']); let slow = 0, asked = 0; for (let i = 0; i < 3000 && !asked; i++) { w.step(press({ x: w.foes().some(f => Math.abs(f.x - w.hero.x) < 70) ? 0 : 1 })); l.watch(w); w.beats = []; if (l.shown?.of === 'roll') { asked++; slow = w.slow; assert.ok(l.shown.now && l.shown.keys[0] === 'shield' && /^(on|off)$/.test(l.shown.keys[1])); } }
  assert.equal(asked, 1); assert.ok(slow > 0); const dir = l.shown!.keys[1] === 'on' ? 1 : -1; for (let i = 0; i < 12; i++) { w.step(press({ guard: true, x: dir })); l.watch(w); w.beats = []; } assert.ok(l.learned.includes('roll'));
});
test('a player who gets through the village has learned what he needs, and nobody who never does it is asked for ever', () => {
  const learned: Lesson[] = []; for (const seed of [1, 2, 3]) { const w = new World('village', { seed, intro: true }), l = new Lessons(learned), p = player(seed); for (let i = 0; i < 60 * 150 && !w.over; i++) { w.step(p(w)); l.watch(w); w.beats = []; } } for (const l of ['walk', 'depth', 'cut', 'roll'] as Lesson[]) assert.ok(learned.includes(l), learned.join());
  const w = new World('village', { seed: 3, intro: true }), l = new Lessons([]); let shown = 0; for (let i = 0; i < 3000; i++) { w.step(REST); l.watch(w); w.beats = []; if (l.shown) shown++; } assert.ok(shown < 2000, String(shown)); assert.ok(shown > 300);
});
test('what he has learned is kept, and a run teaches nobody', () => {
  assert.deepEqual(FRESH.learned, []); assert.deepEqual(mend({ v: 8, learned: ['roll', 'walk', 'fly'] }).learned, ['walk', 'roll']); assert.equal(new Set(LESSONS).size, LESSONS.length);
});
