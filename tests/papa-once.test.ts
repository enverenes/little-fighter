// The second half of the last fight and what follows (once.ts, waif.ts): she does what he does, nobody can win, and the way out is the one from the first evening.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LATE } from '../src/papa/eve';
import { MOVES } from '../src/papa/moves';
import { TALES } from '../src/papa/tale';
import { LAY, SPARE, WAY } from '../src/papa/waif';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const ALL = ['bell', 'chain', 'ember', 'storm'], frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
/** The two of them in the evening light, a little after she has come up to him. */
const start = (o: ConstructorParameters<typeof World>[1] = {}) => { const w = new World('deep', { half: 'song', seed: 3, gifts: ALL, ...o }); run(w, 260); w.beats = []; return { w, h: w.hero, a: w.child!, o: w.waif.once!, g: w.waif.once!.girl }; };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), until: () => boolean = () => false) => { const all: (Beat & { at: number })[] = []; for (let i = 0; i < ticks && !until(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, voices = (l: Beat[]) => l.flatMap(b => b.k === 'voice' ? [b.name] : []);

test('she comes up to him out of the evening and does whatever he does, just as late as she did it then', () => {
  const { w, h, g, a } = start(); assert.ok(Math.abs(Math.abs(g.x - h.x) - 62) < 16, `${g.x - h.x}`); assert.equal(g.face, -h.face);
  const first = (pad: Partial<Pad>, his: string, hers: RegExp, hand: string) => { run(w, 60); let he = -1, she = -1, up = -1; run(w, 60, i => { if (he < 0 && h.move === his) he = i; if (she < 0 && hers.test(g.move)) she = i; if (up < 0 && a.move === hand) up = i; return i === 0 || pad.guard ? pad : {}; }); assert.ok(he >= 0 && she >= 0 && up >= 0, `${his} ${he} ${she} ${up}`); assert.ok(Math.abs(she - he - LATE) <= 2, `${his}: ${she - he}`); assert.ok(up <= she, 'and the great hand does it too'); };
  first({ jump: true }, 'crouch', /^rise$/, 'hop'); first({ guard: true }, 'guard', /^guard$/, 'ward'); first({ attack: true }, 'cut1', /^(cut|back)$/, 'again');
});
test('whoever keeps cutting meets her stick: it rings, she laughs now and then, and nobody bleeds', () => {
  const { w, h, a, o } = start({ arm: 'shard' }), was = a.hp, l = run(w, 900, i => ({ attack: i % 12 === 0 })); assert.ok(o.met >= 20, `${o.met}`); assert.equal(cues(l, 'clack'), o.met); assert.ok(h.hp > 90 && a.hp >= was, `${h.hp} ${a.hp}`); const laughs = voices(l).filter(v => v === 'girl_laugh').length; assert.ok(laughs >= 1 && laughs <= 4, `${laughs}`);
});
test('what he does with all his strength breaks through. She stands there and looks at him, it closes again, and nobody ever wins like this', () => {
  const { w, h, a, o, g } = start(); run(w, 40, i => ({ attack: i === 0 })); run(w, 60); a.hp = 300; const cut = { dmg: 40, from: 0, to: 0, depth: 0, push: 0, stop: 0, breaks: true }; w.set(a, 'again'); w.stepTo(a, 3); w.hurt(a, cut, h, 1);
  assert.ok(a.hp > 300); assert.equal(g.move, 'stand'); assert.equal(a.move, 'hurt'); const l = run(w, 200); assert.equal(voices(l).filter(v => v === 'girl_again').length, 1, 'and then she wants to go on'); assert.notEqual(g.move, 'stand'); assert.equal(o.known, false);
  for (let i = 0; i < 300; i++) { a.struck = []; w.set(a, 'again'); w.stepTo(a, 3); w.hurt(a, cut, h, 1); } assert.equal(a.hp, a.max);
});
test('her hand comes down on whoever stands in its way, but it stops before it kills him', () => {
  const { w, h } = start(); h.hp = SPARE + 1; let held = 0; run(w, 1600, i => { if (w.child!.move === 'tremble') held++; return { x: i % 50 < 25 ? 1 : -1, attack: i % 70 === 0 }; }); assert.ok(h.hp > 0 && held > 60, `${h.hp} ${held}`);
});
test('only who knows what she does can lay it down, and until the hand is open he may think better of it', () => {
  const { w, h, o } = start(); run(w, 300); assert.equal(h.move, 'idle', 'he stands there, and she waits for him to begin'); assert.equal(o.known, false);
  for (let n = 0; n < 4; n++) run(w, 80, i => ({ attack: i === 0 })); assert.ok(o.known); const l = run(w, LAY.still + 60); assert.equal(h.move, 'lower'); assert.deepEqual(voices(l), ['demon_drown']);
  run(w, 4, i => ({ attack: i === 0 })); assert.match(h.move, /^cut/); run(w, LAY.still + 120); assert.equal(h.move, 'lower'); run(w, LAY.open - 20, () => ({ guard: true })); assert.equal(w.scene, null); run(w, 40, () => ({ guard: true })); assert.ok(w.scene, 'and there it lies');
  const s = start(); run(s.w, 1100); assert.equal(s.h.move, 'lower', 'whoever has never struck at her gets there too');
});
test('he hums it as far as he knows it, nobody hums on for him, and then she does', () => {
  const { w, h, o, g } = start(); for (let n = 0; n < 4; n++) run(w, 80, i => ({ attack: i === 0 })); run(w, 900, () => ({ guard: h.move === 'lower' }), () => w.waif.bare >= 0); assert.ok(w.waif.bare >= 0 && w.waif.beyond); assert.equal(h.move, 'bare'); assert.equal(w.boss, null);
  run(w, 200); assert.equal(o.lying.length, 2, 'both of them have laid it down'); const calm = run(w, 400); assert.deepEqual(voices(calm), [], 'it waits for him'); const l = run(w, 1400, i => ({ attack: i === 5 })); assert.deepEqual(voices(l), ['papa_hum2', 'child_sings']);
  const him = l.find(b => b.k === 'voice' && b.name === 'papa_hum2')!.at, her = l.find(b => b.k === 'voice' && b.name === 'child_sings')!.at; assert.ok(her - him > 8.23 * 60 + 120, 'long enough to believe that nobody will'); assert.ok(o.held > 0 && Math.abs(g.x - h.x) < 20); assert.equal(l.filter(b => b.k === 'end').length, 1);
});
test('everything of his has its picture in the water, and so has everything of hers', () => {
  const { w, h, o } = start(); for (const [m, q] of Object.entries(MOVES.hero)) q.steps.forEach((s, i) => { h.move = m; h.step = i; h.t = 0; const pic = o.him(w, 0); assert.ok(frames.dad[pic], `${m} ${pic}`); }); for (const m of Object.values(MOVES.girl)) for (const s of m.steps) assert.ok(frames.girl[s.pic], s.pic);
});
test('what she carried goes under, and she is left. The way to her is his own, and it gets deeper with every step', () => {
  const w = new World('deep', { half: 'last', intro: true, seed: 2, gifts: ALL }), h = w.hero; const l = run(w, 520); assert.deepEqual(voices(l), ['girl_looked']); assert.equal(w.waif.up, 0); assert.ok(w.waif.small && w.waif.way); const from = h.x; run(w, 240); assert.equal(h.x, from, 'nobody walks for him');
  let deep = 0, back = 0; const way = run(w, 1500, () => { if (w.waif.sunk < deep - 1e-9) back++; deep = w.waif.sunk; return { x: 1 }; }, () => w.over); assert.equal(back, 0); assert.ok(deep > .9, `${deep}`); assert.deepEqual(voices(way), ['papa_coming', 'girl_papa']); assert.ok(Math.abs(w.waif.small!.x - h.x) <= WAY.near + 2); assert.equal(way.filter(b => b.k === 'end').length, 1);
});
test('what he paid with comes back in the order in which it went, the hand holds this time, and the song has an end', () => {
  assert.deepEqual(TALES.back.shots.map(s => s.pic), ['yard3', 'yard2', 'yard1', 'yard']); assert.equal(TALES.sink.stops!.length, 1); assert.equal(TALES.dawn.stops![0].voice, 'boy_last'); assert.ok(TALES.dawn.notes.some(n => n.voice === 'boy_most'));
  const code = readFileSync('src/papa/main.ts', 'utf8'); assert.match(code, /hold: \(\) => go\('sink'\)/); assert.match(code, /sink: \(\) => remember\('carry', \(\) => go\('dawn'\)\)/, 'and before the morning he carries her home once more');
});
test('a fair player gets there, and it takes him between half a minute and two', () => {
  const r = [1, 2, 3, 4, 5, 6].map(s => fight('deep', s, { half: 'song', gifts: ALL })); assert.ok(r.every(x => x.how === 'end' && x.sec > 25 && x.sec < 120), JSON.stringify(r.map(x => [x.how, x.sec])));
});
