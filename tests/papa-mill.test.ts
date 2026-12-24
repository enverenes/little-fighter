// The hall of the hammers (mill.ts, hammer.ts, ram.ts): one, two, three. Everything falls on a count, and whoever counts along gets through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BEAT, DROP, MILL, RAM } from '../src/papa/hammer';
import { BELT, HAMMERS, type Mill } from '../src/papa/mill';
import { LISTENS, type Ram } from '../src/papa/ram';
import { mend, POINTS, reached } from '../src/papa/save';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const hall = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('mill', { seed: 5, gifts: ['bell', 'chain'], arm: 'shard', ...opts });
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, said = (l: Beat[], n: string) => l.filter(b => b.k === 'voice' && b.name === n).length;
/** He has got up and stands at `x`; nothing has been counted yet that he hasn't heard. */
const at = (x: number, z = 40, wave = 1, hard: 0 | 1 | 2 = 1): { w: World; m: Mill; h: Actor } => { const w = hall({ wave, hard }), h = w.hero; run(w, 60); h.x = x; h.z = z; return { w, m: w.mill!, h }; };
/** Before the great one, which hangs over `x` and begins to count. */
const under = (x = 5500, bands = 3, hard: 0 | 1 | 2 = 1): { w: World; r: Ram; a: Actor; h: Actor } => {
  const w = hall({ wave: 4, hard }), r = w.mill!.ram, a = r.a!, h = w.hero; run(w, 60); while (r.bands > bands) { r.t = 0; r.state = 'lies'; a.y = 0; a.hp = (r.bands - 1) * RAM.band + 1; assert.ok(cut(w, a)); } h.x = x; w.beats = []; return { w, r, a, h };
};
const cut = (w: World, a: Actor) => w.hurt(a, { dmg: 6, from: 0, to: 60, push: 1, stop: 3 }, w.hero, 1);

test('the hall lies between the smith\'s brother and the way down to the smith', () => {
  const i = POINTS.indexOf('mill'); assert.equal(POINTS[i - 1], 'foundry'); assert.equal(POINTS[i + 1], 'lift'); assert.equal(POINTS[i + 2], 'crucible');
});
test('every hammer falls on its own count, again and again, and the count never slips', () => {
  for (const hard of [0, 1, 2] as const) {
    const w = hall({ wave: 1, hard }), m = w.mill!; let fell = 0; run(w, 700, () => { m.hammers.forEach(p => { if (m.clock >= 0 && p.c === 0) { fell++; assert.equal(m.clock % (BEAT[hard] * 3), p.on * BEAT[hard]); assert.equal(p.h, 0); } }); return {}; }); assert.ok(fell > HAMMERS.length * 2);
  }
});
test('it is counted aloud where a new part begins, and falls silent then', () => {
  const w = hall({ wave: 1 }), l = run(w, 900); assert.deepEqual(['one', 'two', 'three'].map(n => said(l, `sevrin_${n}`)), [1, 1, 1]); assert.ok(cues(l, 'cslam') > 5);
});
test('whoever stands beneath one is thrown out from under it, and nothing helps him: not the blade and not a roll', () => {
  for (const pad of [{}, { guard: true }] as Partial<Pad>[]) { const { w, m, h } = at(HAMMERS[5].x), p = m.hammers[5], l = run(w, 200, () => pad.guard && p.c > m.long - 5 ? pad : {}, () => h.hp < 100); assert.equal(h.hp, 80, JSON.stringify(pad)); assert.equal(cues(l, 'vcatch'), 0); run(w, 60); assert.ok(Math.abs(h.x - p.x) >= p.half); }
});
test('it makes no difference to a hammer who stands there', () => {
  const { w, m, h } = at(2480, 40, 2); h.hp = 90; const p = m.hammers[12], a = w.spawn('husk', p.x, p.z, -1, 60); a.wait = 999; run(w, 170, () => { a.x = a.move === 'dying' ? a.x : p.x; a.z = p.z; h.hp = 100; return {}; }, () => a.hp <= 0); assert.ok(a.hp <= 0);
});
test('as long as it is down it is a wall, and while it hangs he can pass', () => {
  const { w, m, h } = at(HAMMERS[5].x - 90), p = m.hammers[5]; run(w, 200, () => ({}), () => p.c === 1); h.x = p.x - 80; run(w, 20, () => ({ x: 1 })); assert.ok(h.x <= p.x - p.half - 9 + .01, 'he runs against it'); run(w, 200, () => ({}), () => p.c === DROP.lies + DROP.up); run(w, 60, () => ({ x: 1 })); assert.ok(h.x > p.x + p.half); assert.equal(h.hp, 100);
});
test('with the wave he can run through all of them without stopping', () => {
  const w = hall({ wave: 1 }), h = w.hero, play = player(4); run(w, 900, () => play(w), () => h.x > MILL.from[2]); assert.ok(h.x > MILL.from[2]); assert.ok(h.hp >= 90);
});
test('the belt carries him back, and there is no lane on it where nothing comes along', () => {
  const { w, h } = at(4230, 40, 3); const from = h.x; run(w, 28); assert.ok(from - h.x > 25, 'he is carried'); const [a, b] = BELT.lanes; assert.ok(b - a < BELT.deep * 2); assert.ok(a - BELT.deep <= 4 && b + BELT.deep >= 70);
});
test('what comes along the belt gets past two hammers and ends under the third', () => {
  for (const hard of [0, 1, 2] as const) {
    const { w, m, h } = at(3850, 40, 3, hard), least = new Map<object, number>(); run(w, 1900, () => { h.x = 3850; h.hp = 100; for (const o of m.moulds) least.set(o, o.x); return {}; }); const ends = [...least].filter(([o]) => !m.moulds.includes(o as never)).map(([, x]) => x); assert.ok(ends.length > 3);
    for (const x of ends) assert.ok(Math.abs(x - 4330) < 60, `level ${hard}: ${x.toFixed(0)}`);
  }
});
test('he can leap over a mould; an empty one stops him, a full one burns', () => {
  const meet = (hot: boolean, jump: boolean) => { const { w, m, h } = at(4430, 19, 3); m.moulds = [{ x: 4500, z: 19, hot, hit: 0 }]; m.hammers.forEach(p => { p.x = 0; }); const o = m.moulds[0]; run(w, 70, () => { m.moulds = m.moulds.filter(q => q === o); return { x: 1, jump: jump && o.x - h.x < 56 }; }); return { hp: h.hp, past: h.x > o.x }; };
  assert.deepEqual(meet(true, true), { hp: 100, past: true }); assert.ok(meet(true, false).hp < 100); const empty = meet(false, false); assert.equal(empty.hp, 100); assert.equal(empty.past, false);
});
test('before the small mould everything stands still, and then he is angry', () => {
  const { w, m, h } = at(MILL.sees - 4, 40, 3); run(w, 6, () => ({ x: 1 })); assert.ok(w.scene); const from = m.clock; assert.ok(m.still); const l = run(w, 400); assert.ok(m.clock <= from + 1, 'the count waits'); assert.ok(l.every(b => b.k !== 'voice' || !b.ghost), 'nobody calls from far away'); assert.ok(h.x < MILL.row[3] && h.x > MILL.row[2]); run(w, 30); assert.equal(m.still, false); assert.equal(w.mood, 'rage'); assert.equal(w.scene, null);
});
test('the great one hangs out of his reach, and can only be hurt while it lies', () => {
  const { w, r, a, h } = under(); run(w, 400, () => ({}), () => r.state === 'up' && r.t === 60); assert.ok(a.y > 100); assert.equal(cut(w, a), false); assert.equal(a.hp, 360); h.x = 5900; run(w, 400, () => ({}), () => r.state === 'lies'); assert.equal(a.y, 0); assert.ok(cut(w, a)); assert.ok(a.hp < 360); assert.equal(w.boss, a);
});
test('it comes after him and then hangs still long enough to run out from under it, on every level and to the last band', () => {
  for (const hard of [0, 1, 2] as const) for (const bands of [3, 2, 1]) {
    const { w, r, h } = under(5600, bands, hard); run(w, 400, () => { w.slag.blobs = []; return {}; }, () => r.state === 'up' && r.t > 5 && r.sure(w) >= 0); r.sides = []; w.slag.still(); w.slag.pools = []; assert.ok(Math.abs(r.a!.x - h.x) < 5, 'it is over him'); const hp = h.hp; run(w, 4); run(w, 60, () => ({ x: 1 }), () => r.state !== 'up'); assert.equal(h.hp, hp, `level ${hard}, ${bands} bands`);
  }
});
test('each band that goes brings something new: hammers at its side, then iron that drips and a second blow', () => {
  const three = under(5600, 3), two = under(5600, 2), one = under(5600, 1), sides = (o: ReturnType<typeof under>) => { let n = 0, again = false, drip = 0; run(o.w, 420, () => { o.h.hp = 100; n = Math.max(n, o.r.sides.length); again ||= o.r.state === 'again'; drip = Math.max(drip, o.w.slag.blobs.length); return {}; }); return [n, again, drip]; };
  assert.deepEqual(sides(three), [0, false, 0]); assert.deepEqual(sides(two), [1, false, 0]); assert.deepEqual(sides(one), [2, true, 1]);
});
test('who hauls at the chain listens to a bell, and the hammer lies still so long, but not to the next one at once', () => {
  const { w, r, h } = under(); h.x = 5400; w.rage = 100; run(w, 60, () => ({}), () => r.state === 'up' && r.t > 40); const ring = () => { w.rage = 100; return run(w, 50, i => ({ guard: true, attack: i === 6 }), () => r.listens > 0); }; ring(); assert.ok(r.listens > 0, 'he listens'); assert.equal(r.state, 'lies'); assert.ok(LISTENS.long > 60); run(w, 60); assert.equal(r.state, 'lies'); run(w, 160, () => ({}), () => r.state === 'up'); ring(); assert.equal(r.listens, 0);
});
test('when the last band is gone he is free, he sees a blade sink, and it is he who holds the gate open and sits down before it', () => {
  const { w, r, a, h } = under(5560, 1); run(w, 500, () => ({}), () => r.state === 'lies'); a.hp = 1; cut(w, a); assert.equal(r.bands, 0); assert.ok(w.scene); let low = false; let l = run(w, 440, () => { low ||= h.move === 'lower'; return {}; }); assert.ok(low, 'the father lets his sword sink'); assert.equal(cues(l, 'crelief'), 1); assert.ok(r.free > 0 && r.gate > 0); assert.equal(w.locked, false); assert.ok(Math.abs(a.x - RAM.gate) > 110, 'the way is clear');
  l = run(w, 900, () => ({ x: Math.sign(RAM.gate - h.x) as 1 | -1 })); assert.ok(l.some(b => b.k === 'cleared')); assert.ok(r.shut > 0 && r.through > 0); assert.ok(h.hp > 0);
});
test('he remembers five places, and each one gives him a little of his strength back', () => {
  for (const wave of [1, 2, 3]) { const w = hall({ wave }); assert.equal(w.hero.x, MILL.from[wave]); } const w = hall({ wave: 1 }), h = w.hero; run(w, 60); h.hp = 40; h.x = MILL.from[2] + 3; run(w, 2); assert.equal(w.wave, 2); assert.ok(h.hp > 60); assert.ok(hall({ wave: 4 }).mill!.ram.a);
});
test('who had been further than the hall before there was one still is', () => {
  for (const [p, was] of [['crucible', 9], ['night', 10], ['bridge', 12], ['sea', 17], ['song', 19]] as const) assert.equal(mend({ v: 5, at: p, reach: was }).reach, POINTS.indexOf(p), p); assert.equal(mend({ v: 5, at: 'foundry', reach: 8 }).reach, POINTS.indexOf('foundry')); assert.equal(mend({ v: 5, at: 'home', reach: 19, finished: 20 }).finished, POINTS.length);
  const s = mend(null); reached(s, 'mill', 3); assert.deepEqual([s.at, s.wave, s.arm], ['mill', 3, 'shard']); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
});
test('everything one hears and sees in there exists', () => {
  const code = ['hammer', 'mill', 'ram'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join(''), frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>; for (const m of code.matchAll(/\bcue\('(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]);
  assert.ok(list.loops.mill > 5); for (const n of ['head', 'small', 'rod', 'thin', 'link', 'gate', 'cup', 'heap', 'mould', 'little', 'low', 'glow', ...Array.from({ length: 12 }, (_, i) => 'hu' + i)]) assert.ok(frames.mill[n], n); for (const n of ['ra0', 'ra1', 'ra2']) assert.ok(frames.ram[n]); for (const f of ['mill-far', 'mill-floor', 'mill', 'ram']) assert.ok(existsSync(`public/papa/art/${f}.webp`));
});
test('somebody who plays fairly gets through, somebody who only runs and strikes does not', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], won = (opts: Parameters<typeof fight>[2]) => seeds.filter(s => fight('mill', s, { gifts: ['bell', 'chain'], arm: 'shard', ...opts }).how === 'cleared').length; assert.ok(won({ wave: 4 }) >= 6); assert.ok(won({ wave: 3 }) >= 6);
  for (const s of seeds) { const w = hall({ seed: s }); run(w, 3600, i => ({ x: 1, attack: i % 14 < 5 })); assert.ok(w.over || w.hero.x < 1500); }
});
