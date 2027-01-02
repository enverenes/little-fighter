// The causeway out to the prison (causeway.ts): he carries a light from post to post, and as long as he holds it he cannot strike.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { BACK, CAUSE, REACH, TIDE, type Causeway } from '../src/papa/causeway';
import { POINTS } from '../src/papa/save';
import { fight } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** He stands beside the last lamp that burns, awake, and the sea keeps quiet until it is told otherwise. */
const at = (wave = 0, hard: 0 | 1 | 2 = 1): { w: World; c: Causeway; h: Actor } => { const w = new World('causeway', { seed: 5, wave, hard }), c = w.stretch as Causeway; run(w, 90); calm(c, 99999); alone(c); return { w, c, h: w.hero }; };
/** Nobody comes of himself. */
const alone = (c: Causeway) => { for (let i = 0; i < 20; i++) (c as unknown as { came: Set<number> }).came.add(i); };
const calm = (c: Causeway, ticks: number) => { (c as unknown as { calm: number }).calm = ticks; };
const tap = (w: World) => run(w, 30, i => ({ attack: i === 0 }));
/** The same, with the light already in his hand, or on the stones where he stands. */
const holding = (wave = 0, hard: 0 | 1 | 2 = 1) => { const a = at(wave, hard); a.h.x = CAUSE.posts[wave]; tap(a.w); assert.ok(a.c.hand, 'he has it'); return a; };
const laid = (wave = 0, x: number = CAUSE.posts[wave] + 190) => { const a = holding(wave); a.h.x = x; tap(a.w); assert.ok(a.c.down); return a; };

test('the causeway lies between the church and the prison', () => {
  const i = POINTS.indexOf('causeway'); assert.ok(i > POINTS.indexOf('church')); assert.equal(POINTS[i + 1], 'cells');
});
test('the first lamp still burns, the attack key takes its flame, and then he has no hand for the sword', () => {
  const { w, c, h } = at(); assert.equal(c.takes(w), null); run(w, 90, () => ({ x: 1 }), () => c.takes(w) === 'post'); assert.equal(c.takes(w), 'post', 'a few steps'); tap(w); assert.ok(c.hand); assert.equal(c.lit, 0); h.x = 400; let up = 0; run(w, 40, i => { up = Math.max(up, h.y); return { jump: i === 5, rage: i === 20 }; }); assert.equal(up, 0, 'no leap with it'); assert.ok(c.hand); const l = run(w, 40, i => ({ attack: i === 0 })); assert.ok(c.down, 'he puts it down instead'); assert.equal(l.some(b => b.k === 'swing'), false);
  assert.equal(c.set, 1); tap(w); assert.ok(c.hand, 'and takes it up again'); h.x = 400; const from = h.x; run(w, 60, () => ({ x: 1 })); const far = h.x - from; assert.ok(far > 60 && far < 120, 'he walks: ' + far);
});
test('a lamp he lights gives him strength, burns whoever stands at it, and is where he comes back to', () => {
  const { w, c, h } = holding(); h.x = CAUSE.posts[1] - 14; h.hp = 40; w.drown(CAUSE.posts[1] + 120, 40); run(w, 70); const f = w.foes()[0], had = f.hp; assert.ok(c.dark(w)); const l = run(w, 24, i => ({ attack: i === 0 }));
  assert.equal(c.lit, 1); assert.equal(w.wave, 1); assert.ok(h.hp > 60, String(h.hp)); assert.ok(f.hp < had); assert.ok(l.some(b => b.k === 'own' && b.what === 'lit' && b.n === 1)); assert.ok(c.hand, 'he keeps his own'); assert.ok(cues(l, 'eburst'));
  for (const wave of [1, 2, 3, 4]) { const a = at(wave); assert.equal(a.c.lit, wave); assert.equal(a.c.takes(a.w), 'post'); }
});
test('whoever walks past a dark lamp lights it with the next one', () => { const { w, c, h } = holding(1); h.x = CAUSE.posts[3]; assert.ok(c.dark(w)); tap(w); assert.equal(c.lit, 3); assert.ok(c.since.slice(0, 4).every(s => s >= 0)); assert.equal(w.wave, 3); });
test('the drowned do not come into the light, and in the dark they do', () => {
  const near = (light: boolean) => { const { w, c, h } = light ? laid() : at(); if (!light) h.x = CAUSE.posts[0] + 190; w.drown(h.x + 170, 40); let best = 999; for (let i = 0; i < 420; i++) { h.hp = 100; run(w, 1); const f = w.foes()[0]; if (f && f.move !== 'rise') best = Math.min(best, Math.abs(f.x - (c.down?.x ?? h.x))); } return best; };
  assert.ok(near(true) > REACH.stones * .55, 'kept off: ' + near(true)); assert.ok(near(false) < 80, 'not kept off: ' + near(false));
});
test('a shield bearer does not see it: he comes for it and breaks it', () => {
  const { w, c, h } = laid(1); const x = c.down!.x; h.x = x - 150; w.drown(x + 120, 40, undefined, 'bearer'); const l = run(w, 900, () => { h.hp = 100; h.x = x - 150; return {}; }, () => !c.down); assert.equal(c.down, null); assert.equal(c.lost, 1); assert.ok(c.out); assert.ok(cues(l, 'quench'));
  for (const f of w.foes()) f.hp = 0, w.set(f, 'dying'); run(w, 60); h.x = CAUSE.posts[1]; h.z = 30; assert.equal(c.takes(w), 'post', 'the last lamp gives him another'); tap(w); assert.ok(c.hand); assert.equal(c.glow, 1);
});
test('the more of them stand around it the smaller it gets, and alone it burns up again', () => {
  const { w, c, h } = holding(); h.x = 420; const full = c.light(w)!.r; for (const d of [-120, 120, 150]) w.drown(h.x + d, 40); run(w, 260, () => { h.hp = 100; for (const f of w.foes()) f.wait = 40; return {}; }); assert.ok(c.hand); const small = c.light(w)!.r; assert.ok(small < full * .75, small + ' of ' + full); assert.ok(small >= REACH.hand * REACH.least - .01);
  for (const f of w.foes()) f.hp = 0, w.set(f, 'dying'); run(w, 200); assert.equal(c.glow, 1);
});
test('struck, he drops it, and it goes on burning where it falls', () => {
  const { w, c, h } = holding(); h.x = 420; const f = w.person('fisher', 440, h.z, 30, 30); w.hurt(h, { dmg: 5, from: 0, to: 40, depth: 20, push: 3, lift: 0, stop: 2, shake: 1 }, f, -1); run(w, 3); assert.equal(c.hand, false); assert.ok(c.down); assert.equal(c.lost, 0);
});
test('the sea is seen and heard long before it comes', () => {
  const { w, c } = at(2); calm(c, 2); let first = -1; const l: Beat[] = []; for (let i = 0; i < 400 && (c.tide ?? -1) < 0; i++) { const b = run(w, 1); l.push(...b); if (first < 0 && cues(b, 'seabreath')) first = i; if (c.tide === 0) assert.ok(i - first >= 100, String(i - first)); }
  assert.equal(c.tide, 0); assert.ok(cues(l, 'seasurge')); assert.ok(c.hum(w).flood > .5); for (const wave of [0, 1]) { const a = at(wave); calm(a.c, 2); run(a.w, 200); assert.equal(a.c.tide, null, 'not before the third lamp'); }
});
test('it washes him off his feet, unless he holds on to a post', () => {
  const wave = (guard: boolean, x: number) => { const { w, c, h } = at(2); calm(c, 2); h.x = x; h.z = 30; run(w, 260, () => ({ guard }), () => (c.tide ?? -1) > 60); return { c, h, w }; }, post = CAUSE.posts[2];
  const held = wave(true, post), loose = wave(false, post), far = wave(true, post + 200); assert.equal(held.h.hp, 100); assert.equal(held.c.held, 1); assert.equal(held.h.z, 30); for (const a of [loose, far]) { assert.ok(a.h.hp < 97 && a.h.hp > 80, 'the first time only a little: ' + a.h.hp); assert.ok(a.h.z > 40); }
  const { w, c, h } = far, was = h.hp; calm(c, 2); run(w, 60); calm(c, 2); run(w, 400, () => ({}), () => (c.tide ?? -1) > 60); assert.ok(h.hp < was - 10, was + ' ' + h.hp);
});
test('it puts out a light on the stones, and takes the drowned with it', () => {
  const { w, c, h } = laid(2); h.x = CAUSE.posts[2]; h.z = 30; w.drown(h.x + 200, 30); w.drown(h.x - 160, 50); run(w, 60); const had = w.foes().length; assert.equal(had, 2); calm(c, 2); run(w, 260, () => ({ guard: true }), () => (c.tide ?? -1) > 100); assert.equal(c.down, null); assert.equal(c.lost, 1); assert.ok(w.foes().length < had); assert.ok(h.hp > 60);
});
test('far from every light he is not alone for long', () => { const { w, h } = at(1); h.x = CAUSE.posts[1] + 200; run(w, 420, () => { h.hp = 100; return {}; }); assert.ok(w.foes().length > 0); });
test('when the last lamp burns they fall, he looks back along the lights, one after the other, and the way is open', () => {
  const last = (skip: boolean) => { const { w, c, h } = holding(4); h.x = CAUSE.posts[5] - 10; w.drown(h.x + 130, 40); run(w, 60); const l = run(w, 200, i => ({ attack: i === 0 }), () => c.looks); assert.ok(c.looks); assert.equal(w.foes().length, 0); let seen = 0, thick = 0; if (skip) { run(w, 20); w.skip(); } l.push(...run(w, 1200, () => { if (c.seen(w) !== null) seen++; if (c.seen(w) !== null && seen === 1) thick = c.fog(w); return {}; }, () => c.done)); assert.ok(c.done); if (!skip) { assert.ok(seen > 340, 'the whole row: ' + seen); assert.ok(thick > .9, 'the picture changes in the fog: ' + thick); } assert.equal(l.filter(b => b.k === 'cue' && b.name === 'eglow' && b.level === .35).length, skip ? 0 : CAUSE.posts.length); assert.equal(h.face, 1); assert.equal(w.scene, null);
    l.push(...run(w, 900, () => ({ x: 1 }))); assert.ok(w.over); assert.ok(l.some(b => b.k === 'cleared')); return l; };
  last(false); last(true); assert.equal(BACK.fires.length, CAUSE.posts.length); assert.ok(BACK.ends - BACK.fires[5] > 120, 'and then nothing happens for a while');
});
test('every picture and every sound it asks for is there', () => {
  for (const f of ['causeway.webp', 'causeway.json', 'causeway-far.webp', 'causeway-floor.webp', 'causeway-wave.webp', 'causeway-back.webp']) assert.ok(existsSync('public/papa/art/' + f), f);
  const box = JSON.parse(readFileSync('public/papa/art/causeway.json', 'utf8')) as Record<string, unknown>; for (const n of ['post', 'lit', 'fire0', 'fire1', 'fire2', 'hand0', 'hand1', 'hand2', 'gaol0', 'gaol5', 'row1', 'row5', 'gate']) assert.ok(box[n] ?? (box as { boxes?: Record<string, unknown> }).boxes?.[n], n);
  const rules = readFileSync('src/papa/causeway.ts', 'utf8'); for (const [, n] of rules.matchAll(/\.cue\('(\w+)'/g)) assert.ok(n in list.takes, n); for (const n of ['flood', 'blaze', 'sea', 'wind']) assert.ok(n in list.loops, n);
});
test('it can be done from every lamp on, and it takes minutes, not hours', () => {
  for (const wave of [0, 2, 4]) { const r = fight('causeway', 11 + wave, { wave, skill: .8, hard: 0 } as Parameters<typeof fight>[2]); assert.equal(r.how, 'cleared', wave + ' ' + JSON.stringify(r).slice(0, 200)); assert.ok(r.sec < 200); }
});
