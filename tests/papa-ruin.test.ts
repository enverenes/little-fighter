// The bridge that falls behind him (ruin.ts): he can only run, and whoever falls comes back up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../src/papa/moves';
import { CHAIN_PULL, DROP, HANG, RUIN, WAY } from '../src/papa/ruin';
import { mend, POINTS, reached } from '../src/papa/save';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const chase = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('bridge', { fall: true, seed: 5, ...opts });
/** Plays on and collects what was heard. */
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({})) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over; i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const said = (l: Beat[], n: string) => l.filter(b => b.k === 'voice' && b.name === n).length;
/** Nothing on the way but what the test puts there. */
const bare = (x: number, z = 40) => { const w = chase(), r = w.ruin!; r.holes = []; (r as unknown as { next: number }).next = WAY.length; w.hero.x = x; w.hero.z = z; r.edge = x - 300; w.step(REST); w.set(w.hero, 'idle'); return w; };

test('when nobody holds the storm any more the bridge breaks: first the way over it, then the last arch, then the sea', () => {
  const at = POINTS.indexOf('ruin'); assert.deepEqual(POINTS.slice(at - 1, at + 3), ['plea', 'ruin', 'gale', 'ebb']);
});
test('somebody who plays fairly gets away, from the beginning, from the middle and from the last arch', () => {
  const go = (n: number, wave?: number) => Array.from({ length: n }, (_, i) => fight('bridge', i + 1, { fall: true, wave, gifts: ['bell', 'chain', 'ember'], arm: 'quill' })), all = go(12), half = go(8, 1), arch = go(8, 2);
  assert.ok(all.filter(r => r.how === 'end').length >= 11, all.map(r => r.how).join()); assert.ok(half.filter(r => r.how === 'end').length >= 7); assert.ok(arch.filter(r => r.how === 'end').length >= 7); assert.ok(all.every(r => r.how !== 'end' || r.sec > 100 && r.sec < 170), 'about two minutes'); assert.ok(all.some(r => r.lost > 10), 'and it costs him something');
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
test('everything on the way can be passed: a lane stays whole, or the gap is not wider than he can leap, and later than the storm can carry him', () => {
  const h = WAY.filter(t => t.k === 'hole'); let wide = 0; for (const t of h) if (t.z) assert.ok(t.z[0] > 30 || t.z[1] < 44, `at ${t.x} one side stays`); else if (t.x < RUIN.half) assert.ok(t.w <= 56, `the gap at ${t.x} is ${t.w} wide`); else if (t.w > 56) { wide++; assert.ok(t.w >= 140 && t.w <= 170, `the gap at ${t.x} is ${t.w} wide`); } assert.ok(wide >= 5, 'what he has paid for he needs');
  const xs = WAY.map(t => t.x); assert.deepEqual(xs, [...xs].sort((a, b) => a - b), 'in the order in which he meets them'); assert.ok(xs[xs.length - 1] < RUIN.firm);
  for (const t of WAY) if (t.k === 'bolt') assert.ok((t.wait ?? 54) >= 36, 'lightning always shows itself first'); for (const t of h) if (t.near !== undefined) assert.ok((t.wait ?? 46) >= 36, 'and so does a stone that gives way');
  assert.ok(!WAY.some(t => Math.abs(t.x - RUIN.half) < 60), 'where he begins again there is ground');
});
test('a leap is not enough for the wide ones. A second one, in the air, is the storm, and it carries him once', () => {
  const over = (twice: boolean, gifts = ['storm']) => { const w = chase({ gifts }), r = w.ruin!, h = w.hero; r.holes = []; (r as unknown as { next: number }).next = WAY.length; w.wave = 1; h.x = 1000; h.z = 40; r.edge = 700; w.step(REST); w.set(h, 'idle'); r.holes.push({ x0: 1060, x1: 1228, z0: -1, z1: 75, t: 0, wait: 0, id: 1 }); let up = false, second = false;
    for (let i = 0; i < 130; i++) { const jump = !up && h.x > 1040 && h.y <= 0 || twice && up && !second && h.y > 0 && h.vy < 1; if (jump && up) second = true; if (jump) up = true; w.step({ ...REST, x: 1, jump }); } return r.falls; };
  assert.ok(over(false) > 0, 'one leap falls short'); assert.equal(over(true), 0, 'two of them do not'); assert.ok(over(true, []) > 0, 'and without the storm there is no second one');
});
/** The boy runs ahead of him, and then he hangs there. */
const hanging = (seed = 5) => { const w = chase({ seed, gifts: ['bell', 'chain', 'ember'] }), r = w.ruin!, h = w.hero; r.holes = []; (r as unknown as { next: number }).next = WAY.findIndex(t => t.x > HANG.x); h.x = HANG.x - 330; h.z = 40; r.edge = h.x - 300; w.step(REST); w.set(h, 'idle'); w.scene = null; r.loose = true; w.lad!.a.x = HANG.x - 200; w.lad!.free(); const l = run(w, 200, () => (r.hang ? {} : { x: 1 })); assert.ok(r.hang, 'the stones give under the boy'); return { w, r, h, l }; };
test('half way the stones give under the boy. He gets him by the hand, and however hard he pulls it is not enough', () => {
  const { w, r, h, l } = hanging(); l.push(...run(w, 200, i => (r.hang!.held < 0 ? { x: Math.sign(HANG.x - 40 - h.x) } : { attack: i % 6 === 0 }))); assert.ok(r.hang!.held > 0, 'he has his hand'); assert.equal(said(l, 'boy_hold'), 1); const was = r.hang!.grip; assert.ok(was < 1);
  l.push(...run(w, 300, i => ({ attack: i % 6 === 0 && r.hang!.says < 60 }))); assert.ok(r.hang!.grip < was * .5, 'it slips'); assert.equal(said(l, 'demon_falls'), 1, 'then it offers to help'); assert.ok(l.some(b => b.k === 'quiet')); assert.ok(!l.some(b => b.k === 'won'));
});
test('nothing is taken from him without his yes, and the boy never falls', () => {
  const { w, r, h } = hanging(); run(w, 160, () => (r.hang!.held < 0 ? { x: Math.sign(HANG.x - 40 - h.x) } : {})); const l = run(w, 60 * 40); assert.ok(r.hang && r.hang.took < 0, 'it waits for as long as he likes'); assert.ok(!w.gifts.has('storm') && !w.over); assert.ok(w.lad!.a.y > -40 && Math.abs(w.lad!.a.x - HANG.x) < 20, 'and the boy hangs there'); assert.equal(said(l, 'demon_falls'), 1, 'it asks only once');
  l.push(...run(w, 1, () => ({ attack: true })), ...run(w, 170)); assert.ok(w.gifts.has('storm')); assert.ok(l.some(b => b.k === 'won' && b.gift === 'storm')); assert.ok(l.some(b => b.k === 'mine' && b.n === 3), 'and takes the third thing'); assert.equal(r.hang, null); assert.equal(w.wave, 1);
  for (const a of [w.hero, w.lad!.a]) assert.ok(a.x > HANG.x + HANG.wide && a.y === 0 && !r.over(a.x, a.z), 'both of them are on the other side');
});
test('nobody waits for him there: he can stand far away, and the boy still hangs', () => {
  const { w, r } = hanging(); w.hero.x = HANG.x - 260; run(w, 60 * 12); assert.ok(r.hang && r.hang.held < 0); assert.ok(!w.over); assert.ok(r.edge < w.hero.x, 'even the stones wait');
});
test('behind the gap and on the last arch he begins again, with his health and with the storm', () => {
  for (const [wave, x] of [[1, RUIN.half], [2, RUIN.arch + 60]] as const) { const again = chase({ wave }); assert.equal(Math.round(again.hero.x), x); assert.equal(again.hero.hp, 100); assert.ok(!again.ruin!.over(again.hero.x, again.hero.z)); assert.ok(again.gifts.has('storm')); assert.ok(again.lad, 'and the boy is there'); }
  const s = mend(null); reached(s, 'ruin'); assert.ok(!s.gifts.includes('storm'), 'he has not paid for it yet'); reached(s, 'ruin', 1); assert.deepEqual([s.at, s.wave], ['ruin', 1]); const g = mend(null); reached(g, 'gale'); assert.ok(g.gifts.includes('storm')); assert.ok(!g.arms.includes('anchor'), 'the anchor is out on the sea');
});
test('who had been further than this before it was there still is', () => {
  for (const [at, was] of [['sea', 15], ['child', 16], ['keeper', 17]] as const) assert.equal(mend({ v: 3, at, reach: was }).reach, POINTS.indexOf(at)); assert.equal(mend({ v: 3, at: 'gale', reach: 14 }).reach, POINTS.indexOf('gale'));
  assert.equal(mend({ v: 3, at: 'home', reach: 17, finished: 18 }).finished, POINTS.length, 'the story he has finished stays finished'); assert.ok(mend({ v: 3, at: 'home', reach: 14, finished: 15 }).reach >= POINTS.indexOf('ruin'), 'who had finished the storm goes on here'); const s = mend({ v: 3, at: 'sea', reach: 15 }); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
});
test('on the calm level it is slower, on the wild one faster, and the player can still get through', () => {
  const won = (hard: 0 | 2, wave?: number) => Array.from({ length: 10 }, (_, i) => fight('bridge', i + 1, { fall: true, hard, wave, gifts: ['bell', 'chain', 'ember'], arm: 'quill' })).filter(r => r.how === 'end').length; assert.equal(won(0), 10); const wild = [won(2), won(2, 1), won(2, 2)]; assert.ok(wild[0] >= 3 && wild[1] >= 3 && wild[2] >= 6, wild.join());
});
test('the last arch stands: whoever is thrown off it is gone, he is thrown back up, and nothing chases him any more', () => {
  const w = chase({ wave: 2, gifts: ['bell'] }), h = w.hero, r = w.ruin!; assert.ok(r.arch && r.done && w.gale); w.skip(); run(w, 500); assert.ok(w.foes().length > 0, 'everything that lived on her storm comes here'); assert.equal(r.edge, RUIN.firm);
  const f = w.foes().find(q => q.y <= 0) ?? w.drown(RUIN.firm - 30, 40, 30); f.x = RUIN.firm - 30; f.y = 0; w.set(f, 'walk'); run(w, 2); assert.ok(f.gone || !w.actors.includes(f)); h.hp = 100; h.x = RUIN.firm - 12; h.y = 0; w.set(h, 'idle'); run(w, 1); assert.ok(r.down); run(w, DROP.down + DROP.dark + DROP.up + 4); assert.ok(h.x > RUIN.firm && h.x < RUIN.end && !r.over(h.x, h.z));
});
test('the boy hides there, and when it is quiet he says what they are here for. The father does not know what he is talking about', () => {
  const w = chase({ wave: 2, gifts: ['bell'] }); w.skip(); run(w, 200); assert.equal(w.lad!.mode === 'hide' || w.lad!.a.move === 'hide' || w.lad!.a.move === 'run', true, `${w.lad!.mode} ${w.lad!.a.move}`); w.actors.forEach(a => { if (a !== w.hero) a.gone = true; }); w.wave = w.waves.length - 1; const l = run(w, 1800); const at = (n: string) => l.findIndex(b => b.k === 'voice' && b.name === n);
  assert.ok(at('boy_find') >= 0 && at('papa_who') > at('boy_find')); assert.ok(l.findIndex(b => b.k === 'end') > at('papa_who')); assert.ok(l.every(b => b.k !== 'voice' || !b.ghost), 'and nobody calls'); assert.ok(MOVES.hero[w.hero.move] && MOVES.boy[w.lad!.a.move]);
});
