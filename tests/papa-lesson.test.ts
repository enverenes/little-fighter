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
test('whoever has fallen short of an edge is told to hold the key, and whoever leaps high enough never', () => {
  const at = (short: boolean) => { const w = new World('roofs', { seed: 3, wave: 0, gifts: [] }), learned: Lesson[] = ['walk', 'cut', 'roll', 'guard', 'leap'], l = new Lessons(learned), land = w.land!; w.actors.splice(0, w.actors.length, w.hero); const go = (n: number, p: Partial<Pad>, fell = false) => { for (let i = 0; i < n; i++) { w.beats = []; w.step(press(p)); if (fell && !i) w.beats.push({ k: 'own', what: 'splash', x: w.hero.x, z: 0, n: 3 } as never); l.watch(w); } };
    land.stands(w.hero, 12.4 * 20, 100); w.hero.y = w.hero.vy = 0; w.set(w.hero, 'idle'); w.hero.face = 1; go(4, {}); assert.equal(l.shown, null, 'nobody is told before he needs it'); if (short) go(6, {}, true); else go(40, { jump: true }); go(60, {}); return { shown: l.shown, learned }; };
  const s = at(true); assert.equal(s.shown?.of, 'long'); assert.equal(s.shown?.how, 'hold'); assert.deepEqual(s.shown?.keys, ['leap']); const h = at(false); assert.ok(h.learned.includes('long')); assert.equal(h.shown, null);
});
test('nobody is asked for what he hasn’t given his word for', () => {
  for (const words of [[], ['great']] as const) { const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = new Lessons(['walk', 'cut', 'roll', 'guard', 'leap', 'long', 'back', 'mount', 'turn']); w.sworn = new Set(words); for (let i = 0; i < 240 && w.hero.move !== 'idle'; i++) w.step(REST);
    const f = w.person('fisher', w.hero.x + 110, 0, -1, 40); w.actors.push(f); w.land!.stands(f, w.hero.x + 110, 100); w.rage = 100; w.step(REST); w.rage = 100; l.watch(w); assert.equal(l.shown?.of, words.length ? 'rage' : undefined); }
});
