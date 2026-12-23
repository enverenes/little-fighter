// The bridge that falls behind him (ruin.ts): he can only run, and whoever falls comes back up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../src/papa/moves';
import { CHAIN_PULL, DROP, RUIN, WAY } from '../src/papa/ruin';
import { mend, POINTS, reached } from '../src/papa/save';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const chase = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('bridge', { fall: true, seed: 5, ...opts });
/** Plays on and collects what was heard. */
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({})) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over; i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const said = (l: Beat[], n: string) => l.filter(b => b.k === 'voice' && b.name === n).length;
/** Nothing on the way but what the test puts there. */
const bare = (x: number, z = 40) => { const w = chase(), r = w.ruin!; r.holes = []; (r as unknown as { next: number }).next = WAY.length; w.hero.x = x; w.hero.z = z; r.edge = x - 300; w.step(REST); w.set(w.hero, 'idle'); return w; };

test('after the last fight of the storm the bridge breaks, and that is where he goes on', () => {
  const w = new World('pier', { gale: true, seed: 3, gifts: ['storm'] }); w.skip(); w.wave = 2; w.locked = true; const l = run(w, 500);
  assert.ok(l.some(b => b.k === 'cue' && b.name === 'rbreak'), 'he hears it break'); assert.equal(said(l, 'girl_hum'), 1); assert.ok(l.some(b => b.k === 'end')); assert.equal(POINTS[POINTS.indexOf('gale') + 1], 'ruin'); assert.equal(POINTS[POINTS.indexOf('ruin') + 1], 'sea');
});
test('somebody who plays fairly gets away, from the beginning and from the middle', () => {
  const all = Array.from({ length: 12 }, (_, i) => fight('bridge', i + 1, { fall: true, gifts: ['bell'] })), half = Array.from({ length: 8 }, (_, i) => fight('bridge', i + 1, { fall: true, wave: 1, gifts: ['bell'] }));
  assert.ok(all.filter(r => r.how === 'end').length >= 11, all.map(r => r.how).join()); assert.ok(half.filter(r => r.how === 'end').length >= 7); assert.ok(all.every(r => r.sec > 40 && r.sec < 110), 'about a minute'); assert.ok(all.some(r => r.lost > 10), 'and it costs him something');
});
test('it is never faster than he is, but it takes whoever stands still', () => {
  const w = bare(1000); let least = 999; for (let i = 0; i < 900; i++) { w.step({ ...REST, x: 1 }); least = Math.min(least, w.hero.x - w.ruin!.edge); } assert.equal(w.ruin!.falls, 0); assert.ok(least > 120, `it stays behind him (${Math.round(least)})`);
  const s = bare(1000); run(s, 60 * 5); assert.ok(s.ruin!.falls > 0, 'nobody can rest here');
});
test('whoever falls is thrown back up ahead of it, and pays for it. The being says so only once', () => {
  const w = bare(1000), h = w.hero; w.ruin!.holes.push({ x0: 980, x1: 1040, z0: -1, z1: 75, t: 0, wait: 0, id: 1 }); const l = run(w, 6); assert.ok(w.ruin!.down, 'there is nothing under his feet'); l.push(...run(w, DROP.down + DROP.dark + DROP.up + 2));
  assert.equal(w.ruin!.down, null); assert.equal(h.hp, 100 - DROP.dmg); assert.ok(h.x > 1040 + 20 && h.y === 0, 'on the other side'); assert.equal(h.move, 'floor'); assert.ok(!w.ruin!.over(h.x, h.z)); assert.ok(h.x - w.ruin!.edge >= 240, 'with time to get up'); assert.equal(said(l, 'demon_notyet'), 1); assert.ok(l.some(b => b.k === 'cue' && b.name === 'ghands'));
  w.ruin!.holes.push({ x0: h.x - 20, x1: h.x + 40, z0: -1, z1: 75, t: 0, wait: 0, id: 2 }); w.set(h, 'idle'); assert.equal(said(run(w, 120), 'demon_notyet'), 0); assert.equal(w.ruin!.falls, 2);
});
test('with nothing left to pay he stays down there', () => {
  const w = bare(1000); w.hero.hp = 5; w.ruin!.holes.push({ x0: 960, x1: 1060, z0: -1, z1: 75, t: 0, wait: 0, id: 1 }); const l = run(w, 200); assert.ok(l.some(b => b.k === 'lost')); assert.ok(w.hero.hp <= 0);
});
test('a chain that is pulled away catches him, unless he rolls, leaps or stands in another lane', () => {
  const go = (pad: (w: World) => Partial<Pad>, z = 40) => { const w = bare(1000, z); w.ruin!.tows.push({ x: 1200, z: 40, t: CHAIN_PULL.wait - 1, struck: false }); for (let i = 0; i < 60; i++) { w.ruin!.edge = 600; w.step({ ...REST, ...pad(w) }); } return 100 - w.hero.hp; };
  assert.ok(go(() => ({})) > 5); assert.equal(go(() => ({}), 60), 0, 'the next lane'); const c = (w: World) => w.ruin!.tows[0]; assert.equal(go(w => ({ jump: !!c(w) && c(w).x < w.hero.x + 80, x: 1 })), 0, 'over it');
  let once = false; assert.equal(go(w => { const now = !once && !!c(w) && c(w).x < w.hero.x + 12; if (now) once = true; return { guard: now, x: 1 }; }), 0, 'through it');
});
test('everything on the way can be passed: a lane stays whole, or the gap is not wider than his leap', () => {
  const h = WAY.filter(t => t.k === 'hole'); for (const t of h) if (!t.z) assert.ok(t.w <= 56, `the gap at ${t.x} is ${t.w} wide`); else assert.ok(t.z[0] > 30 || t.z[1] < 44, `at ${t.x} one side stays`);
  const xs = WAY.map(t => t.x); assert.deepEqual(xs, [...xs].sort((a, b) => a - b), 'in the order in which he meets them'); assert.ok(xs[xs.length - 1] < RUIN.firm);
  for (const t of WAY) if (t.k === 'bolt') assert.ok((t.wait ?? 54) >= 36, 'lightning always shows itself first'); for (const t of h) if (t.near !== undefined) assert.ok((t.wait ?? 46) >= 36, 'and so does a stone that gives way');
  assert.ok(!WAY.some(t => Math.abs(t.x - RUIN.half) < 60), 'where he begins again there is ground');
});
test('halfway is remembered, and he begins again there with his health', () => {
  const w = bare(RUIN.half - 20); w.wave = -1; w.hero.hp = 40; run(w, 20, () => ({ x: 1 })); assert.equal(w.wave, 1); assert.ok(w.hero.hp > 60); const again = chase({ wave: 1 }); assert.equal(Math.round(again.hero.x), RUIN.half); assert.equal(again.hero.hp, 100); assert.ok(!again.ruin!.over(again.hero.x, again.hero.z));
  const s = mend(null); reached(s, 'ruin', 1); assert.deepEqual([s.at, s.wave], ['ruin', 1]); assert.ok(s.gifts.includes('storm')); assert.ok(!s.arms.includes('anchor'), 'the anchor is out on the sea');
});
test('who had been further than this before it was there still is', () => {
  for (const [at, was] of [['sea', 15], ['child', 16], ['song', 17]] as const) assert.equal(mend({ v: 3, at, reach: was }).reach, POINTS.indexOf(at)); assert.equal(mend({ v: 3, at: 'gale', reach: 14 }).reach, POINTS.indexOf('gale'));
  assert.equal(mend({ v: 3, at: 'home', reach: 17, finished: 18 }).finished, POINTS.length, 'the story he has finished stays finished'); assert.equal(mend({ v: 3, at: 'home', reach: 14, finished: 15 }).reach, POINTS.indexOf('ruin'), 'who had finished the storm goes on here'); const s = mend({ v: 3, at: 'sea', reach: 15 }); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
});
test('on the calm level it is slower, on the wild one faster, and the player can still get through', () => {
  const won = (hard: 0 | 2) => Array.from({ length: 10 }, (_, i) => { const w = chase({ seed: i + 1, hard }), p = player(i + 1); for (let k = 0; k < 9000 && !w.over; k++) { w.step(p(w)); w.beats = []; } return w.hero.hp > 0; }).filter(Boolean).length; assert.equal(won(0), 10); assert.ok(won(2) >= 6);
});
test('when it is over nothing chases him any more', () => {
  const w = bare(RUIN.firm + 150); w.ruin!.edge = RUIN.firm; const l = run(w, 700, () => ({ x: 1 })); assert.ok(w.ruin!.done && l.some(b => b.k === 'end')); assert.equal(said(l, 'girl_hum'), 1); assert.ok(w.hero.x < RUIN.wide); assert.ok(MOVES.hero[w.hero.move]); assert.equal(w.hero.hp, 100);
});
