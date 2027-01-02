import { STAR } from '../src/papa/hard';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { BEGINS, BRIM, LEVER, POOLS, RINGS, ROOMS, ROTTEN, TOP, WHEEL, type Belfry } from '../src/papa/belfry';
import { BELL } from '../src/papa/bells';
import { air, ARMS } from '../src/papa/bounds';
import { NESTS } from '../src/papa/birds';
import { COSTS, HOLDS } from '../src/papa/level';
import { HOOK, PREY, prey } from '../src/papa/hook';
import { CELL } from '../src/papa/land';
import { THORNS } from '../src/papa/thorns';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['bell', 'chain', 'ember', 'storm'], /** Without the chain the lamp still hangs, and the spears under it stand. */ NEW = GIFTS.filter(g => g !== 'chain');
/** He alone in the tower, standing in that field. */
function tower(x: number, y: number, gifts = GIFTS) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts }), l = w.land!, h = w.hero, r = w.stretch as unknown as Belfry; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 120; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
const feet = (w: World) => w.hero.at! + w.hero.y;
/** Every tick of a way: what he presses, until he says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let high = feet(w), i = 0; for (; i < ticks && !stop(); i++) { w.step(press(pad(i))); high = Math.max(high, feet(w)); } return { high, i }; }

test('a leap carries him four and a half fields up, and a short press hardly half as far', () => {
  const a = tower(100, 5), long = goes(a.w, i => ({ jump: i < 40 }), 70).high - 5 * CELL, b = tower(100, 5), short = goes(b.w, i => ({ jump: i < 3 }), 70).high - 5 * CELL;
  assert.ok(long > 4.2 * CELL && long < 4.8 * CELL, `long ${long}`); assert.ok(short < long * .6, `short ${short}`); assert.equal(a.h.at, 5 * CELL); assert.equal(a.h.y, 0);
});
test('a plank lets him through from below, holds him from above, and lets him go when he wants down', () => {
  const { w, h } = tower(86.5, 5); goes(w, i => ({ jump: i < 40 }), 90, () => h.y <= 0 && h.at === 9 * CELL); assert.equal(h.at, 9 * CELL, 'through it and on to it'); goes(w, () => ({}), 30); assert.equal(h.at, 9 * CELL, 'it holds him');
  goes(w, i => ({ z: 1, jump: i === 0 }), 60, () => h.y <= 0 && h.at === 5 * CELL); assert.equal(h.at, 5 * CELL, 'and down again');
});
/** He has come to the wall on the shore, six fields high, too late for more than his hand, and hangs on its edge. */
function clings(y = 5) { const t = tower(58, y); t.h.face = -1; t.h.x = t.h.lx = 56 * CELL + 6; t.h.y = 6 * CELL - 56; t.h.vy = 0; t.w.set(t.h, 'drop'); goes(t.w, () => ({ x: -1 }), 30, () => !!t.h.grip); assert.ok(t.h.grip); return t; }
test('he takes hold of an edge that is too high for his feet, hangs there by one hand until he is told, and pulls himself over it', () => {
  const { w, h, l } = clings(), moves = new Set<string>(), seen = new Set<string>(); goes(w, () => { moves.add(h.move); return { x: -1 }; }, 150); assert.ok(h.grip, 'he only hangs there, also if somebody holds the key towards it'); assert.equal(h.move, 'hang'); assert.ok(moves.has('clings')); assert.equal(h.x, 56 * CELL + 1);
  // the drawings up to Lq15 stand where he hangs, those from Lq16 on where he stands: the ground has to come exactly between them
  const fits = () => { const m = /^Lq(\d+)$/.exec(w.now(h).pic); if (m) assert.equal(+m[1] <= 15, !!h.grip, `${m[0]} ${h.grip ? 'at the edge' : 'on the ground'}`); };
  const { i } = goes(w, () => ({ z: -1 }), 90, () => { seen.add(w.now(h).pic); fits(); return h.at === 11 * CELL && h.y <= 0; }); assert.equal(h.at, 11 * CELL, 'six fields: no leap is so high'); assert.ok(i >= 20 && i <= 26, `${i} ticks: one sees him do it`); assert.ok(seen.size >= 10, `${seen.size} drawings`); assert.ok(!l.blocked(h.x, h.at!)); assert.equal(h.move, 'pull'); assert.ok(h.x < 55 * CELL); for (let k = 0; k < 20; k++) { w.step(REST); fits(); }
  const quick = clings(); goes(quick.w, i => ({ jump: i === 2 }), 34, () => quick.h.y <= 0); assert.equal(quick.h.at, 11 * CELL, 'and a leap does the same, as soon as he has swung in');
});
test('an edge that is no higher than his chest he goes up onto at once, without hanging there: from the ground, late, with any length of a leap', () => {
  for (const [x, long] of [[59.2, 40], [58, 40], [60.4, 40], [57.6, 24]] as const) {
    const { w, h, l } = tower(x, 5), moves: string[] = [], pics = new Set<string>(); let was = 0, jumps = 0; const { i } = goes(w, k => ({ x: -1, jump: k < long }), 110, () => { if (moves.at(-1) !== h.move) moves.push(h.move); if (h.grip) { pics.add(w.now(h).pic); const y = feet(w); if (was) jumps = Math.max(jumps, Math.abs(y - was)); was = y; } return h.at === 11 * CELL && h.y <= 0; });
    assert.equal(h.at, 11 * CELL, `${x}: ${moves}`); assert.ok(moves.some(m => /^scales/.test(m)) && !moves.includes('clings'), `${moves}`); assert.ok(pics.size >= 5, `${pics.size} drawings`); assert.ok(jumps < 12, `${jumps}: he doesn't leap from one to the next`); assert.ok(i < 80); assert.ok(!l.blocked(h.x, h.at!));
  }
  const no = tower(58, 5); no.h.face = -1; no.h.y = 6 * CELL - 40; no.w.set(no.h, 'drop'); goes(no.w, () => ({}), 40, () => no.h.y <= 0); assert.equal(no.h.at, 5 * CELL, 'not if he doesn\'t want to');
  const hit = tower(59.2, 5); goes(hit.w, i => ({ x: -1, jump: i < 40 }), 90, () => hit.w.now(hit.h).pic === 'Lm10'); hit.w.hurt(hit.h, { dmg: 10, from: 0, to: 0, depth: 0, push: 2, stop: 2 }, hit.h, 1); assert.ok(hit.h.hp < 100); goes(hit.w, () => ({}), 60, () => hit.h.y <= 0); assert.equal(hit.h.at, 5 * CELL, 'struck there he falls'); assert.equal(hit.h.grip, undefined);
});
test('he lets go of an edge when he is told to, and can leap away from it', () => {
  const off = clings(); goes(off.w, () => ({ z: 1 }), 60, () => off.h.y <= 0); assert.equal(off.h.at, 5 * CELL);
  const away = clings(), from = feet(away.w); goes(away.w, () => ({}), 30); const { high } = goes(away.w, i => ({ x: 1, jump: i < 20 }), 80, () => away.h.y <= 0); assert.ok(high > from + 60, `${high - from}: off the wall with a leap`); assert.ok(away.h.x > 60 * CELL, `${away.h.x / CELL}`);
});
test('he finds the end of a plank and the edge of what moves as well, but only if he wants to', () => {
  const at = (x: number, y: number, face: 1 | -1, up: number, pad: Partial<Pad> = { x: face }) => { const t = tower(x, y); t.h.face = face; t.h.at = t.l.under(x * CELL, up); t.h.y = up - t.h.at; t.h.x = t.h.lx = x * CELL; t.h.vy = 0; t.w.set(t.h, 'drop'); goes(t.w, () => pad, 40, () => !!t.h.grip || t.h.y <= 0); return t; };
  const plank = at(99.4, 5, 1, 12 * CELL - 54); assert.equal(plank.h.grip?.top, 12 * CELL, 'the gallery'); goes(plank.w, () => ({ z: -1 }), 60, () => plank.h.y <= 0); assert.equal(plank.h.at, 12 * CELL);
  assert.equal(at(99.4, 5, 1, 12 * CELL - 40, {}).h.grip, undefined, 'he only falls past it'); assert.equal(at(99.4, 5, 1, 12 * CELL - 40, { z: 1, x: 1 }).h.grip, undefined, 'he wants to go down');
  const lamp = tower(90, 5, NEW), s = lamp.l.slab('lamp')!; lamp.h.face = 1; lamp.h.x = lamp.h.lx = s.x - 12; lamp.h.at = 5 * CELL; lamp.h.y = s.top - 57 - 5 * CELL; lamp.h.vy = 0; lamp.w.set(lamp.h, 'drop'); goes(lamp.w, () => ({ x: 1 }), 12, () => !!lamp.h.grip); assert.equal(lamp.h.grip?.on, s, 'the lamp on its chain'); for (let i = 0; i < 90; i++) { lamp.w.step(press({})); assert.ok(i < 5 || Math.abs(lamp.h.x + 1 - s.x) < 3 && Math.abs(lamp.h.grip!.top - s.top) < 3, `he swings with it, tick ${i}`); }
  goes(lamp.w, () => ({ z: -1 }), 60, () => lamp.h.y <= 0); assert.equal(lamp.l.on(lamp.h), s, 'and stands on it');
});
/** He goes on striking there: which blows come out of it, how close to `to` he was while one of them hit, and how often his blade rang. */
function strikes(x: number, face: 1 | -1, to: number, ticks = 260) {
  const { w, h } = tower(x, 5), blows = new Set<string>(); let near = 999, rang = 0, hits = 0, was = 0; h.face = face;
  for (let i = 0; i < ticks; i++) { w.beats = []; w.step(press({ attack: i % 6 === 0 })); if (h.move !== 'idle') blows.add(h.move); rang += w.beats.filter(b => b.k === 'cue' && b.name === 'block').length; const hit = w.now(h).hit ? w.deed.n * 10 + 1 : 0; if (hit) near = Math.min(near, (to - h.x) * face); if (hit && !was) hits++; was = hit; }
  return { w, h, blows: [...blows].sort().join(' '), near, rang, hits };
}
test('no blow of his goes into ground that isn\'t there: at an edge he turns, and thrusts out over it with both his feet on the stones', () => {
  assert.equal(strikes(100, 1, 999).blows, 'cut1 cut2 cut3 cut4', 'where there is ground'); const s = strikes(12.5, 1, 13 * CELL); assert.equal(s.blows, 'cut1 cut3 cut5'); assert.ok(s.near >= 10, `${s.near}`); assert.equal(s.h.hp, 100);
  const { w, h } = tower(12.5, 5); for (let i = 0; i < 200 && !(h.move === 'cut5' && w.now(h).free); i++) w.step(press({ attack: i % 6 === 0 })); assert.equal(h.move, 'cut5'); assert.ok(13 * CELL - h.x >= 28, `${13 * CELL - h.x}: his foot is out as far as that`);
  const idle = tower(13.3, 5); assert.ok(idle.h.x > 13 * CELL, 'half over it'); goes(idle.w, () => ({}), 40); assert.ok(idle.h.x <= 13 * CELL - 4, `${idle.h.x}: he has drawn his foot back`); assert.equal(idle.h.at, 5 * CELL);
});
test('a wall is no edge: his blade rings on it once in every blow, throws him off a little, and he never strikes with his head in the stones', () => {
  for (const [x, face, to] of [[79.3, 1, 80 * CELL], [57, -1, 56 * CELL]] as const) { const s = strikes(x, face, to); assert.equal(s.blows, 'cut1 cut2 cut3 cut4'); assert.ok(s.hits > 8); assert.equal(s.rang, s.hits); assert.ok(s.near >= 12, `${s.near} away from it`); }
  assert.equal(strikes(100, 1, 999, 130).rang, 0, 'and in the open air it doesn\'t');
});
test('at the end of his run he strikes into the ground only if there is enough of it, and never runs on over an edge', () => {
  const runs = (x: number) => { const { w, h } = tower(x, 5), l: string[] = []; for (let i = 0; i < 90; i++) { w.step(press({ x: i < 9 ? 1 : 0, guard: i > 3 && i < 7, attack: i === 20 })); if (l[l.length - 1] !== h.move) l.push(h.move); } return { l, h }; };
  for (const x of [-1, 0, 2, 4]) { const { l, h } = runs(x); assert.deepEqual(l.filter(m => /^(dash|cut)/.test(m)), ['dash', 'cut5'], `${x}: ${l}`); assert.equal(h.at, 5 * CELL); assert.ok(h.x < 13 * CELL - 24); } assert.ok(!runs(100).l.includes('cut5')); assert.ok(!runs(73).l.includes('cut5'), 'and a wall is no edge');
});
test('the light of a blow is painted where there is air, and what comes up out of the ground only where there is ground', () => {
  const { l } = tower(100, 5), painted = (x: number, pic: string) => { const r: number[][] = [], c = { save() {}, beginPath() {}, clip() {}, rect: (...q: number[]) => r.push(q) } as unknown as CanvasRenderingContext2D; return air(c, l, 0, 262, x * CELL, 5 * CELL, 5 * CELL, pic) ? (u: number, up: number) => r.some(([a, b, w, h]) => u >= a && u < a + w && 262 - 5 * CELL - up >= b && 262 - 5 * CELL - up < b + h) : null; };
  assert.equal(painted(106, 'G9'), null, 'nothing holds it back there'); const wall = painted(79, 'G9')!; assert.ok(wall(79.5 * CELL, 30)); assert.ok(!wall(81 * CELL, 30), 'not in the stone'); assert.ok(wall(81 * CELL, 50), 'but over it');
  const edge = painted(12.5, 'G9')!; assert.ok(edge(12.5 * CELL, 5)); assert.ok(!edge(14 * CELL, 5), 'no dust over the water'); assert.ok(edge(14 * CELL, 40), 'the arc goes on in the air'); assert.equal(painted(12.5, 'C15'), null, 'this one is only in the air');
});
test('for a moment after the edge he can still leap', () => {
  const far = (late: number) => { const { w, h } = tower(12.2, 5); goes(w, () => ({ x: 1 }), 60, () => h.y > 0); goes(w, i => ({ x: 1, jump: i >= late && i < late + 40 }), 120, () => h.y <= 0 || feet(w) < 60); return h.x / CELL; };
  assert.ok(far(3) > 17, `${far(3)}: over the water`); assert.ok(far(20) < 17, `${far(20)}: too late`);
});
test('whoever falls into the water comes out where he last stood firmly, and it costs him a little', () => {
  const { w, h, r } = tower(9, 5), hp = h.hp; goes(w, () => ({ x: 1 }), 200, () => r.fell >= 0); assert.ok(r.fell >= 0, 'he is in the water'); goes(w, () => ({}), 90, () => r.fell < 0 && h.y <= 0); assert.equal(h.at, 5 * CELL); assert.ok(h.x < 13 * CELL, `${h.x / CELL}`); assert.equal(h.hp, hp - COSTS);
});
test('his chain takes hold of a ring, carries him there for nothing, and he leaves it with all of its speed', () => {
  const { w } = tower(104, 5), rage = w.rage, ring = RINGS[0], { high } = goes(w, i => ({ guard: i < 6, jump: i === 2, x: i > 8 ? 1 : 0 }), 80, () => false); assert.ok(high > ring.y - HOOK.hands, `${high} of ${ring.y}`); assert.ok(w.rage >= rage, 'it is free');
  const none = tower(104, 5, []); assert.ok(goes(none.w, i => ({ guard: i < 6, jump: i === 2 }), 60).high < 10 * CELL, 'without the chain he only leaps');
});
test('every ring can be reached from ground, and none through stone', () => {
  const { l, h } = tower(100, 5); for (const [i, r] of l.rings.entries()) {
    let from = 0; for (let y = 1; y < l.rows; y++) for (let x = 0; x < l.cols; x++) if (/[#=]/.test(l.cell(x, y - 1)) && !/[#=]/.test(l.cell(x, y))) { h.x = (x + .5) * CELL; h.at = y * CELL; h.y = 0; h.face = r.x < h.x ? -1 : 1; const d = Math.hypot(r.x - h.x, r.y - h.at - HOOK.hands); if (d < HOOK.reach && r.y > h.at + HOOK.hands + 14 && l.clear(h.x, h.at + HOOK.hands, r.x, r.y)) from++; } assert.ok(from > 4, `ring ${i}: ${from}`);
  }
});
test('in the air he is a flash once, until he has touched the ground or a ring', () => {
  const { w, h } = tower(100, 5); w.rage = 100; goes(w, i => ({ x: 1, jump: i < 14 }), 18); const x = h.x; goes(w, i => ({ x: 1, jump: i === 0 }), 16, () => h.y <= 0); assert.ok(h.x - x > 110, `${h.x - x}: he is gone and is there`); assert.ok(h.x < 114 * CELL, 'and not in the wall'); const y = h.x; if (h.y > 0) { goes(w, i => ({ x: 1, jump: i === 2 }), 8, () => h.y <= 0); assert.ok(h.x - y < 40, 'not a second time'); }
});
test('the great weight shoots up with him and comes back for him', () => {
  const { w, h, r } = tower(135.8, 20); goes(w, () => ({}), 200, () => r.ride === 2); assert.equal(h.at! >= 33 * CELL - 1, true, `${h.at! / CELL}`); assert.equal(h.y, 0, 'he stands on it all the way');
  const l = w.land!; l.stands(h, 128 * CELL, 20 * CELL); w.set(h, 'idle'); const { i } = goes(w, () => ({}), 600, () => r.ride === 0); assert.ok(i < 600 && l.slab('weight')!.top === 20 * CELL, 'it is down again');
});
test('a rotten plank holds for a moment, falls, and is there again', () => {
  const [a, b, y] = ROTTEN[0], { w, h, l } = tower((a + b) / 2, y); const { i } = goes(w, () => ({}), 200, () => h.at !== y * CELL || h.y > 0); assert.ok(i > HOLDS * .5 && i < HOLDS * 2, `${i} ticks`); assert.equal(l.slab('rot0')!.on, false); l.stands(h, 128 * CELL, 33 * CELL); w.set(h, 'idle'); goes(w, () => ({}), 400, () => l.slab('rot0')!.on); assert.ok(l.slab('rot0')!.on);
});
test('the wheel takes him up on its left side, and nobody can be crushed on it', () => {
  const { w, h, l } = tower(129.4, 62), seats = () => l.slabs.filter(s => s.id.startsWith('seat')); let low = 1e9, high = 0; for (let i = 0; i < WHEEL.round; i++) { w.step(REST); for (const s of seats()) { low = Math.min(low, s.top); high = Math.max(high, s.top); assert.ok(!l.blocked(s.x + s.w / 2, s.top, 9, 56), `there is room for him at ${s.top}`); } }
  assert.equal(seats().length, WHEEL.n); assert.ok(low > 62 * CELL + 8 && high > low + 150, `${low} ${high}`); const s = seats().reduce((a, b) => a.x < b.x ? a : b); l.stands(h, s.x + s.w / 2, s.top); const from = h.at!; for (let i = 0; i < 60; i++) { w.step(REST); assert.equal(h.y, 0); assert.equal(h.at, s.top, 'he goes with it'); assert.ok(Math.abs(h.x - s.x - s.w / 2) < 2, 'and stays where he stood'); } assert.ok(h.at! > from + 30, 'up');
});
/** He in that field, and one of the birds. */
function nest(x: number, y: number, k: number) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: GIFTS }), l = w.land!, h = w.hero, n = NESTS[k], b = w.actors.find(a => a.who === 'shrike' && a.x === n.x * CELL && Math.abs(a.at! + a.y - n.y * CELL) < 1)!; w.actors.splice(0, w.actors.length, h, b); (w.stretch as unknown as Belfry).birds.holds.clear(); for (let i = 0; i < 120; i++) w.step(REST); assert.equal(b.move, 'perch', 'it sits there until he comes by'); assert.equal(b.at! + b.y, n.y * CELL);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, b };
}
test('a bird comes down on whoever stays where he is, goes past under whoever leaps or runs, and flies home when he is gone', () => {
  const dive = (pad: (b: { move: string; aim: number; x: number }, x: number) => Partial<Pad>) => { const { w, h, b } = nest(124, 17, 0); let down = 0, warned = 0; for (let i = 0; i < 900 && !(down && b.move === 'walk'); i++) { if (b.move === 'hang') warned++; if (b.move === 'swoop') down++; w.step(press(pad(b, h.x))); assert.ok(!w.land!.blocked(b.x, b.at! + b.y + .5, 12, 22), `never in the stone: ${b.move} ${b.x} ${b.at! + b.y}`); } assert.ok(down > 30, 'it came'); assert.ok(warned >= 28, 'it says so long before'); return h.hp; };
  assert.ok(dive(() => ({})) < 95); assert.equal(dive(b => ({ jump: b.move === 'swoop' && b.aim > 6 })), 100, 'over it'); assert.equal(dive((b, x) => ({ x: b.move === 'swoop' && b.aim < 30 ? -Math.sign(b.x - x) : 0 })), 100, 'away from it');
  const { w, l, h, b } = nest(124, 17, 0); for (let i = 0; i < 200; i++) w.step(REST); assert.notEqual(b.move, 'perch'); l.stands(h, 123 * CELL, 5 * CELL); let i = 0; for (; i < 900 && b.move !== 'perch'; i++) w.step(REST); assert.equal(b.move, 'perch', 'it sits again'); assert.ok(Math.abs(b.x - NESTS[0].x * CELL) < 1 && Math.abs(b.at! + b.y - NESTS[0].y * CELL) < 1);
});
test('his chain takes hold of a bird: he comes down on its back, it dies of that, and he leaps higher than any ring lets him', () => {
  for (const k of [0, 2]) { const { w, h, b, l } = nest([128, 125][k / 2], [20, 65][k / 2], k); let on = false, high = 0; const from = feet(w); for (let i = 0; i < 1400 && !(on && h.y <= 0 && !h.hook); i++) { const f = prey(w, l, h), throws = !on && f?.move === 'hang' && f.t > 6 && h.y <= 0; w.step(press({ guard: throws, jump: throws || on, x: throws ? Math.sign(b.x - h.x) * .4 : 0 })); if (h.move === 'pins') { on = true; assert.ok(Math.abs(h.x - b.x) < 3 && feet(w) > b.at! + b.y, 'he stands on it'); } high = Math.max(high, feet(w)); assert.ok(!l.blocked(h.x, feet(w), 7, 40), 'never in the stone'); }
    assert.ok(on, 'he has flown to it'); assert.ok(b.hp <= 0); assert.equal(h.hp, 100, 'and it has done nothing to him'); assert.ok(high > from + 120, `${high - from}`); assert.equal(h.hook, undefined); } assert.ok(PREY.up > HOOK.up);
});
test('in a doorway the picture walks through the wall with him, and he is never at its edge', () => {
  for (const [from, to, y] of [[60, 80, 5], [105, 130, 5]] as const) { const { w, h, l } = tower(from, y); l.slab('gate')!.on = false; let was = 0; for (const way of [1, -1]) for (let x = way > 0 ? from : to; way > 0 ? x <= to : x >= from; x += way * .1) { l.stands(h, x * CELL, y * CELL); h.face = way as 1 | -1; const e = l.eye(w), at = h.x - e; assert.ok(at > 84 && at < 556, `${x.toFixed(1)}: ${at.toFixed(0)} of 640`); if (x !== (way > 0 ? from : to)) assert.ok(Math.abs(e - was) < 24, `${x.toFixed(1)}: ${(e - was).toFixed(0)}`); was = e; } }
  const shut = tower(113.5, 5); assert.ok(shut.l.eye(shut.w) <= ROOMS[2].x1 * CELL - 640, 'a shut gate keeps the picture in');
});
test('he begins in still water, hears himself walk in it, and nothing ends when he goes to its far end', () => {
  const heard = (x: number) => { const { w } = tower(x, 5); w.actors.splice(1); const names = new Set<string>(); for (let i = 0; i < 90; i++) { w.beats = []; w.step(press({ x: 1 })); for (const b of w.beats) if (b.k === 'cue') names.add(b.name); } return names; };
  assert.ok(heard(BEGINS[0][0]).has('wade')); assert.ok(heard(POOLS[1].x0 + 2).has('wade')); assert.ok(!heard(1).has('wade'), 'on stone there is no water');
  const { w, h, l } = tower(-20, 5); let done = 0; for (let i = 0; i < 200; i++) { w.beats = []; w.step(press({ x: -1 })); if (w.beats.some(b => b.k === 'cleared')) done++; } assert.equal(done, 0); assert.ok(h.x >= l.from && h.x < l.from + 40, `${h.x}`); assert.ok(l.eye(w) >= l.from);
});
test('his chain brings them over a gap, but never through stone', () => {
  const pulls = (hx: number, fx: number) => { const { w, l, h } = tower(hx, 5), f = w.person('fisher', fx * CELL, 0, -1, 40); w.actors.push(f); l.stands(f, fx * CELL, 5 * CELL); w.set(f, 'stand'); w.rage = 100; let stone = 0; for (let i = 0; i < 150; i++) { h.hp = 100; w.step(press({ guard: i < 4, jump: i === 2 || i === 3 })); if (!f.gone && l.blocked(f.x, f.at! + f.y + 1, 8, 30)) stone++; } return { f, h, stone }; };
  const over = pulls(10, 18.5); assert.equal(over.f.gone ?? false, false); assert.ok(over.f.x < 13 * CELL, `${over.f.x / CELL}: he stands on this side now`); assert.equal(over.f.at, 5 * CELL); assert.equal(over.stone, 0);
  const wall = pulls(48, 57.5); assert.ok(wall.f.x > 56 * CELL, 'the wall is between them'); assert.equal(wall.stone, 0);
});
/** The second half of the fight under the bells. The ringer does nothing by himself. */
function under(hx: number, gx: number) {
  const t = tower(131, 78), { w, l, h, r } = t; for (let i = 0; i < 400 && (!w.giant || w.scene); i++) w.step(press({ x: w.giant ? 0 : 1 })); const g = w.giant!, still = () => { g.wait = 60; if (g.move === 'walk') w.set(g, 'idle'); }; l.stands(h, hx, TOP); w.set(h, 'idle'); l.stands(g, gx, TOP); w.set(g, 'idle'); g.hp = 290; w.phase = 2; w.beats = [];
  return { ...t, g, bells: r.bells.all, runs: (n: number, pad: (i: number) => Partial<Pad> = () => ({})) => { for (let i = 0; i < n; i++) { still(); w.step(press(pad(i))); } } };
}
test('in the second half a bell comes down on whoever stands under it, on him and on the ringer', () => {
  const him = under(2510, 2860), had = him.h.hp; him.runs(BELL.learns + BELL.gives + 60); assert.equal(him.bells[0].s, 'stands', 'the one closest to him'); assert.deepEqual(him.bells.slice(1).map(b => b.s), ['hangs', 'hangs'], 'one after the other'); assert.ok(him.h.hp <= had - BELL.man * .5, `${had} to ${him.h.hp}`);
  const away = under(2510, 2860), hp = away.h.hp; away.runs(BELL.learns + BELL.gives + 60, i => ({ x: i > 40 ? 1 : 0 })); assert.equal(away.bells[0].s, 'stands'); assert.equal(away.h.hp, hp, 'there is time to get out from under it');
  const ringer = under(2440, 2512), was = ringer.g.hp; ringer.runs(BELL.learns + BELL.gives + 34); assert.equal(ringer.bells[0].s, 'gone', 'it breaks on him'); assert.ok(ringer.g.hp <= was - BELL.ringer); assert.equal(ringer.g.move, 'hurt');
});
test('a bell that stands there rings when it is struck, and that is what he cannot bear', () => {
  const { h, g, l, w, bells, runs } = under(2600, 2870); runs(BELL.learns + BELL.gives + 60); const b = bells[1]; assert.equal(b.s, 'stands'); l.stands(h, b.x + 46, TOP); h.face = -1; w.set(h, 'idle'); const was = g.hp; runs(12, i => ({ attack: i === 0 })); assert.equal(b.struck, 1); assert.equal(g.hp, was - BELL.rings); assert.equal(g.move, 'winces', 'he holds his own with both hands');
  for (let k = 0; k < 6 && b.s === 'stands'; k++) { l.stands(h, b.x + 46, TOP); h.face = -1; w.set(h, 'idle'); runs(50, i => ({ attack: i === 0 })); } assert.equal(b.s, 'gone', 'and in the end it breaks'); assert.equal(b.struck, BELL.holds); assert.equal(g.hp, was - BELL.rings, 'for a while he is deaf after it');
});
test('nothing in the tower asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['belfry', 'bells', 'peak', 'birds', 'land', 'hook', 'flash', 'chain', 'spire']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/(?:cue\(|k: 'cue', name: )'(\w+)'/g)) assert.ok(m[1] in takes, `${f}: ${m[1]}`);
});
test('dust ends where the ground ends', () => {
  const { l } = tower(100, 5), plank = (x: number, side: 1 | -1) => l.rolls(x * CELL, 12 * CELL, side, 88); assert.equal(plank(106, 1), 106 * CELL); assert.equal(plank(113, 1), null, 'none against the wall'); const near = plank(103, -1)!; assert.ok(near - 88 >= 100 * CELL - 5, `${near / CELL}`); assert.equal(plank(100.6, -1), null);
});
test('whoever dies there doesn\'t lie about for long, and is told only once', () => {
  const { w, h } = tower(100, 5); h.hp = 1; w.hurt(h, { dmg: 20, from: 0, to: 40, depth: 40, push: 2, stop: 3 }, h, 1); let lost = 0, at = 0; for (let i = 0; i < 400; i++) { w.step(REST); for (const b of w.beats) if (b.k === 'lost') { lost++; at ||= i; } w.beats = []; } assert.equal(lost, 1); assert.ok(at < 150, `${at} ticks`);
});
test('nobody who lives there walks over an edge by himself', () => {
  const w = new World('belfry', { seed: 9, wave: 0, gifts: GIFTS }), at = new Map(w.actors.map(a => [a.id, a.at])); w.hero.x = 60; for (let i = 0; i < 1500; i++) { w.hero.hp = 100; w.step(REST); } for (const a of w.actors) if (a !== w.hero && a.hp > 0 && a.x > 700) assert.equal(a.at, at.get(a.id), `${a.who} from ${at.get(a.id)! / CELL} to ${a.at! / CELL}`);
});
test('whoever begins further up can go on from there, and the boss waits on top', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('belfry', { seed: 2, wave: part, gifts: GIFTS }); assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.ok(!w.giant); }
  const { w, l, h } = tower(131, 78); assert.equal(h.at, TOP); goes(w, () => ({ x: 1 }), 60); assert.ok(w.giant, 'he is there'); assert.equal(l.slab('hatch')!.on, true);
});
test('his bell lies there when he has fallen: struck, its voice is in the blade, the sea stands under the floor all around, and when the last of them has fallen it goes', () => {
  const { w, h, r } = tower(131, 78, []); goes(w, () => ({ x: 1 }), 60); const g = w.giant!; for (let i = 0; i < 400 && w.scene; i++) w.step(REST); w.phase = 2; g.hp = 1; w.hurt(g, { dmg: 50, from: 0, to: 0, depth: 0, push: 0, stop: 4 }, h, 1); assert.equal(g.hp, 0);
  for (let i = 0; i < 900 && !w.yard!.get('bell'); i++) w.step(REST); const bell = w.yard!.get('bell')!; assert.ok(bell, 'it lies there'); for (let i = 0; i < 300; i++) w.step(REST); assert.equal(w.over, false); assert.equal(r.brims, -1, 'it waits for him'); w.beats = [];
  h.hp = 20; w.land!.stands(h, bell.x - 34, TOP); h.face = 1; goes(w, i => ({ attack: i % 23 === 0 }), 90, () => w.gifts.has('bell')); assert.ok(w.gifts.has('bell')); assert.ok(w.beats.some(b => b.k === 'won' && b.gift === 'bell')); assert.ok(h.hp > 60, 'he gets some of his life back'); assert.ok(w.rage >= 60, 'enough to ring it twice');
  let most = 0, cleared = false; const came = new Set<number>(); for (let i = 0; i < 6000 && !cleared; i++) { h.hp = 100; w.step(REST); for (const f of w.foes()) { if (!came.has(f.id)) { came.add(f.id); assert.equal(f.at, TOP); assert.ok(Math.abs(f.x - h.x) > 40, 'not right where he stands'); } if (f.move !== 'rise' && f.hp > 0) f.hp = 0, f.move = '', w.set(f, 'dying'); } most = Math.max(most, w.stretch!.land ? r.surge.level : 0); cleared = w.beats.some(b => b.k === 'cleared'); }
  assert.ok(cleared); assert.equal(came.size, BRIM.crowds.flat().length); assert.ok(most > TOP - 40 && most < TOP - 4, `it stood at ${most - TOP}`); assert.ok(r.surge.level < TOP - 200, 'it goes'); assert.equal(h.at, TOP);
});
test('whoever falls after that begins again with the bell in his blade, and not with the ringer', () => {
  const w = new World('belfry', { seed: 4, flood: true }), h = w.hero, r = w.stretch as unknown as Belfry; assert.equal(h.at, TOP); assert.ok(w.gifts.has('bell')); assert.equal(w.giant!.hp, 0); assert.equal(w.foes().length, 0); let came = false; for (let i = 0; i < 400 && !came; i++) { w.step(REST); came = w.foes().length > 0; } assert.ok(came, 'they come at once'); assert.ok(Math.abs(r.surge.level - BRIM.level) < 60);
  goes(w, () => ({ x: -1 }), 400); h.hp = 100; assert.equal(h.at, TOP, 'he stays up there'); goes(w, i => { h.hp = 100; return { x: 1, jump: i % 50 < 20 }; }, 500); assert.ok(feet(w) >= TOP);
});
/** Somebody of theirs, standing there. */
const puts = (w: World, who: 'fisher' | 'hound' | 'bearer' | 'jailer', x: number, y: number, face: 1 | -1, wait = 900) => { const f = w.person(who, x * CELL, 0, face, wait); w.actors.push(f); w.land!.stands(f, x * CELL, y * CELL); return f; };
test('whoever is struck into the old spears hangs there, and falls apart after a while', () => {
  for (const [hx, fx, y, who] of [[142.2, 143.8, 5, 'fisher'], [92.2, 93.7, 5, 'fisher'], [48.4, 50.2, 5, 'fisher'], [125, 122.6, 33, 'bearer'], [126, 123.6, 62, 'jailer']] as const) {
    const { w, h } = tower(hx, y, NEW), way = fx > hx ? 1 : -1, f = puts(w, who, fx, y, -way as 1 | -1); h.face = way; let i = 0, rage = 0; for (; i < 900 && !f.nailed; i++) { h.hp = 100; f.pressed = 0; rage = w.rage; w.step(press({ attack: i % 14 === 0, x: (f.x - h.x) * way > 40 ? way : 0 })); }
    assert.ok(f.nailed, `${who} at ${fx}: never`); assert.equal(f.hp, 0); assert.ok(w.rage > rage); const t = THORNS[f.nailed!.n]; assert.equal(t.y >= y * CELL && t.y < (y + 1) * CELL, true); for (let k = 0; k < 40; k++) w.step(REST); const at = [f.x, f.at! + f.y]; assert.equal(f.move, 'thrown');
    for (let k = 0; k < 30; k++) { w.step(REST); assert.ok(Math.abs(f.x - at[0]) < 3 && Math.abs(f.at! + f.y - at[1]) < 3, 'he hangs still'); } for (let k = 0; k < 90 && f.move !== 'dying'; k++) w.step(REST); assert.equal(f.move, 'dying'); for (let k = 0; k < 400 && w.actors.includes(f); k++) w.step(REST); assert.equal(w.actors.includes(f), false, 'nothing is left of him');
  }
});
test('nobody goes into the spears by himself, and his own blows do not carry the man into them', () => {
  const pool = THORNS[1]; for (const [hx, fx] of [[100, 90], [91, 101]]) { const { w, h, l } = tower(hx, 5, NEW), f = puts(w, 'fisher', fx, 5, fx < hx ? 1 : -1, 0); for (let i = 0; i < 700; i++) { h.hp = 100; if (h.at !== 5 * CELL || Math.abs(h.x - hx * CELL) > 30) l.stands(h, hx * CELL, 5 * CELL); w.step(REST); assert.ok(!f.nailed && (f.x < pool.x || f.x > pool.x + pool.w), `${i}: he stands in them at ${f.x / CELL}`); } }
  const { w, h } = tower(92.6, 5, NEW); for (let i = 0; i < 300; i++) w.step(press({ attack: i % 13 === 0 })); assert.equal(h.hp, 100); assert.ok(h.x < pool.x);
});
test('they bite the man too: once, and throw him back out', () => {
  for (const [from, x, n] of [[92, 1, 1], [99.6, -1, 1], [142, 1, 2], [48, 1, 0]] as const) { const { w, h } = tower(from, 5, NEW), t = THORNS[n]; let i = 0; for (; i < 120 && h.hp === 100; i++) w.step(press({ x })); assert.ok(Math.abs(h.hp - 80.8) < .01, `spears ${n}: ${h.hp}`); for (let k = 0; k < 14 || h.y > 0 && k < 120; k++) w.step(press({ x })); assert.ok(Math.abs(h.hp - 80.8) < .01, 'only once'); assert.ok(t.way ? (h.x - t.x) * t.way > 26 : h.x < t.x || h.x > t.x + t.w, `${h.x / CELL}: he is out of them`); }
});
test('in the air one press turns him once and brings him down on them, looking down too; looking up he strikes once and stays up there', () => {
  const does = (z: number, every = 3) => { const { w, h } = tower(100, 5), l: string[] = []; let was = '', at = 0, first = 0; for (let i = 0; i < 80 && (i < 4 || h.y > 0); i++) { w.step(press({ jump: i < 16, z: i > 6 ? z : 0, attack: i > 8 && i % every === 0 })); if (h.move !== was || h.step < at && !w.def(h).loop) l.push(was = h.move); at = h.step; if (!first && w.now(h).hit) first = i; w.beats = []; } return { l, first, at: h.at }; };
for (const z of [0, 1]) { const q = does(z); assert.ok(q.l.includes('dive') && !q.l.some(m => /^air/.test(m)), q.l.join(' ')); assert.equal(q.at, 5 * CELL); } const up = does(-1); assert.equal(up.l.filter(m => /^air/.test(m)).length, 1, up.l.join(' ')); assert.ok(up.first < 20, `it lands after ${up.first - 9} ticks`);
});
test('a leap is never swallowed: asked for a little before he lands, in the landing or in the middle of a blow, it comes', () => {
  const goes = (at: number, blow: boolean, n: number) => { const { w, h, l } = tower(141, 5, []); l.stands(h, 141 * CELL, 36 * CELL); h.y = 60; h.vy = 0; h.off = 99; w.set(h, 'drop'); let land = -1, up = false; for (let i = 0; i < 80 && !up; i++) { const fell = h.y > 0; w.step(press({ jump: i >= n + at && i < n + at + 6, attack: blow && i === n - 2, z: blow ? -1 : 0 })); if (land < 0 && fell && h.y <= 0) land = i; else if (land >= 0 && h.y > 6 && h.vy > 0) up = true; } return { land, up }; }, n = goes(900, false, 0).land; assert.ok(n > 9, `${n}`);
  for (const at of [-8, -4, -1, 0, 1, 3, 5, 8, 12]) for (const blow of [false, true]) assert.ok(goes(at, blow, n).up, `${at} ${blow}`);
});
test('the fall meets whoever stands beside him there, and rings on stone', () => {
  const meets = (at: number, leap: number) => { const { w, h } = tower(100, 5), f = puts(w, 'fisher', 102.4, 5, -1), was = f.hp; for (let i = 0; i < 50; i++) { h.hp = 100; w.step(press({ jump: i < leap, attack: i === at })); } return was - f.hp; };
  assert.ok(meets(3, 3) > 0, 'just off the ground it meets him'); assert.ok(meets(14, 20) > 0, 'and out of the height too');
  const q = tower(12.5, 5); let rang = 0; for (let i = 0; i < 40; i++) { q.w.beats = []; q.w.step(press({ jump: i < 5, attack: i === 7 })); rang += q.w.beats.filter(b => b.k === 'cue' && b.name === 'block').length; } assert.ok(rang < 2, `${rang}`);
});
test('steel on iron: whoever comes down on them with his blade is thrown up again, higher than he can leap', () => {
  const { w, h } = tower(91.5, 5, NEW), leap = goes(tower(100, 5).w, i => ({ jump: i < 40 }), 60).high; for (let i = 0; i < 80 && h.move !== 'plunge'; i++) w.step(press({ x: i < 14 ? 1 : 0, z: i > 20 ? 1 : 0, jump: i < 14, attack: i === 22 })); assert.equal(h.move, 'plunge'); let up = 0, high = 0; for (let i = 0; i < 46; i++) { w.step(REST); if (w.beats.some(b => b.k === 'own' && b.what === 'springs')) up = 1; high = up ? Math.max(high, feet(w)) : 0; w.beats = []; } assert.equal(up, 1); assert.equal(h.hp, 100); assert.ok(high > leap, `${high} against ${leap}`);
});
for (const [seed, skill, part] of [[1, .7, 0], [4, .5, 2], [3, .35, 3]] as const) test(`a player of skill ${skill} climbs from part ${part} to the top and wins`, () => {
  let high = 0, how = '', from: number = part; for (let life = 0; life < 8 && how !== 'cleared'; life++) { how = ''; const w = new World('belfry', { seed: seed + life * 7, wave: from, gifts: GIFTS }), p = player(seed + life * 7, { skill }); for (let i = 0; i < 60 * 240 && !how; i++) { w.step(p(w)); if (w.hero.y <= 0) high = Math.max(high, w.hero.at!); const b = w.beats.find(q => q.k === 'lost' || q.k === 'cleared'); if (b) how = b.k; w.beats = []; } from = w.wave; }
  assert.equal(how, 'cleared', `${how} at ${high / CELL}`); assert.equal(high, TOP);
});

// ---------- nothing of anybody in a wall ----------
test('against a wall he stands still instead of running on the spot', () => {
  const { w, h } = tower(111, 12); for (let i = 0; i < 90; i++) w.step(press({ x: 1 })); const x = h.x; for (let i = 0; i < 10; i++) { w.step(press({ x: 1 })); assert.ok(h.move !== 'run' && h.move !== 'walk', h.move); } assert.equal(h.x, x); assert.ok(114 * CELL - h.x >= 14);
});
test('in a low passage his head stays under the ceiling', () => {
  const { w, h, l } = tower(117, 5); let top = 0; for (let i = 0; i < 40; i++) { w.step(press({ jump: i < 20 })); top = Math.max(top, h.y); } assert.ok(top > 8 && top <= 4 * CELL - 60, `${top}`); assert.equal(l.blocked(h.x, h.at! + h.y), false);
});
test('whoever is struck or thrown with a wall behind him comes off it again', () => {
  for (const [move, need] of [['hurt', 50], ['floor', 60]] as const) { const { w, h } = tower(113.3, 12); h.face = -1; h.move = ''; w.set(h, move); for (let i = 0; i < 16; i++) w.step(press()); assert.ok(114 * CELL - h.x >= need, `${move} ${114 * CELL - h.x}`); }
});
test('the ringer walks out of his corner, over whoever stays in his way', () => {
  const w = new World('belfry', { seed: 5, wave: 4 }), h = w.hero, l = w.land!; l.stands(h, 137 * CELL, 78 * CELL); for (let i = 0; i < 400 && (!w.giant || w.scene); i++) w.step(press()); const g = w.giant!; assert.ok(g); g.hp = g.max * .8; l.stands(g, 145 * CELL, 78 * CELL); let trod = false, x = g.x;
  for (let i = 0; i < 1500 && !g.march; i++) { h.hp = h.max; l.stands(h, g.x - 60, 78 * CELL); w.step(press()); l.stands(g, 145 * CELL, 78 * CELL); } assert.ok(g.march, 'he never goes'); x = g.x; l.stands(h, g.x - 60, 78 * CELL); w.set(h, 'idle');
  for (let i = 0; i < 130 && g.march; i++) { const hp = h.hp; w.step(press()); if (h.hp < hp) trod = true; } assert.ok(trod, 'nobody was trodden on'); assert.ok(x - g.x > 5 * CELL, `${x - g.x}`);
});
test('beside a wall nothing is missing of somebody large, not even what he lifts over his head', () => {
  const { l } = tower(140, 78), r: number[][] = [], c = { save() {}, beginPath() {}, clip() {}, rect: (...q: number[]) => r.push(q) } as unknown as CanvasRenderingContext2D, x = 142 * CELL; assert.ok(air(c, l, 0, 262, x, TOP, TOP, '', ...ARMS.large));
  for (const [dx, up] of [[0, 130], [-40, 202], [60, 190], [-120, 60], [-200, 20]]) assert.ok(r.some(([a, b, w, h]) => x + dx >= a && x + dx < a + w && 262 - TOP - up >= b && 262 - TOP - up < b + h), `${dx} ${up}`);
  assert.ok(!r.some(([a, b, w, h]) => 150 * CELL >= a && 150 * CELL < a + w && 262 - TOP - 60 >= b && 262 - TOP - 60 < b + h), 'the wall still holds him back');
});

// ---------- what he finds on his way: the chain, the old bell, the lights ----------
test('the lamp carries him for a moment, then it falls with him, and its chain is what he goes on with', () => {
  const { w, h, l, r } = tower(80, 12, []), said: string[] = [], hear = () => { for (const b of w.beats) if (b.k === 'own' || b.k === 'won') said.push(b.k === 'own' ? b.what : 'won ' + b.gift); w.beats = []; }; assert.ok(l.slab('lamp')!.on); assert.equal(r.gives, -1);
  l.stands(h, l.slab('lamp')!.x + 31, l.slab('lamp')!.top); goes(w, () => ({ x: 1 }), 90, () => { hear(); return r.lain >= 0; }); assert.equal(h.hp, 100, 'it falls into the spears, he doesn\'t'); assert.ok(r.lain >= 0); assert.ok(!l.slab('lamp')!.on); assert.ok(r.thorns.bent.size === 1); goes(w, () => ({}), 60, () => { hear(); return false; }); assert.equal(h.at, 5 * CELL); assert.equal(h.y, 0); assert.equal(h.hp, 100);
  const hook = w.yard!.get('hook')!; assert.ok(hook); l.stands(h, hook.x - 6, 5 * CELL); w.set(h, 'idle'); goes(w, i => ({ attack: i === 0 }), 60, () => { hear(); return false; }); assert.ok(w.gifts.has('chain')); assert.ok(said.includes('won chain')); assert.ok(!w.yard!.get('hook'));
  const ring = RINGS[0]; l.stands(h, 104 * CELL, 5 * CELL); w.set(h, 'idle'); h.face = 1; assert.ok(goes(w, i => ({ guard: i < 6, jump: i === 2, x: i > 8 ? 1 : 0 }), 80).high > ring.y - HOOK.hands, 'and it takes him up at once');
});
test('without the chain nobody gets to the lever: the lamp is the only way, and it goes down', () => {
  const { l } = tower(80, 12, []), lever = l.under(LEVER.x, LEVER.y + 4); assert.equal(lever, 12 * CELL); for (const x of [101, 104, 107, 110, 113]) { const t = tower(x, 5, []); goes(t.w, i => ({ jump: i < 40 }), 80); assert.equal(t.h.at, 5 * CELL, `${x}: too high for a leap`); }
});
test('the old bell before the cracked wall: whoever strikes it is heard by all who are near, and the wall hears it too', () => {
  const { w, h, l, r } = tower(143, 45), f = puts(w, 'fisher', 141.6, 45, 1); f.wait = 400; assert.ok(l.slab('crack')!.on); h.face = 1; goes(w, i => ({ attack: i === 0 }), 12, () => r.rung < 5); assert.ok(r.rung < 5, 'it rings'); goes(w, () => ({}), 20); assert.ok(!l.slab('crack')!.on, 'the wall has given way'); assert.ok(f.daze > 40, `${f.daze}`);
});
test('a light he has found stays his: it makes him tougher, and nobody finds it twice', () => {
  const kept = new World('belfry', { seed: 3, wave: 3, gifts: GIFTS, stars: ['belfry0'] }), r = kept.stretch as unknown as Belfry, none = new World('belfry', { seed: 3, wave: 3, gifts: GIFTS }); assert.equal(kept.hero.max, none.hero.max + STAR); assert.ok(r.found[0] >= 0); assert.ok((none.stretch as unknown as Belfry).found[0] < 0);
});
test('who falls up there begins again up there, not at the wheel', () => {
  const w = new World('belfry', { seed: 3, wave: 5, gifts: GIFTS }), l = w.land!; assert.equal(w.hero.at, TOP); for (let i = 0; i < 90 && !w.giant; i++) w.step(press({ x: 1 })); assert.ok(w.giant); assert.equal(w.scene, null, 'and nobody makes him look at the same thing twice'); assert.equal(w.wave, 5); assert.equal(l.under(w.hero.x, TOP + 4), TOP);
  const last = new World('belfry', { seed: 3, wave: 4, gifts: GIFTS }); last.hero.hp = 9; assert.ok(BEGINS.length === 6);
});
/** He on top with him, close, and nobody has done anything yet. */
function face(far = 60) { const w = new World('belfry', { seed: 5, wave: 5, gifts: GIFTS }), l = w.land!, h = w.hero; for (let i = 0; i < 90 && !w.giant; i++) w.step(press({ x: 1 })); const g = w.giant!; for (let i = 0; i < 90; i++) w.step(REST); l.stands(g, 140 * CELL, TOP); l.stands(h, 140 * CELL - far, TOP); h.face = 1; g.face = -1; h.hp = 100; g.plan = []; g.wait = 200; w.set(g, 'idle'); w.set(h, 'idle'); return { w, l, h, g }; }
test('whoever only stands before the ringer and strikes is pushed back: once in a while, with a sign before it, and a guard holds it', () => {
  const a = face(); let at = -1, hurt = 0; for (let i = 0; i < 400 && at < 0; i++) { a.w.step(press({ attack: i % 12 === 0 })); if (a.g.move === 'fends') at = i; } assert.ok(at > 0, 'he has had enough'); assert.ok(a.g.hp < 600); const from = a.h.x; a.h.hp = 100; for (let i = 0; i < 60; i++) { a.w.step(press({ attack: i % 12 === 0 })); if (a.h.hp < 100 && !hurt) hurt = i; } assert.ok(hurt >= 24, `${hurt}: he sees it coming`); assert.ok(a.h.hp >= 85, 'it isn\'t much'); assert.ok(from - a.h.x > 60, `${from - a.h.x}: but he is out of reach`);
  const b = face(); for (let i = 0; i < 400 && b.g.move !== 'fends'; i++) b.w.step(press({ attack: i % 12 === 0 })); b.h.hp = 100; for (let i = 0; i < 40; i++) b.w.step(press({ guard: i >= 25 && i < 29 })); assert.ok(b.h.hp >= 98, `${b.h.hp}: who stops in time and raises his blade in time`);
  const c = face(); for (let i = 0; i < 200; i++) { c.w.step(press({ attack: i % 12 === 0 && i < 24 })); assert.notEqual(c.g.move, 'fends', 'two blows are no reason'); }
});
test('his chain tears a bell down where he wants it, and it takes the ringer too', () => {
  const { w, h, g, l } = face(), r = w.stretch as unknown as Belfry, b = r.bells.all[1]; l.stands(g, b.x, TOP); l.stands(h, b.x - 130, TOP); g.wait = 400; w.set(g, 'idle'); const was = g.hp; assert.equal(r.bells.near(w, h)?.x, b.x); goes(w, i => ({ guard: i < 6, jump: i === 2 }), 90, () => b.s === 'gone' || b.s === 'stands'); assert.equal(b.s, 'gone', 'it breaks on him'); assert.ok(g.hp <= was - BELL.ringer, `${was - g.hp}`); assert.equal(h.hp, 100);
});
test('four blows of anybody who isn\'t great kill him, and nobody strikes him right after somebody else has', () => {
  const { w, h } = tower(60, 5), by = (who: 'fisher') => { const q = w.person(who, h.x + 30, 0, -1, 60); w.actors.push(q); return q; }, a = by('fisher'), b = by('fisher'), hit = (dmg: number) => ({ dmg, from: 0, to: 40, depth: 9, push: 0, stop: 0 }), rest = () => goes(w, () => { a.x = b.x = h.x + 900; return {}; }, 60);
  for (const dmg of [8, 12, 16]) { h.hp = 100; let n = 0; for (; n < 9 && h.hp > 0; n++) { const had = h.hp; w.hurt(h, hit(dmg), a, -1); assert.ok(h.hp < had); if (h.hp > 0) rest(); } assert.ok(n >= 3 && n <= 4, `${n} blows of ${dmg}`); h.hp = 100; w.set(h, 'idle'); }
  h.hp = 100; w.hurt(h, hit(9), a, -1); const left = h.hp; w.hurt(h, hit(9), b, -1); assert.equal(h.hp, left, 'one after the other');
});
