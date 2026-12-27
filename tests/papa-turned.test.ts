// The last fight the other way round (turned.ts, below.ts, heir.ts): whoever plays is what stands down here now, she comes with his sword, and there are three ways out of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVES } from '../src/papa/moves';
import { TALES } from '../src/papa/tale';
import { AWAY, SKIES, WADE } from '../src/papa/turned';
import { REST, World, type Beat, type Pad } from '../src/papa/world';

const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
const start = (o: ConstructorParameters<typeof World>[1] = {}) => { const w = new World('deep', { half: 'turned', seed: 3, ...o }); return { w, h: w.hero, a: w.child!, t: w.turned!, b: w.turned!.below }; };
type Play = (i: number) => Partial<Pad>;
const run = (w: World, ticks: number, pad: Play = () => ({}), until: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !until(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, voices = (l: Beat[]) => l.flatMap(b => b.k === 'voice' ? [b.name] : []), films = (l: Beat[]) => l.flatMap(b => b.k === 'seen' ? [b.pic] : []);
/** To her, and three blows whenever she is near enough. */
const beats = (w: World): Play => i => { const a = w.child!, h = w.hero, d = Math.abs(h.x - a.x); return { x: d > 40 ? Math.sign(h.x - a.x) : 0, z: Math.abs(h.z - a.z) > 8 ? Math.sign(h.z - a.z) : 0, attack: (d < 82 || /^(swats|swipes)$/.test(a.move)) && i % 7 < 3 }; };
/** The water has already shown them. */
const knows = (o: ConstructorParameters<typeof World>[1] = {}) => { const s = start(o); s.t.goesOn('knows'); s.b.begun = true; s.b.warm = 1; s.w.set(s.a, 'lies'); s.h.x = s.a.x + 160; return s; };
/** And he has her by the hand. */
const hand = () => { const s = knows(); run(s.w, 600, () => ({}), () => s.b.joined > 60); assert.ok(s.b.joined > 60, `${s.b.down}`); return s; };
/** He goes, and never raises it against her again. */
const home: Play = () => ({ x: 1 });

test('nothing happens until a key goes down, and then it is the great hand that moves, not she', () => {
  const { w, h, a, t } = start(); const hx = h.x, ax = a.x; run(w, 200); assert.equal(t.part, 'waits'); assert.equal(h.x, hx); assert.equal(a.x, ax);
  run(w, 170, () => ({ x: 1 })); assert.equal(t.part, 'fights'); assert.ok(a.x > ax + 60, `${a.x}`); assert.equal(h.x, hx, 'she only looks at it');
  const s = start(); run(s.w, 400); assert.equal(s.t.part, 'fights', 'and if none ever does, she doesn’t wait for ever');
});
test('one key is three blows, each one farther than the last, and the third runs over the water', () => {
  const { w, h, a } = start(); run(w, 90, () => ({ x: 1 })); h.x = a.x + 60; const seen: string[] = []; let rings = 0; run(w, 140, i => ({ attack: i % 6 < 3 })); w.rings.forEach(() => rings++);
  run(w, 400, i => { if (seen.at(-1) !== a.move) seen.push(a.move); if (w.rings.length) rings++; return { attack: i % 6 < 3 }; }); assert.match(seen.join(' '), /swats swipes pounds/); assert.ok(rings > 0);
});
test('the open palm throws her back when it comes up in the last moment, and later it only holds', () => {
  const blow = (first: number) => { const { w, h, a, t } = start(); run(w, 100, () => ({ x: 1 })); h.x = a.x + 46; h.z = a.z; h.face = -1; w.set(h, 'idle'); t.heir.mind = () => REST; run(w, first, () => ({ guard: true })); const was = a.hp, hit = { dmg: 12, from: 0, to: 60, depth: 20, push: 1, stop: 2 }; w.hurt(a, hit as never, h, -1); return { h, lost: was - a.hp, move: a.move }; };
  const early = blow(3), late = blow(60); assert.equal(early.h.move, 'thrown'); assert.equal(early.lost, 0); assert.equal(early.move, 'flings'); assert.notEqual(late.h.move, 'thrown'); assert.equal(late.lost, 1);
});
test('it goes under where he likes and comes up under her feet, and not even that lasts for ever', () => {
  const { w, h, a } = start(); run(w, 90, () => ({ x: 1 })); const from = a.x; let under = 0, most = 0; run(w, 260, i => { if (a.move === 'under') { under++; most = Math.max(most, a.x); } return { jump: i < 200, x: 1 }; }, () => a.move === 'grasps'); assert.equal(a.move, 'grasps'); assert.ok(most > from + 80, `${most} ${from}`); assert.ok(under < 110, `${under}`); assert.ok(h.hp > 0);
});
test('he strikes until he has her in his fist, and before that nothing kills her and nothing kills him', () => {
  for (const seed of [1, 2, 3, 4]) { const { w, h, a, t } = start({ seed }); let least = 999, his = 999; const play = beats(w); run(w, 4200, i => { least = Math.min(least, h.hp); his = Math.min(his, a.hp); return play(i); }, () => t.part === 'knows'); assert.equal(t.part, 'knows', `seed ${seed}`); assert.ok(least >= 34 && his >= 1, `${least} ${his}`); const l = run(w, 700, () => ({}), () => !w.scene); assert.deepEqual(films(l), ['twig']); assert.ok(t.below.warm > .9); assert.equal(w.scene, null); }
});
test('in his fist he sees a girl with a stick, and the blow that ends the picture is a sword', () => {
  const l = TALES.twig, said = l.notes.filter(n => n.voice), last = l.shots.at(-1)!.play!.at(-1)!; assert.ok(l.cuts); assert.deepEqual(said.map(n => n.voice), ['girl_again']); assert.ok(l.notes.some(n => n.cue === 'giggle')); assert.ok(last.of[Math.floor((l.len - last.at) * 24)] === 41, 'the stick is still on its way');
  const { w, h, a, t } = start(); run(w, 60, () => ({ x: 1 })); a.hp = a.max * .5; t.t = 9999; run(w, 400, () => ({}), () => !!w.scene); let soon = -1, seen = -1, in_ = -1, high = 0; for (let i = 0; i < 700 && w.scene; i++) { w.step({ ...REST }); for (const b of w.beats) { if (b.k === 'soon') soon = i; if (b.k === 'seen') seen = i; if (b.k === 'cue' && b.name === 'flesh') in_ = i; } w.beats = []; if (i === seen) high = h.y; }
  assert.ok(soon >= 0 && seen - soon > 90, 'the picture lies ready long before'); assert.ok(in_ - seen > 2 && in_ - seen < 8, `${in_ - seen}`); assert.ok(high > 80, 'she is above him'); assert.equal(h.y, 0); assert.equal(t.grip, 0);
});
test('whoever never touches a key gets there too, and is still alive', () => { const { w, a, t } = start(); run(w, 9000, () => ({}), () => t.part === 'knows'); assert.equal(t.part, 'knows'); assert.ok(a.hp >= 1); });
test('whatever the two of them do up there, there is a drawing of it down there', () => {
  const { w, h, a, b } = knows(), look = () => { for (const s of b.seen(w, a, w.tick)) assert.ok(frames[s.who][s.pic], `${s.who} ${s.pic} (${h.move}, ${a.move})`); };
  for (const move of Object.keys(MOVES.hero)) { h.move = move; for (let i = 0; i < MOVES.hero[move].steps.length; i++) { h.step = i; h.t = 0; for (const up of [0, 20]) { h.y = up; look(); } } } h.move = 'idle'; h.step = 0; h.y = 0;
  for (const move of Object.keys(MOVES.child)) { a.move = move; for (let i = 0; i < MOVES.child[move].steps.length; i++) { a.step = i; look(); } }
});
test('he takes his hand off her, lays down the stick, she lays down hers and runs to him', () => {
  const { w, a, b, t } = knows(); const l = run(w, 420, () => { assert.ok(b.seen(w, a, w.tick).every(s => frames[s.who][s.pic])); return {}; }); assert.ok(b.joined > 0); assert.ok(cues(l, 'patter') > 2); assert.equal(a.move, 'rests'); assert.equal(t.way, 0); assert.equal(t.asks, false); run(w, 260); assert.equal(t.asks, true, 'and only then a key is shown');
});
test('the way home: she strikes, he goes on, nothing kills him, what has grown on him falls off, and from some point on she only looks at him', () => {
  const { w, h, a, t } = hand(); let hits = 0, was = a.hp, late = 0; const sheds: number[] = [], from = a.x; const l = run(w, 3200, () => { if (a.hp < was - .5) { hits++; if (t.way > .8) late++; } was = a.hp; return { x: 1 }; }, () => !!w.scene);
  for (const b of l) if (b.k === 'shed') sheds.push(b.n); assert.deepEqual(sheds, [0, 1, 2, 3]); assert.ok(t.way >= 1 && a.x - from > 1400, `${t.way} ${a.x - from}`); assert.ok(hits >= 2, `${hits}`); assert.equal(late, 0); assert.ok(a.hp > 1 && h.hp > 0); assert.equal(voices(l).filter(v => v === 'girl_home').length, 2); assert.ok(h.x > a.x, 'she goes before him');
});
test('one blow on the way, and everything begins again', () => { const { w, t, b } = hand(); run(w, 500, home); assert.ok(t.way > .2); run(w, 4, i => ({ attack: i < 2 })); assert.equal(t.way, 0); assert.equal(b.joined, -1); run(w, 900, () => ({}), () => b.joined > 0); assert.ok(b.joined > 0, 'but he may think better of it'); });
test('the sea gives him back, she strikes him twice, he goes on, and then she knows him', () => {
  const { w, h, t } = hand(); run(w, 3200, home, () => t.part === 'man' && !w.scene); const l = run(w, 3000, home, () => w.over); assert.ok(w.over); assert.ok(l.some(b => b.k === 'end') && !l.some(b => b.k === 'lost')); assert.equal(cues(l, 'flesh'), WADE.blows.length); assert.equal(voices(l).filter(v => v === 'papa_here').length, 1); assert.deepEqual(films(l), ['palm', 'arms']); assert.ok(films(l).every(f => TALES[f].cuts && l.findIndex(b => b.k === 'soon' && b.pic === f) < l.findIndex(b => b.k === 'seen' && b.pic === f))); assert.ok(t.homewards && t.man!.move === 'wade' && h.move === 'wade'); assert.equal(h.face, 1);
});
test('who strikes her down has nothing left, and the evening goes out', () => { const { w, h, t, b } = knows(); h.hp = 3; const l = run(w, 3000, beats(w), () => w.over); assert.ok(w.over && h.hp <= 0); assert.equal(l.filter(q => q.k === 'lost').length, 1); assert.equal(t.part, 'over'); assert.equal(b.warm, 0); });
test('who has nothing left himself leaves the place empty, and the same hands come for her', () => {
  const { w, h, a, t } = knows(); a.hp = 2; let sinks = 0; const l = run(w, 4000, () => { if (h.move === 'sink') sinks++; return { attack: false, guard: false, x: t.calm > 60 ? .1 : 0, jump: false }; }, () => w.over || t.below.down >= 0); if (!w.over) { const s = knows(); s.t.goesOn('knows'); s.a.hp = 1; s.t.wear(s.w, s.a); const m = run(s.w, 1200, () => { if (s.h.move === 'sink') sinks++; return {}; }, () => s.w.over); assert.ok(s.w.over && m.some(q => q.k === 'lost')); assert.equal(s.h.move, 'gone'); assert.equal(s.w.waif.up, 0); }
  else assert.ok(l.some(q => q.k === 'lost')); assert.ok(sinks > 200, `${sinks}`);
});
test('whoever skips a scene is where it would have led him', () => {
  const s = start({ intro: true }); assert.ok(s.w.scene); s.w.skip(); run(s.w, 2); assert.equal(s.w.scene, null); assert.equal(s.w.waif.up, 1); assert.equal(s.h.x, AWAY.stands);
  const f = start(); run(f.w, 60, () => ({ x: 1 })); f.a.hp = f.a.max * .5; f.t.t = 9999; run(f.w, 200, () => ({}), () => !!f.w.scene); assert.ok(f.w.scene); f.w.skip(); run(f.w, 3); assert.equal(f.t.part, 'knows'); assert.equal(f.t.grip, 0); assert.ok(f.b.begun); run(f.w, 500, () => ({}), () => f.b.joined > 0); assert.ok(f.b.joined > 0);
  const h = hand(); run(h.w, 3200, home, () => !!h.w.scene); h.w.skip(); run(h.w, 2); assert.equal(h.t.part, 'man'); assert.ok(h.t.man); run(h.w, 1500, home, () => h.t.part === 'over'); h.w.skip(); run(h.w, 2); assert.ok(h.w.over);
});
test('nobody tells her what he can still do: his keys are never hers', () => { const { w, h, a } = start({ gifts: ['bell', 'chain', 'ember', 'storm'] }); run(w, 90, () => ({ x: 1 })); const l = run(w, 900, i => ({ guard: i % 40 < 20, rage: i % 90 < 5, jump: i % 70 < 9, attack: i % 13 < 3 })); assert.ok(h.hp > 0 && a.hp > 0); assert.equal(cues(l, 'peal'), 0); });
test('at the end of the water the great hand can’t push her out of the picture while the blow still stands', () => {
  for (const [x, side] of [[18, 1], [AWAY.wide - 18, -1]] as const) { const { w, h, a } = start(); run(w, 60, () => ({ x: 1 })); w.set(a, 'swats'); w.set(h, 'block'); h.x = x; a.x = x + side * 4; h.z = a.z; h.freeze = a.freeze = 30; h.y = 0; const l = run(w, 40, () => { assert.ok(h.x >= 18 && h.x <= AWAY.wide - 18, `${h.x}`); return {}; }); assert.ok(!l.some(b => b.k === 'cleared')); }
});
test('however far they have fought their way along the shore, it is never too far to go home, and the sky goes by all the way', () => {
  for (const off of [-9000, -700, 0, 2600, 9000]) {
    const { w, a, h, t } = start(); run(w, 60, () => ({ x: 1 })); a.x += off; h.x += off; w.waif.x += off; w.cam += off; const l = run(w, 9000, () => ({}), () => t.part === 'knows' && !w.scene); assert.ok(films(l).includes('twig')); assert.ok(Math.abs(t.behind(w.cam) - SKIES.at) < 60, `${t.behind(w.cam)}`);
    run(w, 900, () => ({}), () => t.below.joined > 60); const from = t.behind(w.cam); run(w, 4000, home, () => t.part === 'man'); assert.equal(t.part, 'man', `${off}`); const to = t.behind(w.cam); assert.ok(to - from > 200 && to < SKIES.most, `${from} ${to}`);
  }
});
