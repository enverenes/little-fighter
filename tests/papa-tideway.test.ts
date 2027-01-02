import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { RAFT } from '../src/papa/skiff';
import { ARENA, BEGINS, GATE, HEARTHS, HOUSE, LURE, OPENS, POSTS, SEA, SHORE, STARS, WINCH, type Tideway } from '../src/papa/tideway';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['chain'] as never[];
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };
/** Nobody else is there but the boy and the beast, and he stands on what is under that field. */
function alone(x: number, y: number, wave = 0) {
  const w = new World('tideway', { seed: 3, wave, gifts: GIFTS }), l = w.land!, h = w.hero, r = w.stretch as unknown as Tideway; w.step(REST); for (const a of [...w.actors]) if (a !== h && a.who !== 'angler' && a.who !== 'boy') w.actors.splice(w.actors.indexOf(a), 1); (r as unknown as { birds: { all: unknown[] } }).birds.all = [];
  l.stands(h, x * CELL, l.under(x * CELL, y * CELL + 1)); h.vy = 0; w.set(h, 'idle'); h.face = 1; return { w, l, h, r, s: r.skiff };
}
/** He stands on the raft, and that lies there. */
function aboard(x: number, wave = 0) { const q = alone(BEGINS[wave][0], BEGINS[wave][1], wave); q.s.lies(x * CELL); q.l.stands(q.h, x * CELL, q.s.slab.top); q.h.at = q.s.slab.top; goes(q.w, () => ({}), 3); return q; }
/** They are at the last lantern, and it has eyes. */
function hunted() { const q = aboard(LURE.x / CELL, 2); q.w.hero.hp = q.w.hero.max; goes(q.w, () => ({}), 900, () => q.r.part === 'fight'); assert.equal(q.r.part, 'fight'); return { ...q, b: q.r.beast }; }

test('whoever begins further on can go on from there', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('tideway', { seed: 2, wave: part, gifts: GIFTS }), r = w.stretch as unknown as Tideway; assert.ok(Math.abs(w.hero.at! - y * CELL) < 2, `part ${part} at ${w.hero.at}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.shut.gate, part > 1 ? 0 : 1); assert.ok(r.skiff.lo > x * CELL - 460 && r.skiff.lo < x * CELL + 460); }
  for (const q of HEARTHS) assert.equal(new World('tideway', { seed: 2, gifts: GIFTS }).land!.under(q.x * CELL, q.y * CELL + 1), q.y * CELL);
});
test('a player of middling skill gets from the quay to the iron shore', () => {
  let fires = 0; let won = 0; const how: string[] = []; for (const seed of [1, 3, 5, 8]) { const w = new World('tideway', { seed, wave: 0, intro: true, gifts: GIFTS }), p = player(seed, { skill: .9 }); let q = '', i = 0; for (; i < 60 * 330 && !q; i++) { w.step(p(w)); if (w.hero.hp < w.hero.max * .4 && w.hero.hp > 0) { w.hero.hp = w.hero.max; fires++; } for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') q = b.k; w.beats = []; } if (q === 'cleared') won++; how.push(`${seed}: ${q || 'stuck'} ${Math.round(i / 60)}s ${(w.hero.x / CELL).toFixed(0)},${((w.hero.at! + w.hero.y) / CELL).toFixed(0)} ${(w.stretch as unknown as Tideway).part}`); }
  assert.ok(won >= 1, how.join(' | ')); assert.ok(fires > 0, 'nobody gets through on one life by the way'); assert.ok(!how.some(q => q.includes('stuck')), how.join(' | '));
});
test('nothing drives the raft but his chain, and it lies still under the lantern he has thrown it at', () => {
  const { w, s, h } = aboard(28), x = s.mid; goes(w, () => ({}), 200); assert.ok(Math.abs(s.mid - x) < 6, 'it drifts by itself'); goes(w, i => ({ guard: true, jump: i === 6 }), 60, () => s.goal !== null); assert.ok(s.goal !== null, 'the chain holds nothing'); const goal = s.goal!;
  assert.ok(POSTS.some(([q]) => Math.abs(q * CELL - goal) < 1)); goes(w, () => ({}), 600, () => s.goal === null && Math.abs(s.v) < .1); assert.ok(Math.abs(s.mid - goal) < 30, `${s.mid} ${goal}`); assert.ok(s.bears(h), 'he has stayed behind');
});
test('from a landing he hauls it to himself', () => {
  const { w, s, h } = alone(122.4, 13, 1); s.lies(133 * CELL); const was = s.lo; goes(w, i => ({ guard: true, jump: i === 6 }), 60, () => s.goal !== null); assert.ok(s.goal !== null, 'he can\'t reach it'); goes(w, () => ({}), 600, () => s.goal === null && Math.abs(s.v) < .1); assert.ok(s.lo < was - 40 && s.lo < h.x + 60, `${was} ${s.lo} ${h.x}`);
});
test('the gate stops the raft, and goes down under water when the rope is cut', () => {
  const { w, s, r, l } = alone(WINCH.x / CELL - 1.4, 25, 1); assert.ok(l.slab('gate')!.on); s.lies(89 * CELL); s.hauls(122 * CELL); goes(w, () => ({}), 400); assert.ok(s.hi < GATE.x, 'it goes through iron'); goes(w, i => ({ attack: i === 0 }), 60, () => r.rope >= 0); assert.ok(r.rope >= 0, 'the rope holds'); goes(w, () => ({}), 900, () => r.shut.gate === 0); assert.equal(r.shut.gate, 0);
  s.hauls(122 * CELL); goes(w, () => ({}), 900, () => s.goal === null); assert.ok(s.mid > 118 * CELL, `${s.mid / CELL}`);
});
test('the house stands until what holds it is broken under water, and what it presses away lets the raft by', () => {
  const { w, r, l, s, h } = alone(122, 13, 1); r.shut.gate = 0; r.rope = 999; s.lies(125 * CELL); s.hauls(150 * CELL); goes(w, () => ({}), 300); assert.ok(s.hi < HOUSE.x + 2, 'it goes through the house');
  h.x = h.lx = HOUSE.prop.x - 46; h.at = 0; h.y = HOUSE.prop.y - 30; h.off = 99; goes(w, i => ({ attack: i > 20 && i % 40 === 0 }), 700, () => r.broken >= 0); assert.equal(r.blows, HOUSE.blows); assert.ok(!l.slab('prop')!.on); goes(w, () => { h.hp = 100; r.swim.air = 999; return {}; }, 400, () => r.broken === 999); assert.equal(r.broken, 999); s.hauls(150 * CELL); goes(w, () => { h.hp = 100; r.swim.air = 999; return {}; }, 700, () => s.goal === null); assert.ok(s.lo > HOUSE.x, `${s.lo / CELL}`);
});
test('the last lantern hangs quietly for a while, and then it has a face', () => {
  const { w, r } = aboard(LURE.x / CELL, 2); let quiet = 0; goes(w, () => { if (r.part === 'bait' && r.eyes === 0) quiet++; return {}; }, 900, () => r.part === 'fight'); assert.ok(quiet >= OPENS.eyes - 4, `${quiet}`); assert.equal(r.part, 'fight'); assert.ok(w.locked);
});
test('its breath draws raft and man, and neither ground nor walls hold the beast itself', () => {
  const { w, h, b, s } = hunted(); h.hp = 100; b.a.move = ''; b.a.x = s.hi + 60; b.a.y = 0; b.a.face = -1; b.end = 1; w.set(b.a, 'suck'); const x = h.x; goes(w, () => { h.hp = 100; return {}; }, 90, () => b.a.move !== 'suck'); assert.ok(h.x > x + 20, `${x} ${h.x}`); assert.ok(b.a.y <= 0, 'it hangs in the air');
});
test('the raft gets out of the place as little as he does while it hunts them', () => {
  const { w, h, s } = hunted(); for (const x of [-9e3, 9e3]) { goes(w, () => { h.hp = 100; s.goal = x; return { x: Math.sign(x) }; }, 500); assert.ok(s.lo >= ARENA.x0 && s.hi <= ARENA.x1, `${s.lo / CELL} ${s.hi / CELL}`); assert.ok(h.x > ARENA.x0 && h.x < ARENA.x1); }
});
test('it takes the ends of the raft, and what is left still carries them both', () => { const { s, h, l, w } = hunted(); s.tears(0); s.tears(1); goes(w, () => ({}), 2); assert.equal(Math.round(s.hi - s.lo), RAFT.wide - 2 * RAFT.end); h.x = s.mid; h.y = 0; assert.equal(l.under(s.mid, s.slab.top + 1), s.slab.top); });
test('when it has nothing left the boy takes its light, and what is left of the raft brings them to the shore', () => {
  const { w, r, h, b, s } = hunted(); b.a.move = ''; b.a.y = 0; b.a.x = s.hi + 60; w.set(b.a, 'gasp'); b.a.hp = 0; b.wear(w, b.a, 40); goes(w, () => { h.hp = 100; return {}; }, 900, () => r.carries);
  assert.equal(r.part, 'over'); assert.ok(r.carries, `${b.a.move} ${b.a.hp}`); let done = false; goes(w, () => { h.hp = 100; if (s.bears(h) && h.x < s.mid - 8) return { x: 1 }; return s.hi > SHORE - 40 && Math.abs(s.v) < .4 ? { x: 1, jump: h.y > 0 || h.x > s.hi - 26 } : s.bears(h) || h.at! + h.y > SEA + 4 ? {} : { x: Math.sign(s.mid - h.x), z: -1, jump: true }; }, 2600, () => done ||= w.beats.some(q => q.k === 'cleared')); assert.ok(done || w.over, `${h.x / CELL} ${s.hi / CELL}`);
});
test('what lies about can be reached', () => { const { l } = alone(-9, 12); for (const q of STARS) assert.ok(l.clear(q.x, q.y, q.x - 50, q.y) || l.clear(q.x, q.y, q.x + 50, q.y), `${q.x / CELL}`); });
test('whoever is thrown into the water gets hold of himself again', () => { const { w, h, r } = aboard(28); h.x = r.skiff.hi + 60; h.at = SEA; h.y = 40; w.set(h, 'thrown'); goes(w, () => ({}), 200); assert.ok(!/thrown|floor/.test(h.move), h.move); assert.ok(r.swim.on); });
test('every sound in there is in the list, and every picture of it is there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>, box = JSON.parse(readFileSync('public/papa/art/tideway.json', 'utf8')) as Record<string, number[]>;
  for (const f of ['tideway', 'skiff', 'gullet', 'swim']) for (const [, name] of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\('(\w+)'/g)) assert.ok(takes[name] !== undefined, name); const look = readFileSync('src/papa/awash.ts', 'utf8'); for (const [, name] of look.matchAll(/(?:box|put|has)\((?:c, )?'(\w+)'/g)) assert.ok(box[name], name);
});
