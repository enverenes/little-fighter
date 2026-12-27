import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { BEGINS, COSTS, HOLDS, RINGS, ROOMS, ROTTEN, TOP, type Belfry } from '../src/papa/belfry';
import { HOOK } from '../src/papa/hook';
import { CELL } from '../src/papa/land';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['bell', 'chain', 'ember', 'storm'];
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
test('he takes hold of an edge that is too high for his feet and pulls himself up, and lets go when he is told to', () => {
  const up = tower(49.8, 5); goes(up.w, i => ({ x: 1, jump: i < 40 }), 90, () => up.h.at === 11 * CELL && up.h.y <= 0); assert.equal(up.h.at, 11 * CELL, 'six fields: no leap is so high');
  const off = tower(49.8, 5); goes(off.w, i => ({ x: 1, jump: i < 40 }), 90, () => !!off.h.grip); assert.ok(off.h.grip); goes(off.w, () => ({ z: 1 }), 60, () => off.h.y <= 0); assert.equal(off.h.at, 5 * CELL);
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
test('in a doorway the picture walks through the wall with him, and he is never at its edge', () => {
  for (const [from, to, y] of [[60, 80, 5], [105, 130, 5]] as const) { const { w, h, l } = tower(from, y); l.slab('gate')!.on = false; let was = 0; for (const way of [1, -1]) for (let x = way > 0 ? from : to; way > 0 ? x <= to : x >= from; x += way * .1) { l.stands(h, x * CELL, y * CELL); h.face = way as 1 | -1; const e = l.eye(w), at = h.x - e; assert.ok(at > 84 && at < 556, `${x.toFixed(1)}: ${at.toFixed(0)} of 640`); if (x !== (way > 0 ? from : to)) assert.ok(Math.abs(e - was) < 24, `${x.toFixed(1)}: ${(e - was).toFixed(0)}`); was = e; } }
  const shut = tower(113.5, 5); assert.ok(shut.l.eye(shut.w) <= ROOMS[2].x1 * CELL - 640, 'a shut gate keeps the picture in');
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
for (const [seed, skill, part] of [[1, .7, 0], [2, .5, 2], [3, .35, 3]] as const) test(`a player of skill ${skill} climbs from part ${part} to the top and wins`, () => {
  const w = new World('belfry', { seed, wave: part, gifts: GIFTS }), p = player(seed, { skill }); let high = 0, how = ''; for (let i = 0; i < 60 * 240 && !how; i++) { w.step(p(w)); if (w.hero.y <= 0) high = Math.max(high, w.hero.at!); const b = w.beats.find(q => q.k === 'lost' || q.k === 'cleared'); if (b) how = b.k; w.beats = []; }
  assert.equal(how, 'cleared', `${how} at ${high / CELL}`); assert.equal(high, TOP);
});
