// The ebb (ebb.ts): a walk over the floor of the sea with nobody to fight, and the sea when it comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BIRD, BOAT, CHAIN, FOAM, HAND, KEPT, LEFT, MAST, SHORE, WAY, type Ebb } from '../src/papa/ebb';
import { POINTS } from '../src/papa/save';
import { LIES, SHIP } from '../src/papa/strand';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, own = (l: Beat[], what: string) => l.filter(b => b.k === 'own' && b.what === what).length;
interface At { w: World; e: Ebb; h: Actor }
/** On the quiet way, at `x`. */
const calm = (x: number, z = 30, hard: 0 | 1 | 2 = 1): At => { const w = new World('ebb', { seed: 5, gifts: ['bell'], hard }), h = w.hero; h.x = x; h.z = z; w.cam = Math.max(0, x - 300); w.lad!.a.x = x + 30; w.set(h, 'idle'); return { w, e: w.stretch as Ebb, h }; };
/** In the run, at `x`, with the sea so far behind him. Nobody whom he has carried helps him unless it is said. */
const flees = (x: number, z = 38, gap = 300, hard: 0 | 1 | 2 = 1, friends = 0): At => { const w = new World('ebb', { seed: 5, gifts: ['bell'], hard, wave: 2 }), e = w.stretch as Ebb, h = w.hero; h.x = x; h.z = z; w.cam = x - 282; w.lad!.a.x = x + 60; e.front = x - gap; e.friends = friends; (e as unknown as { was: number }).was = x; if (x > SHORE.trips) { e.fallen = 200; e.led = true; } w.set(h, 'idle'); run(w, 1); return { w, e, h }; };
const lost = (l: Beat[]) => l.some(b => b.k === 'lost');

test('it lies between the storm and the sea, and nobody is there to be fought', () => {
  const i = POINTS.indexOf('ebb'); assert.equal(POINTS[i - 1], 'gale'); assert.equal(POINTS[i + 1], 'sea'); const { w } = calm(300); run(w, 200, () => ({ x: 1 })); assert.equal(w.foes().length, 0); assert.ok(w.lad, 'the boy is with him');
});
test('he can simply walk on: nothing of the quiet part has to be done', () => {
  const { w, e, h } = calm(60); const l = run(w, 2400, () => ({ x: 1 }), () => e.crown!.up); assert.equal(e.part, 'crown'); assert.equal(h.hp, h.max); assert.equal(e.friends, 0); assert.ok(e.seen.every(t => t === 0)); assert.equal(own(l, 'gulls'), 1, 'the birds go first'); assert.equal(w.wave, 1, 'and from here he begins again');
});
test('what lies there shows once whose it was, each with a note of its own', () => {
  const heard: number[] = []; for (const [i, q] of KEPT.entries()) { const { w, e } = calm(q.x, 12); const l = run(w, 60, n => ({ attack: n === 20 })); assert.ok(e.seen[i] > 0, q.of); assert.equal(cues(l, 'chime'), 1); heard.push(l.find(b => b.k === 'cue' && b.name === 'chime')!.pitch!); assert.equal(cues(run(w, 80, n => ({ attack: n === 20 })), 'chime'), 0, 'only once'); } assert.equal(new Set(heard).size, 4);
});
test('the gull on the hand of the last one waits for nobody, and goes only once', () => {
  const { w, e, h } = calm(BIRD - 400); run(w, 60, () => ({})); assert.equal(e.bird, 0); const l = run(w, 200, () => ({ x: 1 }), () => h.x > BIRD); assert.ok(e.bird > 20, 'it is off before he stands under it'); assert.equal(cues(l, 'kflap'), 1); run(w, 20, () => ({ x: -1 })); assert.equal(cues(run(w, 60, () => ({ x: 1 })), 'kflap'), 0);
});
test('one of the drowned lies on the dry sand: held, he and the boy drag him back to the water', () => {
  const q = LEFT[0], { w, e, h } = calm(q.x + 20, q.z); h.hp = 60; const l = run(w, 500, () => ({ attack: true }), () => e.friends > 0); assert.equal(e.friends, 1); assert.ok(e.left[0].x >= q.pool); assert.equal(own(l, 'home'), 1); assert.ok(cues(l, 'gdrag') > 1); assert.ok(h.hp > 60);
  const b = calm(q.x + 20, q.z); run(b.w, 60, () => ({ attack: true })); const had = b.e.left[0].x; run(b.w, 60); assert.equal(b.e.left[0].x, had, 'let go, he lies where he is'); assert.ok(had > q.x);
});
test('a chain has to be jumped over; whoever runs into it stumbles', () => {
  const c = WAY.find(q => q.k === 'chain')!, a = flees(c.x - 120), l = run(a.w, 90, () => ({ x: 1 }), () => a.h.x > c.x + 4); assert.equal(a.e.trips, 1); assert.equal(cues(l, 'ptrip'), 1); assert.equal(a.h.hp, a.h.max - CHAIN.dmg);
  const b = flees(c.x - 120); run(b.w, 90, () => ({ x: 1, jump: b.h.x > c.x - 34 && b.h.y <= 0 && b.h.x < c.x })); assert.equal(b.e.trips, 0); assert.equal(b.h.hp, b.h.max); assert.ok(b.h.x > c.x);
});
test('an anchor stands in one lane: he slides around it, and what the sea throws goes over it', () => {
  const q = WAY.find(o => o.k === 'block')! as { x: number; z: number }, a = flees(q.x - 120, q.z + 4, 400); run(a.w, 200, () => ({ x: 1 }), () => a.h.x > q.x + 20); assert.ok(a.h.x > q.x + 20, String(a.h.x)); assert.equal(a.h.hp, a.h.max); const b = flees(q.x - 30, q.z, 20); run(b.w, 90); assert.ok(b.h.x > q.x, String(b.h.x));
});
test('a mast creaks and throws its shadow long before it comes down, and next to it nobody is hurt', () => {
  assert.ok(MAST.wait >= 44); const m = WAY.find(q => q.k === 'mast')! as { x: number; z: number }, go = (z: number) => { const q = flees(m.x - MAST.near - 90, z, 400), h = q.h; q.e.spent = 400; let warned = -1, fell = -1, i = 0; run(q.w, 260, () => ({ x: h.x < m.x - 20 ? 1 : 0 }), () => { i++; if (warned < 0 && q.e.masts.length) warned = i; if (fell < 0 && q.e.masts[0]?.t >= MAST.wait) fell = i; return fell > 0; }); return { wait: fell - warned, hurt: h.max - h.hp }; };
  const under = go(m.z), beside = go(m.z + 34); assert.ok(under.wait >= 44, String(under.wait)); assert.ok(under.hurt > 0); assert.equal(beside.hurt, 0);
});
test('the foam throws him forward and hurts, as often as the level allows; one time more and it keeps him', () => {
  for (const hard of [0, 1, 2] as const) { const { w, e, h } = flees(SHORE.from + 100, 38, 60, hard); let l: Beat[] = []; const x = h.x; l = run(w, 200, () => ({}), () => e.reached === 1); run(w, 60); assert.equal(e.reached, 1); assert.ok(h.x > x + 60, 'he is carried along'); assert.equal(h.hp, h.max - FOAM.dmg[hard]);
  for (let n = 2; n <= FOAM.most[hard]; n++) { h.hp = h.max; run(w, 700, () => ({}), () => e.reached === n); assert.equal(e.reached, n); run(w, 60); assert.ok(h.hp > 0, 'time ' + n); } h.hp = h.max; l = run(w, 1500); assert.ok(lost(l), String(hard)); }
});
test('whoever stumbles is made to pay for it: the sea makes a leap towards him', () => {
  const c = WAY.find(q => q.k === 'chain')!, go = (jumps: boolean) => { const { w, e, h } = flees(c.x - 120, 38, 100, 2); run(w, 200, () => ({ x: 1, jump: jumps && h.x > c.x - 34 && h.y <= 0 && h.x < c.x }), () => h.x > c.x + 190); return { gap: h.x - e.front, reached: e.reached }; }, clean = go(true), falls = go(false);
  assert.equal(clean.reached, 0); assert.ok(clean.gap > falls.gap + 60 || falls.reached > 0, clean.gap + ' ' + falls.gap);
});
test('the sea never falls out of sight for long while he runs', () => {
  for (const hard of [0, 1, 2] as const) { const { w, e, h } = flees(SHORE.from + 100, 38, 300, hard); let far = 0, all = 0; run(w, 1500, i => ({ x: 1, jump: WAY.some(q => q.k === 'chain' && q.x > h.x && q.x - h.x < 34) && h.y <= 0, z: 0, guard: i < 0 }), () => { all++; if (h.x - e.front > 300) far++; return h.x > SHORE.from + 2000 || h.hp <= 0; }); assert.ok(far < all / 5, hard + ' ' + far + '/' + all); }
});
test('after it has reached him it is out of breath for a while, on every level', () => {
  for (const hard of [0, 1, 2] as const) { const { w, e, h } = flees(SHORE.from + 100, 38, 60, hard); run(w, 200, () => ({}), () => e.reached === 1); run(w, 70); const gap = h.x - e.front; run(w, 60, () => ({ x: 1 })); assert.ok(h.x - e.front > gap, 'he gets away'); assert.ok(gap > 40, String(gap)); }
});
test('whoever he has carried back to the water carries him, once each', () => {
  const { w, e, h } = flees(SHORE.from + 100, 38, 40, 2, 2); const l = run(w, 200, () => ({}), () => e.thanked === 1); assert.equal(cues(l, 'seachoir'), 1); const x = h.x; run(w, 50); assert.equal(h.hp, h.max); assert.ok(h.x > x + 50); assert.equal(e.reached, 0); run(w, 900, () => ({}), () => e.reached === 1); assert.equal(e.thanked, 2); assert.equal(e.reached, 1);
});
test('however fast he is, he doesn\'t get past the place where the boy falls', () => {
  const { w, e, h } = flees(SHORE.trips - 100, 38, 400); w.lad!.a.x = SHORE.trips - 280; run(w, 60, () => ({ x: 1 }), () => { h.x += 6; return e.fallen >= 0; }); assert.ok(h.x <= SHORE.trips + 60, String(h.x)); run(w, 200, () => ({ x: 1 }), () => e.fallen >= 0); assert.ok(e.fallen >= 0, 'and the boy catches up');
});
test('the boy falls, and there is no way on without him: held by the hand he gets up', () => {
  const { w, e, h } = flees(SHORE.trips - 180, 38, 320), l = run(w, 400, () => ({ x: 1 }), () => e.fallen > 200); assert.ok(cues(l, 'boygasp') > 0); assert.ok(e.fallen > 0 && !e.led); assert.ok(h.x <= SHORE.trips + 60);
  e.front = h.x - 330; const a = w.lad!.a; run(w, 200, () => ({ x: Math.abs(a.x - h.x) > 20 ? Math.sign(a.x - h.x) : 0, z: Math.abs(a.z - h.z) > 6 ? Math.sign(a.z - h.z) : 0 }), () => Math.abs(a.x - h.x) < HAND.near - 8 && Math.abs(a.z - h.z) < 12); run(w, 20, () => ({ attack: true })); assert.equal(e.led, false, 'it takes longer than that'); run(w, 60, () => ({ attack: true }), () => e.led); assert.ok(e.led); assert.equal(w.wave, 3);
  run(w, 60, () => ({ x: 1 })); assert.ok(Math.abs(a.x - h.x) < 30, 'and he does not let go of him');
});
test('whoever taps the key instead of holding it pulls him up as well, and whoever stops lets go', () => {
  const at = () => { const got = flees(SHORE.trips - 180, 38, 320), { w, e, h } = got; run(w, 400, () => ({ x: 1 }), () => e.fallen > 200); e.front = h.x - 330; const a = w.lad!.a; run(w, 200, () => ({ x: Math.abs(a.x - h.x) > 20 ? Math.sign(a.x - h.x) : 0, z: Math.abs(a.z - h.z) > 6 ? Math.sign(a.z - h.z) : 0 }), () => Math.abs(a.x - h.x) < HAND.near - 8 && Math.abs(a.z - h.z) < 12); return got; };
  const taps = at(); let moves = ''; run(taps.w, 160, i => { if (i > 2) moves += taps.h.move === 'catch' ? '' : '!'; return { attack: i % 12 < 5 }; }, () => taps.e.led); assert.ok(taps.e.led); assert.equal(moves.replace(/!$/, ''), '', 'and he doesn\'t twitch meanwhile');
  const stops = at(); run(stops.w, 12, () => ({ attack: true })); const far = stops.e.pull; assert.ok(far > 8); run(stops.w, HAND.lets + 8); assert.ok(stops.e.pull < far); assert.notEqual(stops.h.move, 'catch');
});
test('in the boat he can only hold on, and the sea never kills him there', () => {
  const go = (guard: boolean) => { const { w, e, h } = flees(SHORE.boat - 120, 38, 300, 2); run(w, 200, () => ({ x: 1 }), () => e.part === 'boat'); assert.equal(e.part, 'boat'); h.hp = 5; const l = run(w, BOAT.waits + BOAT.over + 20, () => ({ guard }), () => e.part === 'after'); assert.equal(e.part, 'after'); assert.equal(cues(l, 'emerge'), 1); return { e, h, w }; };
  const holds = go(true), slips = go(false); assert.equal(holds.e.slipped, false); assert.equal(slips.e.slipped, true); assert.ok(slips.h.hp > 0); assert.ok(holds.h.hp >= slips.h.hp); assert.ok(run(holds.w, 900, () => ({ x: 1 })).some(b => b.k === 'cleared'), 'and then he walks out onto the still water');
});
test('from every part of it he can begin again and get through, and on the hardest level mostly too', () => {
  for (const wave of [0, 1, 2, 3]) { const got = [1, 2, 3, 4, 5, 6, 7, 8].filter(s => fight('ebb', s, { gifts: ['bell'], hard: 1, ...(wave ? { wave } : {}) }).how === 'cleared').length; assert.ok(got >= 4, 'from ' + wave + ': ' + got); } const wild = [1, 2, 3, 4].map(s => fight('ebb', s, { gifts: ['bell'], hard: 2, wave: 2 }).how).filter(q => q === 'cleared').length; assert.ok(wild >= 2, String(wild));
});
test('everything that is to be heard there has been recorded', () => {
  const src = readFileSync('src/papa/ebb.ts', 'utf8'); for (const m of src.matchAll(/\.cue\('([a-z0-9]+)'/g)) assert.ok(m[1] in list.takes, m[1]); const { w, e } = flees(SHORE.from + 200); for (const k of Object.keys(e.hum(w))) assert.ok(k in list.loops, k); assert.equal(player(1, { skill: .7 }).length, 1);
});
test('everything that lies on the floor of the sea has been drawn', () => {
  const drawn = JSON.parse(readFileSync('public/papa/art/ebb.json', 'utf8')) as Record<string, number[]>; for (const [name, x] of [...LIES, ...SHIP]) assert.ok(drawn[name], `${name} at ${x}`);
});
