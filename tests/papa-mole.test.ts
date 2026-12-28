import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { BEACON } from '../src/papa/beacon';
import { BREATH, TIDE } from '../src/papa/breaker';
import { BRAND, LAMP } from '../src/papa/lamps';
import { CELL } from '../src/papa/land';
import { BASKETS, BEGINS, CHASE, DRAW, HEAP, HEARTHS, POSTS, ROADS, STARS, WAVES, type Mole } from '../src/papa/mole';
import { placeAt, pointOf } from '../src/papa/stretches';
import { DEAD, type Dead } from '../src/papa/throng';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone on the road, standing in that field. */
function mole(x: number, y: number, wave = 0) {
  const w = new World('mole', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Mole; for (let i = 0; i < 60; i++) w.step(REST); w.actors.splice(0, w.actors.length, h); r.birds.all.length = 0;
  l.stands(h, x * CELL, y * CELL); h.y = h.vy = 0; l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
/** Every tick of a way: what he presses, until it says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; }
/** Only one of them, at that place. */
const alone = (r: Mole, x: number): Dead => { const d = r.throng.all.find(q => q.at === 15 * CELL)!; r.throng.all.splice(0, r.throng.all.length, d); d.x = x; d.t = 0; d.does = 'stands'; return d; };

test('the road with heights takes the place of the old one in the story', () => { assert.equal(placeAt('causeway'), 'mole'); assert.equal(pointOf('mole'), 'causeway'); });
test('whoever begins further on can go on from there, and what lies behind him is done', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('mole', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Mole; assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.land.slab('heap')!.on, !part); assert.equal(r.land.slab('bridge')!.on, part > 3); assert.equal(r.beacon.on >= 0, part > 4); for (const [i, q] of r.lamps.all.entries()) assert.equal(q.lit >= 0, !i || q.x < x * CELL, `lamp ${i} in part ${part}`); }
});
test('a player of middling skill carries the fire from the first lamp to the last', () => {
  for (const seed of [2, 5]) { const w = new World('mole', { seed, wave: 0, intro: true, gifts: [] }), p = player(seed, { skill: .7 }), r = w.stretch as unknown as Mole; let how = '', i = 0; for (; i < 60 * 260 && !how; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') how = b.k; w.beats = []; } assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)},${(w.hero.at! / CELL).toFixed(1)}`); assert.ok(i > 60 * 70, 'it is longer than a walk'); assert.ok(r.lamps.all[6].lit >= 0); }
});
test('a blow into a light and his blade burns, a burning blade into a dark lamp and that one burns', () => {
  const { w, r } = mole((POSTS[0][0] - 24) / CELL, 15); goes(w, i => ({ attack: i === 1 }), 40, () => w.hot > 0); assert.ok(w.hot > BRAND.burns * .9);
  const o = mole((POSTS[1][0] - 24) / CELL, 15); goes(o.w, i => ({ attack: i % 16 === 1 }), 60); assert.ok(o.r.lamps.all[1].lit < 0, 'cold steel wakes nothing'); o.w.hot = 400; o.h.hp = 50; goes(o.w, i => ({ attack: i % 16 === 1 }), 60, () => o.r.lamps.all[1].lit >= 0); assert.ok(o.r.lamps.all[1].lit >= 0); assert.equal(o.h.hp, 50 + LAMP.heals); void r;
});
test('every blow costs some of the fire, and it goes out by itself', () => {
  const { w } = mole(20, 15), a = mole(20, 15); w.hot = a.w.hot = 600; goes(w, () => ({}), 100); goes(a.w, i => ({ attack: i % 34 === 1 }), 100); assert.ok(a.w.hot < w.hot - BRAND.blow * 1.5, `${a.w.hot} ${w.hot}`); goes(w, () => ({}), 700); assert.equal(w.hot, 0);
});
test('the driftwood is only a wall as long as nobody sets it on fire', () => {
  const { w, h, r, l } = mole((HEAP.x - HEAP.w / 2 - 22) / CELL, 15); goes(w, i => ({ attack: i % 16 === 1 }), 90); assert.ok(l.slab('heap')!.on); goes(w, i => ({ x: 1, jump: i % 50 < 20 }), 160); assert.ok(h.x < HEAP.x, 'nobody climbs it'); l.stands(h, HEAP.x - HEAP.w / 2 - 22, HEAP.at); h.y = 0; w.set(h, 'idle'); w.hot = 500; goes(w, i => ({ attack: i % 16 === 1 }), 60, () => r.lamps.tinder[0].t >= 0); assert.ok(r.lamps.tinder[0].t >= 0); assert.equal(goes(w, () => ({}), 200, () => !l.slab('heap')!.on) < 120, true); assert.ok(!l.slab('heap')!.on);
});
test('the rope that holds the bridge burns, and then one can walk over', () => {
  const { w, r, l } = mole((DRAW.rope.x - 26) / CELL, 15, 3); assert.ok(l.slab('stands')!.on); w.hot = 500; goes(w, i => ({ attack: i % 16 === 1 }), 60, () => r.lamps.tinder[1].t >= 0); goes(w, () => ({}), 120, () => l.slab('bridge')!.on); assert.ok(l.slab('bridge')!.on && !l.slab('stands')!.on); assert.equal(goes(w, () => ({ x: 1 }), 200, () => w.hero.x > DRAW.x + DRAW.w + 20) < 190, true); assert.equal(w.hero.at, DRAW.at);
});
test('in the light the dead stand still, and he walks through between them; in the dark they come and hold him', () => {
  const light = mole(POSTS[0][0] / CELL - 3, 15), a = alone(light.r, POSTS[0][0] + 40); goes(light.w, () => ({ x: 1 }), 90, () => light.h.x > a.x + 40); assert.ok(light.h.x > a.x + 30, 'he gets by'); assert.equal(light.r.throng.holds, 0); assert.equal(light.h.hp, light.h.max);
  const dark = mole(37, 15), b = alone(dark.r, 40 * CELL); goes(dark.w, () => ({}), 260, () => dark.r.throng.holds > 0); assert.equal(b.does, 'holds'); const x = dark.h.x; goes(dark.w, () => ({ x: 1 }), 30); const slow = dark.h.x - x; goes(dark.w, () => ({}), DEAD.hurts + 4); assert.ok(dark.h.hp < dark.h.max); const free = mole(37, 15); free.r.throng.all.length = 0; goes(free.w, () => ({ x: 1 }), 30); assert.ok(slow < (free.h.x - 37 * CELL) * .9, `${slow}`);
  goes(dark.w, i => ({ attack: i % 14 === 1 }), 60, () => dark.r.throng.holds === 0); assert.equal(dark.r.throng.holds, 0, 'he gets rid of it'); assert.equal(dark.r.throng.slain, 1);
});
test('whoever strikes one of them has the others against him, light or not', () => {
  const { w, h, r } = mole(14.4, 15), l = r.throng.all.filter(d => d.at === 300).slice(0, 2); r.throng.all.splice(0, r.throng.all.length, ...l); l[0].x = h.x + 34; l[1].x = h.x + 110; goes(w, () => ({}), 30); assert.ok(l.every(d => d.does === 'stands')); goes(w, i => ({ attack: i === 1 }), 30, () => r.throng.slain > 0); assert.equal(r.throng.slain, 1); assert.ok(l[1].wild > 0); goes(w, () => ({}), 260, () => l[1].does === 'holds'); assert.equal(l[1].does, 'holds');
});
test('a jailer\'s keys make them turn away from the light, and nobody falls out of the sky', () => {
  const { w, r } = mole(14.4, 15), a = w.person('jailer', 20 * CELL, 0, -1, 900); w.actors.push(a); w.land!.stands(a, 20 * CELL, 300); const n = w.actors.length; w.set(a, 'call'); goes(w, () => ({}), 120); assert.equal(w.actors.length, n); assert.ok(r.throng.all.some(d => d.wild > 0 && Math.abs(d.x - a.x) < 300));
});
test('the sea breathes: it goes away until its bottom lies bare, and then it runs over the road', () => {
  const { w, h, r } = mole(70, 19, 2); let low = 999, ran = 0; goes(w, () => { low = Math.min(low, r.breaker.level); if (r.breaker.part === 'runs') ran++; return {}; }, 900, () => r.breaker.came > 0 && r.breaker.part === 'falls'); assert.equal(low, TIDE.low); assert.ok(ran > 40); assert.equal(h.hp, h.max, 'on the planks he is safe');
  const o = mole(76, 15, 2); o.w.hot = 900; o.h.hp = o.h.max = 100; goes(o.w, () => ({}), 900, () => o.h.hp < 100); assert.ok(o.h.hp < 100); assert.equal(o.w.hot, 0, 'and his fire is gone');
});
test('over the bottom of the sea he has enough time between two waves', () => {
  let done = 0; for (const seed of [2, 3, 4]) { const w = new World('mole', { seed, wave: 2, gifts: [] }), p = player(seed, { skill: .8 }), r = w.stretch as unknown as Mole; for (let i = 0; i < 60 * 90 && r.far < 3; i++) { w.step(p(w)); w.beats = []; } if (r.far >= 3) done++; } assert.ok(done >= 2, `${done}`); assert.ok(BREATH.out > 180);
});
test('no wave comes for somebody who sits by the fire', () => { for (const f of HEARTHS) assert.ok(f.x * CELL < WAVES.to || f.x * CELL > WAVES.from, `${f.x}`); });
test('the light of the great lamp goes along the road, and in it nobody touches him', () => {
  const { w, h, r } = mole(155.4, 15, 5); assert.ok(r.beacon.on >= 0); goes(w, () => ({}), 700, () => r.beacon.spot !== null && r.beacon.spot < BEACON.from + 20); let far = 0; for (const d of r.throng.all) d.wild = 0; const x = h.x; goes(w, () => { const s = r.beacon.spot; if (s === null) return {}; far = Math.max(far, h.x - x); return s > h.x - 30 && h.x < 163 * CELL ? { x: s - h.x > 26 ? 1 : .5 } : {}; }, 90); assert.ok(far > 60); assert.equal(r.throng.holds, 0); assert.equal(h.hp, h.max);
});
test('the last wave comes after him, and whoever runs gets away', () => {
  let away = 0; for (const seed of [2, 3, 5]) { const w = new World('mole', { seed, wave: 6, gifts: [] }), p = player(seed, { skill: .8 }), r = w.stretch as unknown as Mole; let came = false; for (let i = 0; i < 60 * 60 && r.far < 7; i++) { w.step(p(w)); came ||= !!r.breaker.front?.great; w.beats = []; } if (r.far >= 7 && came) away++; } assert.ok(away >= 2, `${away}`);
  const { w, h, r } = mole(214, 15, 6); goes(w, () => ({}), 700, () => r.fell >= 0); assert.ok(r.fell >= 0, 'whoever stands still is taken'); goes(w, () => ({}), 200, () => r.fell < 0); assert.ok(h.hp > 0); assert.ok(Math.abs(h.x - BEGINS[6][0] * CELL) < 30, 'and begins again at the last stones'); assert.ok(CHASE.to > CHASE.from);
});
test('with the last lamp those he has left alone go home, and the way is free at once', () => {
  const { w, r } = mole((POSTS[6][0] - 24) / CELL, 22, 7); w.hot = 500; goes(w, i => ({ attack: i % 16 === 1 }), 60, () => r.ends >= 0); assert.ok(r.ends >= 0); goes(w, () => ({}), 60); assert.ok(!w.yard!.edge && r.opens > .1 && r.opens < 1); goes(w, () => ({}), 100); assert.ok(w.yard!.edge && r.opens === 1); assert.ok(r.throng.all.every(d => d.struck || d.does === 'home')); const n = goes(w, () => ({ x: 1 }), 400, () => w.beats.some(b => b.k === 'cleared')); assert.ok(n < 399);
});
test('everything on the road is where one can stand', () => {
  const { w } = mole(0, 15), l = w.land!; for (const [x, at] of POSTS) assert.equal(l.under(x, at + 2, 8), at); for (const f of HEARTHS) assert.equal(l.under(f.x * CELL, f.y * CELL + 2, 8), f.y * CELL); for (const b of BASKETS) assert.equal(l.under(b.x, b.y + 2, 8), b.y); for (const s of STARS) assert.ok(!l.stone(s.x, s.y), `${s.x / CELL}`); for (const [a, e, y] of ROADS) for (let x = a + 1; x < e - 1; x++) assert.ok(l.stone(x * CELL + 10, (y - 1) * CELL + 10) , `${x}`);
});
test('nothing on the road asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['mole', 'arches', 'lamps', 'beacon', 'breaker', 'throng']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of m.slice(1)) if (n) assert.ok(n in takes, `${f}: ${n}`);
});
