// The first fight in the deep from half of it on (keeper.ts): it does what he does, a little later and where he stood. Then somebody sleeps in it, and in the end it is he who stands there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALLEY, BOAT, KNEES } from '../src/papa/keeper';
import { MOVES } from '../src/papa/moves';
import { mend, POINTS } from '../src/papa/save';
import { TALES } from '../src/papa/tale';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
const start = (o: ConstructorParameters<typeof World>[1] = {}) => { const w = new World('deep', { half: 'keeper', seed: 3, gifts: ['bell', 'chain', 'ember', 'storm'], ...o }); return { w, h: w.hero, a: w.child!, k: w.keeper! }; };
type Play = (i: number) => Partial<Pad>;
const run = (w: World, ticks: number, pad: Play = () => ({}), until: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !until(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const voices = (l: Beat[]) => l.flatMap(b => b.k === 'voice' ? [b.name] : []), films = (l: Beat[]) => l.flatMap(b => b.k === 'seen' ? [b.pic] : []), cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
const once = (key: 'attack' | 'jump' | 'guard', at = 4, long = 3): Play => i => ({ [key]: i >= at && i < at + long });
/** It has nothing left, and its chest is open. */
const open = () => { const s = start(); run(s.w, 80); s.a.hp = 0; s.k.wear(s.w, s.a); const l = run(s.w, 420, () => ({}), () => s.k.part === 'open' && !s.w.scene); assert.equal(s.k.part, 'open'); return { ...s, l }; };

test('half of it is gone: it looks at him, holds its hand up as he holds his sword, and nothing he did before that comes back to him', () => {
  const w = new World('deep', { seed: 3 }), h = w.hero, a = w.child!; run(w, 80); a.hp = a.max / 2 + 1; h.x = a.x - 40; h.z = a.z; h.face = 1; w.set(a, 'press'); w.stepTo(a, 5); run(w, 60, once('attack', 2), () => !!w.keeper); assert.ok(w.keeper, 'his blow has taken it'); assert.equal(a.hp, a.max / 2);
  const was = h.hp, seen: string[] = []; run(w, 380, () => { if (seen.at(-1) !== a.move) seen.push(a.move); return {}; }, () => !w.scene); assert.equal(h.hp, was, 'he can’t move here, so nothing may hurt him'); assert.match(seen.join(' '), /raises upright drops/); assert.equal(w.keeper!.part, 'fights'); assert.equal(w.mood, 'rage');
});
test('what he does comes back a little later, where he stood', () => {
  const { w, h, a, k } = start(); run(w, 90); const at = h.x, z = h.z; h.face = 1; run(w, 5, once('attack', 1)); assert.ok(k.next, 'it has seen it'); assert.ok(Math.abs(k.next.x - at) < 12); const due = k.next.at - w.tick; assert.ok(due > 24, `${due}`);
  h.x = at + 200; const n = run(w, 140, () => ({}), () => !!w.now(a).hit).length; assert.ok(n > 0 && w.now(a).hit, a.move); assert.ok(Math.abs(a.x - at) < 40, `${a.x} ${at}`); assert.ok(Math.abs(a.z - z) < 10); run(w, 60); assert.equal(h.hp, h.max, 'and he isn’t there any more');
  const s = start(); run(s.w, 90); run(s.w, 110, once('attack', 1)); assert.ok(s.h.hp < s.h.max, 'whoever stays gets it');
});
test('the less is left of it, the sooner it comes', () => { const { w, a, k } = start(), full = k.late(w); a.hp = 1; assert.ok(full > 36 && k.late(w) < full / 2, `${full} ${k.late(w)}`); });
test('at first it is enough to get away once; in the end every single blow finds him where he is by then, and he has to get away as often as he has struck', () => {
  const two = (left: number, again: boolean) => {
    const { w, h, a } = start(); run(w, 90); a.hp = a.max / 2 * left; h.x = 700; h.z = 40; h.face = 1; a.x = 640; a.z = 40; let rolled = 0, on = 0;
    run(w, 200, i => { if (i < 24) return { attack: i % 12 < 3 }; if (!rolled && h.move !== 'cut1') { rolled = 1; on = i + 5; } if (again && rolled === 1 && i > on + 12 && /^(slaps|strikes)$/.test(a.move) && a.step === 1 && Math.abs(a.x - h.x) < 84) { rolled = 2; on = i + 5; } return i < on ? { guard: true, x: 1 } : {}; }); assert.ok(rolled); return h.max - h.hp;
  };
  assert.equal(two(.95, false), 0); assert.ok(two(.5, false) > 0); assert.equal(two(.5, true), 0);
  const { w, a } = start(); run(w, 90); a.hp = a.max / 2 * .5; assert.ok(cues(run(w, 10), 'ocry') > 0, 'one hears that something has changed'); assert.equal(cues(run(w, 200), 'ocry'), 0);
});
test('whoever does nothing is left alone, and when he holds his guard it holds its hand', () => {
  const { w, h, a, k } = start(); run(w, 900); assert.equal(h.hp, h.max); assert.equal(k.answers, 0); assert.equal(a.move, 'idle');
  run(w, 160, () => ({ guard: true })); assert.equal(a.move, 'upright'); run(w, 60); assert.ok(/^(drops|idle)$/.test(a.move), a.move); assert.equal(h.hp, h.max, 'where it falls down nobody stands');
});
test('from every blow of his something else comes: flat, as a fist, after him along the water, or out of it from below', () => {
  const back = (move: string) => { const { w, h, a } = start(); run(w, 90); w.set(h, move); let got = ''; run(w, 130, () => ({}), () => /^(slaps|hammers|trails|jumps)$/.test(got = a.move)); return got; };
  assert.deepEqual(['cut1', 'slam', 'dash', 'crouch'].map(back), ['slaps', 'hammers', 'trails', 'jumps']);
});
test('what he still had going when half of it went is nothing: his full bar runs out in the scene, nothing answers it there, and nobody dies while something is told', () => {
  const w = new World('deep', { half: 'keeper', intro: true, seed: 3 }), h = w.hero; run(w, 40); assert.ok(w.scene); w.keeper!.storms(w); assert.equal(w.keeper!.next, null); h.hp = 5; w.hurt(h, { dmg: 60, from: 0, to: 0, depth: 0, push: 0, stop: 0, lift: 4 }, w.child!, 1); assert.equal(h.hp, 1);
  const l = run(w, 500, () => ({}), () => !w.scene); assert.ok(!w.scene && !w.over && h.hp >= 1, `${h.hp}`); assert.ok(!l.some(b => b.k === 'lost')); assert.equal(w.keeper!.part, 'fights');
});
test('in the end it looks where he is, but its dark place stands still before the hand comes down, and it says when that is', () => {
  const { w, h, a, k } = start(); run(w, 90); a.hp = a.max * .2; assert.ok(k.finds(w)); let still = 0, was = NaN, at = 0; run(w, 220, i => ({ attack: i >= 4 && i < 7, x: i > 12 ? -.5 : 0 }), () => { const n = k.next; if (n) { if (n.x === was) still++; else still = 0; was = n.x; at = n.at - n.falls; } return a.move === 'slaps'; });
  assert.equal(a.move, 'slaps'); assert.ok(still >= 7 && still <= 11, `it stood still for ${still}`); assert.ok(Math.abs(w.tick - at) <= 1, `${w.tick} ${at}`); assert.ok(Math.abs(was - h.x) < 24, 'he has walked on, and it was right behind him');
});
test('it goes down on its knees and opens, and somebody sleeps in it', () => {
  const { w, a, k, l } = open(); assert.deepEqual(films(l), ['asleep']); assert.equal(w.boss, null); assert.equal(w.foes().length, 0); assert.equal(w.waif.body, 'sleeps'); assert.ok(a.hp >= 1); run(w, 400); assert.equal(k.part, 'open', 'it is he who has to do it');
  assert.equal(k.asks(w), Math.abs(w.waif.x - w.hero.x) < KNEES.near ? 'blade' : w.waif.x > w.hero.x ? 'on' : 'off');
});
test('from wherever he strikes, he is the one who did it, and the sword stays in there', () => {
  for (const [side, z, face] of [[-60, 40, -1], [70, 70, 1], [-20, 4, 1]] as const) {
    const { w, h, k } = open(); h.x = w.waif.x + side; h.z = z; h.face = face; const l = run(w, 700, once('attack', 2), () => k.part === 'bows' && !w.scene); assert.deepEqual(films(l), ['woke']); assert.equal(k.part, 'bows', `${side} ${z}`); assert.ok(voices(l).includes('demon_good')); assert.equal(h.move, 'bare'); assert.equal(k.stuck, null);
    assert.match(readFileSync('src/papa/child.ts', 'utf8'), /pierces:/); assert.ok(MOVES.hero.leaves);
  }
});
test('its hand lies there and doesn’t bar his way to it, on whichever side it has fallen', () => {
  for (const side of [-1, 1] as const) { const { w, h, a, k } = open(); h.x = w.waif.x + side * 170; h.z = 3; a.x = w.waif.x + side * 118; a.z = 3; run(w, 260, () => ({ x: -side as 1 | -1 }), () => Math.abs(w.waif.x - h.x) < KNEES.near - 6); assert.ok(Math.abs(w.waif.x - h.x) < KNEES.near, `${side}: ${Math.abs(w.waif.x - h.x)}`); assert.equal(k.part, 'open'); }
});
test('nobody is hurt any more on his way to her, and everybody he has struck down kneels', () => {
  const { w, h, k } = start({ half: 'bows' }); const from = h.x; run(w, 1100, () => ({ x: 1 }), () => !!w.scene); assert.ok(h.x - from > ALLEY.far - ALLEY.near - 30, `${h.x - from}`); assert.equal(k.dead.length, 14); assert.ok(k.dead.every(d => d.up > .5), 'they are all there'); assert.equal(h.hp, h.max);
  const names = new Set(k.dead.map(d => d.who)); for (const who of ['morrow', 'giant', 'sevrin', 'veyra'] as const) assert.ok(names.has(who), who); for (const d of k.dead) for (const p of d.pics) assert.ok(frames[d.who][p], `${d.who} ${p}`);
});
test('he brings her to the boat, and then it takes him: from there on it is a film that waits for his hand', () => {
  const { w, h, k } = start({ half: 'bows' }); const l = run(w, 3200, () => ({ x: 1 }), () => w.over); assert.equal(k.part, 'taken'); assert.ok(w.over); assert.deepEqual(films(l), ['embrace', 'parts']); assert.ok(cues(l, 'ghands') > 0); assert.ok(BOAT.far > 100); assert.ok(h.hp > 0);
});
test('as long as he holds her hand nothing is decided; it is his hand that opens, and then all of it comes back', () => {
  assert.ok(TALES.parts.shots.every(s => s.pic === 'sea-parts')); assert.deepEqual(TALES.lets.shots.map(s => s.pic), ['sea-parts']); const back = TALES.takes; assert.deepEqual(back.shots.map(s => s.pic), ['deep-sink', 'yard3', 'yard2', 'yard1', 'yard', 'heart'], 'the last thing he has is the first evening, and then it is he who sleeps there');
  assert.equal(back.notes.filter(n => n.voice === 'demon_mine').length, 1); const others = Object.entries(TALES).filter(([k]) => k !== 'takes' && k !== 'hold').flatMap(([, s]) => s.notes); assert.equal(others.filter(n => n.voice === 'demon_mine').length, 0, 'it says that nowhere else on this way');
});
test('then it is he who gets up out of the sea, and she calls for her father', () => {
  const { w, k, a } = start({ half: 'wakes' }); assert.equal(k.part, 'wakes'); const seen = new Set<string>(); const l = run(w, 1400, () => { seen.add(w.waif.body); return { attack: true, x: 1 }; }, () => w.over); assert.ok(w.over); assert.ok(seen.has('look') || seen.has('reach'), [...seen].join(' ')); assert.ok(voices(l).some(v => /^girl_/.test(v)), voices(l).join(' ')); assert.ok(l.some(b => b.k === 'end')); assert.ok(a);
});
test('a fair player gets through, and it never lasts for ever', () => { const r = [1, 2, 3, 4, 5, 6].map(s => fight('deep', s, { half: 'keeper', gifts: ['bell', 'chain', 'ember', 'storm'] })); assert.ok(r.every(x => x.how === 'end' && x.sec > 60 && x.sec < 150), JSON.stringify(r.map(x => [x.how, Math.round(x.sec)]))); });
test('whoever stood before the old end stands before this now', () => {
  for (const at of ['child', 'keeper', 'turned'] as const) assert.ok(POINTS.includes(at)); const s = mend({ v: 9, at: 'song', far: 'song', reach: 35 }); assert.equal(s.at, 'keeper'); assert.equal(s.reach, POINTS.indexOf('keeper')); assert.equal(mend({ v: 4, at: 'song', reach: 18 }).reach, POINTS.indexOf('keeper'));
});
