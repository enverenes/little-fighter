// The sluice (sluice.ts, leak.ts): the boy goes in alone. He can't fight, but they hear him, and their weight opens everything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { World, REST, type Actor, type Beat, type Pad } from '../src/papa/world';
import { across, DROP, EARS, LAST, MOUTHS, NEEDS, PULLS, REACH, SLUICE, WAY, WEIGHS, type Big, type Sluice } from '../src/papa/sluice';
import { mend, POINTS, reached } from '../src/papa/save';
import { STRETCHES } from '../src/papa/stretches';
import { fight } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const alone = (opts: ConstructorParameters<typeof World>[1] = {}): { w: World; s: Sluice; h: Actor } => { const w = new World('sluice', { seed: 5, ...opts }); return { w, s: w.stretch as Sluice, h: w.hero }; };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const once = (key: 'attack' | 'jump') => (i: number): Partial<Pad> => ({ [key]: i === 1 });
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** Nothing drips. */
const dry = (s: Sluice) => { (s as unknown as { due: number[] }).due = MOUTHS.map(() => 1e9); s.drops = []; };
const one = (s: Sluice, who: string, n = 0): Big => s.bigs.filter(b => b.a.who === who)[n];
/** Somebody already stands somewhere and waits. */
const put = (b: Big, x: number, z = 30) => { b.a.x = x; b.a.z = z; b.s = 'listens'; b.t = 0; b.to = { x, z }; };

test('he goes in after the smith, before the night', () => { const i = POINTS.indexOf('sluice'); assert.equal(POINTS[i - 1], 'crucible'); assert.equal(POINTS[i + 1], 'night'); const s = mend(null); reached(s, 'sluice', 1); assert.equal(s.reach, i); assert.equal(s.at, 'sluice'); assert.ok(STRETCHES.sluice.pieces); });
test('here the boy is the one who is played, and he has nothing to fight with', () => { const { w, h } = alone({ intro: true }); assert.equal(h.who, 'boy'); assert.equal(h.move, 'sit'); assert.equal(w.foes().length, 0); assert.equal(w.rage, 0); });
test('the hammer falls three times more, and then no more', () => { const { w, s, h } = alone({ intro: true }), l = run(w, 700); assert.equal(cues(l, 'anvil'), 3); assert.equal(h.move, 'idle', 'then he gets up'); assert.ok(s.t > 600); });
test('only he fits through the bars', () => {
  const { w, s, h } = alone(); dry(s); h.x = WAY.bars - 30; run(w, 60, () => ({ x: 1 })); assert.ok(h.x > across(WAY.bars, h.z) + 20); const b = one(s, 'bearer'); b.a.x = 300; b.a.z = 34; b.s = 'goes'; b.t = 0; b.to = { x: 60, z: 34 }; h.x = 420; run(w, 400); assert.ok(b.a.x > across(WAY.bars, 34));
});
test('whoever hears the whistle comes, and whoever is too far away does not', () => {
  const { w, s, h } = alone({ wave: 2 }); dry(s); const l = one(s, 'ladler'); h.x = l.a.x - REACH - 30; h.x = Math.max(h.x, across(WAY.shutter, h.z) + 20); l.a.x = h.x + REACH + 12; run(w, 3, once('attack')); assert.equal(l.s, 'stands'); run(w, 60); l.a.x = h.x + REACH - 40; const c = run(w, 3, once('attack')); assert.equal(l.s, 'hears'); assert.ok(cues(c, 'whistle') >= 1);
  run(w, EARS.hears + 40); assert.equal(l.s, 'goes'); assert.equal(l.a.face, -1);
});
test('the rotten door only gives way to somebody who runs into it', () => {
  const { w, s, h } = alone(); dry(s); h.x = WAY.door - 60; run(w, 200, () => ({ x: 1 })); assert.ok(h.x < across(WAY.door, h.z)); assert.equal(s.broke, -1); const l = run(w, 4, once('attack')); assert.equal(one(s, 'bearer').s, 'hears'); l.push(...run(w, 260, () => ({ guard: true }), () => s.broke >= 0)); assert.ok(s.broke >= 0); assert.equal(cues(l, 'doorbreak'), 1); assert.ok(l.some(b => b.k === 'own' && b.what === 'door')); assert.equal(one(s, 'bearer').s, 'lies');
});
test('whoever makes himself small is stepped over, and whoever does not is knocked down', () => {
  for (const small of [true, false]) { const { w, s, h } = alone({ wave: 2 }); dry(s); const l = one(s, 'ladler'); h.x = 1450; h.z = 40; l.a.x = 1520; l.a.z = 40; l.s = 'goes'; l.t = 0; l.to = { x: 1390, z: 40 }; run(w, 120, () => ({ guard: small })); assert.equal(s.falls, small ? 0 : 1); assert.ok(l.a.x < 1440); assert.equal(h.hp, 100); }
});
test('after too many falls he stays down, and each part can be begun again', () => {
  const { w, s } = alone(); const over: Beat[] = []; for (let i = 0; i < 4; i++) { s.spared = 0; (s as unknown as { trips(w: World, d: number): void }).trips(w, 1); over.push(...run(w, 90)); } assert.ok(w.over); assert.ok(over.some(b => b.k === 'lost'));
  SLUICE.starts.forEach((x, part) => { const { w, s, h } = alone({ wave: part }); assert.equal(h.x, x); assert.equal(w.wave, part); assert.equal(s.broke >= 0, part > 0); assert.ok(s.bigs.length > 0); }); const { w: a, s: q, h } = alone(); q.broke = 500; dry(q); h.x = SLUICE.starts[1] + 60; run(a, 3); assert.equal(a.wave, 1);
});
test('the shutter is open as long as somebody stands on the plate', () => {
  const { w, s, h } = alone({ wave: 1 }); dry(s); h.x = 1010; const u = one(s, 'husk'); run(w, 60); assert.equal(s.shut, 0); put(u, across(WAY.plate[0] + 38, 30)); run(w, 80); assert.equal(s.shut, 1); u.t = 0; u.a.x = 1240; const l = run(w, 120); assert.equal(s.shut, 0); assert.equal(cues(l, 'gslam'), 1); h.x = across(WAY.plate[0] + 38, h.z); run(w, 60); assert.ok(s.shut > .05 && s.shut < .3, 'he himself weighs next to nothing, but one sees what hangs on it'); h.x = across(WAY.shutter, h.z) - 12; run(w, 60, () => ({ x: 1 })); assert.ok(h.x < across(WAY.shutter, h.z));
});
test('the ring lifts the grate in five pulls, and every pull is heard', () => {
  const { w, s, h } = alone({ wave: 2 }); dry(s); const l = one(s, 'ladler'); h.x = WAY.ring - 10; h.z = 14; run(w, 3, once('attack')); assert.equal(h.move, 'pull'); assert.equal(s.pulls, 1); assert.equal(l.s, 'hears'); run(w, 30); run(w, 3, () => ({ guard: true })); assert.ok(s.small, 'he can let go and hide'); for (let i = 0; i < 12 && s.pulls < PULLS; i++) { s.spared = 80; run(w, 70, once('attack')); } assert.equal(s.pulls, PULLS); run(w, 80); assert.equal(s.grate, 1);
  h.z = 50; h.x = 1580; l.a.x = 1440; run(w, 90, () => ({ x: 1 })); assert.ok(h.x > across(WAY.grate, h.z));
});
test('the scale needs all of them at the same time', () => {
  assert.equal(2 * WEIGHS.husk! + WEIGHS.ladler!, NEEDS); const { w, s, h } = alone({ wave: 2 }); dry(s); s.pulls = PULLS; s.grate = 1; h.x = 1880; const mid = across((WAY.scale[0] + WAY.scale[1]) / 2, 30), u = [one(s, 'husk'), one(s, 'husk', 1)], l = one(s, 'ladler');
  put(u[0], mid); put(u[1], mid + 14); run(w, 200); assert.equal(s.load, 4); assert.equal(s.end, -1); assert.ok(s.down > .7 && s.down < .9); put(u[0], mid); put(u[1], mid + 14); put(l, mid - 20); run(w, 60); assert.ok(s.end >= 0);
});
test('hot iron is announced before it falls, and burns whoever stands under it', () => {
  assert.ok(DROP.warns + DROP.falls >= 60); const { w, s, h } = alone({ wave: 2 }); dry(s); h.x = 1500; h.z = 40; s.drops.push({ x: 1500, z: 40, t: 0, seen: false }); const l = run(w, DROP.warns + DROP.falls - 2); assert.equal(s.falls, 0); assert.equal(cues(l, 'cpour'), 1); run(w, 4); assert.equal(s.falls, 1);
  for (const [x, , every] of MOUTHS) { assert.ok(every > DROP.warns + DROP.falls + DROP.burns); assert.ok(Math.abs(x - SLUICE.starts[1]) > 20); }
});
test('the glowing run has to be jumped', () => {
  const { w, s, h } = alone({ wave: 1 }); dry(s); h.x = across(WAY.run[0], h.z) - 30; run(w, 30, () => ({ x: 1 })); assert.equal(s.falls, 1); assert.ok(h.x < across(WAY.run[0], h.z)); run(w, 90); h.x = across(WAY.run[0], h.z) - 34; run(w, 60, i => ({ x: 1, jump: i === 8 })); assert.equal(s.falls, 1); assert.ok(h.x > across(WAY.run[1], h.z));
});
test('the sea comes in, the fires go out, he whistles once, and nobody answers', () => {
  const { w, s, h } = alone({ wave: 2 }); dry(s); h.x = 1840; s.end = 0; const l = run(w, LAST.over + 10); assert.ok(l.some(b => b.k === 'cleared')); assert.equal(cues(l, 'quench'), LAST.fires); assert.equal(cues(l, 'whistle'), 1); assert.equal(cues(l, 'seagate'), 1); assert.equal(h.move, 'sit'); assert.equal(h.y, 25); assert.ok(s.bigs.every(b => b.s === 'lies')); assert.equal(s.out, LAST.fires); assert.ok(!l.some(b => b.k === 'say'));
});
test('everything it needs is there: pictures and recordings', () => {
  for (const f of ['sluice-far.webp', 'sluice-floor.webp', 'sluice.webp', 'sluice.json']) assert.ok(existsSync('public/papa/art/' + f), f); const code = readFileSync('src/papa/sluice.ts', 'utf8'); assert.ok(!/Math\.random/.test(code)); const names = [...code.matchAll(/cue\('(\w+)'/g), ...code.matchAll(/name: '(\w+)'/g)].map(m => m[1]); assert.ok(names.length > 14); for (const n of names) assert.ok(n in list.takes, n); for (const n of Object.keys((alone().s as Sluice).hum())) assert.ok(n in list.loops, n);
});
test('it can be done, on every level', () => { for (const [hard, least] of [[0, 4], [1, 4], [2, 3]] as const) { let n = 0; for (let i = 0; i < 4; i++) { const r = fight('sluice', i + 1, { hard, intro: true }); if (r.how === 'cleared' || r.how === 'won') n++; } assert.ok(n >= least, `${hard}: ${n}`); } });
test('wherever he stands at the door, the bearer hears him and breaks it', () => { for (const [z, off] of [[6, 0], [40, 0], [72, 0], [40, 40]]) { const { w, s, h } = alone(); dry(s); h.z = z; h.x = across(WAY.door, z) - 60; run(w, off ? 0 : 60, () => ({ x: 1 })); if (off) h.x = across(WAY.door, z) - off; run(w, 3, once('attack')); assert.equal(one(s, 'bearer').s, 'hears', String(z)); run(w, 300, () => ({ guard: true }), () => s.broke >= 0); assert.ok(s.broke >= 0, String(z)); } });
