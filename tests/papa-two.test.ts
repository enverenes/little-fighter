import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/papa/hard';
import { DEEDS, LAYS, written } from '../src/papa/hands';
import { Lessons } from '../src/papa/lesson';
import { MOVES } from '../src/papa/moves';
import { OWED } from '../src/papa/owed';
import { mendRun, offers, setOut, take } from '../src/papa/run';
import { FRESH, mend, reached, wields } from '../src/papa/save';
import { FOLLOWS, TURN } from '../src/papa/two';
import { ARMS, REST, World, type Actor, type Arm, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** The two of them alone on an open street, and the other one only stands there. */
const alone = (o: { arm?: Arm; spare?: Arm; hard?: 0 | 1 | 2; dx?: number; hp?: number } = {}) => {
  const w = new World('village', { seed: 5, arm: o.arm, spare: o.spare, hard: o.hard }); w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); w.hero.x = 700; w.cam = 380; const f = w.drown(700 + (o.dx ?? 46), w.hero.z, undefined, 'fisher'); f.x = 700 + (o.dx ?? 46); while (f.move === 'rise') w.step(REST); f.hp = f.max = o.hp ?? 400; w.hero.face = 1; w.beats = []; return { w, f, h: w.hero };
};
const HIT = { dmg: 20, from: 0, to: 0, depth: 9, push: 1, stop: 0 };
const calm = (f: Actor) => { f.wait = 999; };

/* ---------- what he can win back ---------- */
test('a part of a wound waits for him: a blow that lands brings some of it back, and never more than there was', () => {
  const { w, f, h } = alone(); calm(f); w.hurt(h, HIT, f, -1); assert.equal(h.hp, 80); assert.equal(w.owed.left, 20 * LEVELS[1].owed); while (h.move === 'hurt') { calm(f); w.step(REST); } assert.equal(w.owed.left, 20 * LEVELS[1].owed, 'while he can do nothing it does not go');
  h.face = 1; f.x = h.x + 46; f.z = h.z; let most = 0; for (let i = 0; i < 200; i++) { calm(f); f.x = h.x + 46; const was = h.hp; w.step(press({ attack: i % 12 === 0 })); most = Math.max(most, h.hp - was); }
  assert.ok(h.hp > 80 && h.hp <= 80 + 20 * LEVELS[1].owed + 1e-6, String(h.hp)); assert.ok(most > 0 && most <= 13 * OWED.gives); assert.ok(w.owed.times > 0 && w.owed.left < .01);
});
test('whoever waits loses it, and on a calm sea more of it can be won than on a wild one', () => {
  const { w, f, h } = alone(); calm(f); w.hurt(h, HIT, f, -1); f.gone = true; w.step(REST); for (let i = 0; i < 40 + OWED.waits + 20 * LEVELS[1].owed / OWED.goes; i++) w.step(REST); assert.equal(w.owed.left, 0); assert.equal(h.hp, 80);
  const left = ([0, 1, 2] as const).map(hard => { const q = alone({ hard }); q.w.hurt(q.h, HIT, q.f, -1); return q.w.owed.left / (q.h.max - q.h.hp); }); assert.ok(left[0] > left[1] && left[1] > left[2] && left[2] > 0, left.join());
});
test('a second wound eats half of what the first one had left, and nothing comes back to the dead', () => {
  const { w, f, h } = alone(); w.hurt(h, HIT, f, -1); const one = w.owed.left; h.move = 'idle'; w.hurt(h, HIT, f, -1); assert.ok(Math.abs(w.owed.left - one * 1.5) < 1e-6); h.move = 'idle'; w.hurt(h, { ...HIT, dmg: 90 }, f, -1); assert.ok(h.hp <= 0); assert.equal(w.owed.left, 0); w.owed.left = 9; w.owed.lands(w, f, 50); assert.ok(h.hp <= 0);
});
test('from her he takes nothing back', () => {
  const w = new World('deep', { half: 'song' }); w.scene = null; w.waif.known = true; const h = w.hero, c = w.child!; w.hurt(h, HIT, c, -1); assert.equal(w.owed.left, 0);
});

/* ---------- two blades ---------- */
test('one key changes his blades, at any time, and without a second one it does nothing', () => {
  const { w, f } = alone({ arm: 'shard', spare: 'sword', dx: 300 }); calm(f); w.step(press({ swap: true })); assert.equal(w.arm, 'sword'); assert.equal(w.two.spare, 'shard'); assert.equal(w.hero.move, 'idle'); assert.ok(w.beats.some(b => b.k === 'turn' && !b.strikes && b.arm === 'sword' && b.spare === 'shard')); assert.equal(w.two.rest, 0);
  for (let i = 0; i < 30; i++) w.step(press({ swap: true })); assert.equal(w.arm, 'sword', 'held down it counts once'); w.step(REST); w.step(press({ jump: true })); for (let i = 0; i < 12; i++) w.step(REST); assert.ok(w.hero.y > 0); w.step(press({ swap: true })); assert.equal(w.arm, 'shard');
  const o = alone(); calm(o.f); o.w.step(press({ swap: true })); assert.equal(o.w.arm, 'sword'); assert.equal(o.w.two.spare, null); assert.ok(!o.w.beats.some(b => b.k === 'turn'));
});
/** He strikes once and presses the key right after it has landed. */
const follow = (arm: Arm, spare: Arm, dx = 46) => {
  const q = alone({ arm, spare, dx }), { w, f, h } = q; let was = f.hp; calm(f); w.step(press({ attack: true })); for (let i = 0; i < 60 && f.hp === was; i++) { calm(f); w.step(REST); } assert.ok(f.hp < was, `${arm} has to land`); was = f.hp; calm(f); for (let i = 0; i < 12; i++) { calm(f); w.step(press({ swap: i === 0 })); } return { ...q, was };
};
test('right after a blow that has landed the other one strikes at once, deeper than otherwise, and then not again for a while', () => {
  for (const arm of ARMS) for (const spare of ARMS) if (arm !== spare) { const { w, h } = follow(arm, spare); assert.equal(w.arm, spare); assert.equal(h.move, FOLLOWS[spare], `${arm} ${spare}`); assert.ok(MOVES.hero[FOLLOWS[spare]].steps.some(s => s.hit) || spare === 'quill'); assert.ok(w.two.rest > TURN.again - 20); }
  const { w, f, h, was } = follow('sword', 'shard'); let hit = 0; for (let i = 0; i < 40 && !hit; i++) { calm(f); w.step(REST); hit = was - f.hp; } const dmg = MOVES.hero.stab.steps.find(s => s.hit)!.hit!.dmg; assert.ok(Math.abs(hit - dmg * TURN.edge) < 1e-6, String(hit));
  while (!/^(idle|walk)$/.test(h.move)) { calm(f); w.step(REST); } h.face = 1; f.x = h.x + 40; f.z = h.z; w.step(press({ attack: true })); const had = f.hp; for (let i = 0; i < 30 && f.hp === had; i++) { calm(f); w.step(REST); } w.step(press({ swap: true })); for (let i = 0; i < 8; i++) w.step(REST); assert.notEqual(h.move, FOLLOWS.sword); assert.equal(w.arm, 'sword', 'he still changes them');
  for (let i = 0; i < TURN.again; i++) { calm(f); w.step(REST); } assert.equal(w.two.rest, 0);
});
test('what stands far away the sword reaches with a dash', () => {
  const { w, h } = follow('quill', 'sword', 190); assert.equal(w.arm, 'sword'); assert.equal(h.move, 'dash');
});
test('a new blade comes into his hand and the old one goes on his back, in the story and on a run', () => {
  const s = { ...FRESH, arms: [...FRESH.arms] }; reached(s, 'mill'); assert.equal(s.arm, 'shard'); assert.equal(s.spare, 'sword'); reached(s, 'pier'); assert.equal(s.arm, 'quill'); assert.equal(s.spare, 'shard'); wields(s, 'sword'); assert.deepEqual([s.arm, s.spare], ['sword', 'quill']); wields(s, 'sword'); assert.deepEqual([s.arm, s.spare], ['sword', 'quill']);
  const r = setOut(3, 9999, 'sword'); take(r, { k: 'arm', arm: 'anchor' }); assert.deepEqual([r.arm, r.spare], ['anchor', 'sword']); const w = new World('village', { run: { ...r, way: { land: 'shore', gives: 'scar', grim: false } } }); assert.equal(w.arm, 'anchor'); assert.equal(w.two.spare, 'sword'); w.two.changes(w, w.hero); assert.deepEqual([w.run!.arm, w.run!.spare], ['sword', 'anchor']);
  assert.ok(mendRun(JSON.parse(JSON.stringify(r)))); assert.equal(mendRun({ ...r, spare: 'spoon' }), null); assert.equal(mendRun({ ...r, spare: r.arm }), null); r.way = { land: 'shore', gives: 'arm', grim: false }; for (let n = 0; n < 40; n++) { r.seed = n; for (const p of offers(r, 2)) assert.ok(p.k === 'arm' && p.arm !== r.arm && p.arm !== r.spare); }
});
test('what was stored before there were two blades still fits: his keys stay his, and the last blade he won is on his back', () => {
  const old = mend({ v: 8, at: 'shells', reach: 18, arms: ['shard'], arm: 'shard', keys: { attack: 'KeyE', jump: 'KeyK', guard: 'KeyL', rage: 'KeyU', left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' } }); assert.equal(old.spare, 'sword'); assert.equal(old.keys.attack, 'KeyE'); assert.equal(old.keys.swap, 'KeyQ'); assert.equal(new Set(Object.values(old.keys)).size, DEEDS.length);
  assert.equal(mend({ v: 8, arms: ['shard', 'quill'], arm: 'quill', spare: 'quill' }).spare, 'shard'); assert.equal(mend({ v: 8, arm: 'sword' }).spare, null); assert.equal(FRESH.spare, null); for (const l of LAYS) { assert.equal(new Set(Object.values(l)).size, DEEDS.length); assert.ok(Object.values(l).every(k => written(k))); }
});
test('a player with two blades uses both, and gets through', () => {
  const r = [1, 2, 3, 4].map(seed => fight('foundry', seed, { arm: 'shard', spare: 'sword', gifts: ['bell', 'chain'] })); assert.ok(r.every(q => q.how !== 'stuck'), JSON.stringify(r)); const w = new World('foundry', { seed: 2, arm: 'shard', spare: 'sword', gifts: ['bell', 'chain'] }), p = player(2); let n = 0; const seen = new Set<string>(); for (let i = 0; i < 60 * 60 && !w.over; i++) { w.step(p(w)); seen.add(w.arm); n = w.two.times; w.beats = []; } assert.ok(n > 1 && seen.size === 2, `${n} ${[...seen]}`);
});

/* ---------- how he learns it ---------- */
test('the key for a blow goes away as soon as he has struck three times, whichever blade he holds; the held one only when it was held', () => {
  for (const arm of ARMS) { const { w, f } = alone({ arm }), l = new Lessons(['walk', 'depth', 'roll', 'guard']); w.locked = true; for (let i = 0; i < 150 && !l.learned.includes('cut'); i++) { calm(f); f.x = w.hero.x + 46; w.step(press({ attack: i % 12 === 0 })); l.watch(w); w.beats = []; } assert.ok(l.learned.includes('cut'), arm); }
  const { w, f } = alone(), l = new Lessons([]); for (let i = 0; i < 230; i++) { calm(f); f.x = w.hero.x + 46; w.step(press({ attack: i % 12 === 0 })); l.watch(w); w.beats = []; } assert.ok(!l.learned.includes('heavy')); for (let i = 0; i < 90; i++) { calm(f); w.step(REST); l.watch(w); } for (let i = 0; i < 40; i++) { calm(f); w.step(press({ attack: true })); l.watch(w); } assert.ok(l.learned.includes('heavy'));
});
test('with a wound that waits for him the key for a blow stands under a heart, and with two blades he is shown the one that changes them', () => {
  const all = ['walk', 'depth', 'cut', 'roll', 'guard', 'heavy', 'rage', 'leap', 'firm'] as const, { w, f, h } = alone(), l = new Lessons([...all]); w.hurt(h, HIT, f, -1); while (h.move !== 'idle') { calm(f); w.step(REST); } l.watch(w); assert.equal(l.shown?.of, 'back'); assert.equal(l.shown?.thing, 'i_heart'); assert.deepEqual(l.shown?.keys, ['blade']);
  const q = alone({ arm: 'shard', spare: 'sword' }), m = new Lessons([...all, 'back']); calm(q.f); q.w.locked = true; q.w.step(press({ attack: true })); m.watch(q.w); assert.equal(m.shown?.of, 'turn'); assert.equal(m.shown?.thing, 'i_blade'); let now = false; for (let i = 0; i < 20; i++) { calm(q.f); q.w.step(REST); m.watch(q.w); now ||= !!m.shown?.now; } assert.ok(now, 'the moment his blow has landed'); q.w.two.hit = 0; q.w.step(press({ swap: true })); for (let i = 0; i < 12; i++) q.w.step(REST); m.watch(q.w); assert.ok(m.learned.includes('turn'));
});
