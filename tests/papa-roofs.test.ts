import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { air } from '../src/papa/bounds';
import { CELL } from '../src/papa/land';
import { COSTS } from '../src/papa/level';
import { BEGINS, CARGO, DOOR, HIS, LOADS, STACK, type Roofs } from '../src/papa/roofs';
import { placeAt, pointOf } from '../src/papa/stretches';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone in the village, standing in that field, with nothing yet but his sword. */
function village(x: number, y: number, wave = 1) {
  const w = new World('roofs', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Roofs; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 60; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
/** Somebody of theirs, standing there. */
const puts = (w: World, who: 'fisher' | 'hound' | 'bearer' | 'jailer', x: number, y: number, face: 1 | -1, wait = 900) => { const f = w.person(who, x * CELL, 0, face, wait); w.actors.push(f); w.land!.stands(f, x * CELL, y * CELL); return f; };
/** Every tick of a way: what he presses, until he says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; }

test('the story begins there: out of the chain he comes into the village as it is now, and on from there into the reeds', () => {
  assert.equal(placeAt('village'), 'roofs'); assert.equal(pointOf('roofs'), 'village');
});
test('whoever begins further on can go on from there', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('roofs', { seed: 2, wave: part, gifts: [] }); assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); const r = w.stretch as unknown as Roofs; assert.equal(r.stack.down, part > 2); assert.equal(r.cargo.down >= 0, part > 1); }
});
test('a player of middling skill gets from the water to the top of the hill, and none falls into the sea for ever', () => {
  const w = new World('roofs', { seed: 2, wave: 0, intro: true, gifts: [] }), p = player(2, { skill: .6 }); let how = '', i = 0; const seen = new Set<string>(); for (; i < 60 * 200 && !how; i++) { w.step(p(w)); for (const b of w.beats) { if (b.k === 'cleared' || b.k === 'lost') how = b.k; if (b.k === 'homed') seen.add('homed ' + b.is); if (b.k === 'seen') seen.add(b.pic); } w.beats = []; }
  assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)}`); assert.ok(i > 60 * 50, 'it is longer than a walk'); assert.ok(seen.has('raid'), 'her shawl brings that night back');
});
test('he is seen in the water as well, left of where the plan begins to count', () => {
  const { l } = village(-8, 2), r: number[][] = [], c = { save() {}, beginPath() {}, clip() {}, rect: (...q: number[]) => r.push(q) } as unknown as CanvasRenderingContext2D, x = -8 * CELL; const cut = air(c, l, -14 * CELL, 262, x, 2 * CELL, 2 * CELL, '');
  if (cut) assert.ok(r.some(([a, b, w, h]) => x >= a - 14 * CELL && w > 0 && h > 0 && b < 262), JSON.stringify(r));
});
test('whoever falls into the sea comes out where he last stood firmly, and it costs him a little', () => {
  const { w, h, r } = village(12, 5), hp = h.hp; goes(w, () => ({ x: h.x < 14.7 * CELL ? 1 : 0 }), 200, () => r.fell >= 0); assert.ok(r.fell >= 0, 'he is in the water'); goes(w, () => ({}), 90, () => r.fell < 0 && h.y <= 0); assert.equal(h.at, 5 * CELL); assert.ok(h.x < 14 * CELL); assert.equal(h.hp, hp - COSTS);
});
test('the net full of barrels comes down on whoever stands under it, and on nobody else', () => {
  const { w, h, r, l } = village(79.4, 23), under = puts(w, 'fisher', 79.4, 10, -1), beside = puts(w, 'fisher', 75, 10, -1), all = [under.hp, beside.hp]; assert.ok(!l.slab('cargo')!.on); h.x = CARGO.x - 24;
  goes(w, i => ({ attack: i % 10 === 0 }), 60, () => r.cargo.cut >= 0); assert.ok(r.cargo.cut >= 0, 'one blow at its knot'); goes(w, () => ({}), 80, () => r.cargo.down >= 0); assert.ok(r.cargo.down >= 0); assert.ok(under.hp <= all[0] - Math.min(all[0], CARGO.dmg) + 1, `${all[0]} to ${under.hp}`); assert.equal(beside.hp, all[1]); assert.ok(l.slab('cargo')!.on, 'and then one can stand on it');
});
test('the chimney falls after three blows, and lies there as a bridge', () => {
  const { w, h, r, l } = village(100.4, 10); assert.ok(l.slab('stack')!.on && !l.slab('bridge')!.on); goes(w, i => ({ attack: i % 9 === 0 }), 400, () => r.stack.t >= 0); assert.equal(r.stack.n, STACK.takes); goes(w, () => ({}), 120, () => r.stack.down); assert.ok(r.stack.down && l.slab('bridge')!.on);
  goes(w, i => ({ x: 1, jump: i % 50 < 20 }), 500, () => h.x > 122 * CELL); assert.ok(h.x > 122 * CELL && h.at === 10 * CELL, `${h.x / CELL}, ${h.at! / CELL}`); assert.ok(r.fell < 0, 'with dry feet');
});
test('without it the water in the square is too wide for a leap', () => {
  const { w, h, r } = village(98, 10); r.stack.n = 0; let over = false; goes(w, i => ({ x: 1, jump: h.x > 100 * CELL && i % 40 < 30 }), 400, () => { over ||= h.x > 121 * CELL && h.at === 10 * CELL && h.y <= 0; return over || r.fell >= 0; }); assert.ok(!over);
});
test('one of them only wants to go home: he touches nobody, and at his door the sea runs off him', () => {
  const { w, h, r } = village(100, 10); goes(w, () => ({}), 40, () => !!r.home.a); const a = r.home.a!; assert.ok(a, 'he comes up over there'); w.land!.stands(h, 137 * CELL, 10 * CELL); const hp = h.hp; let homed = false; for (let i = 0; i < 900 && r.home.part !== 'over'; i++) { w.beats = []; w.step(REST); homed ||= w.beats.some(b => b.k === 'homed' && b.is); }
  assert.ok(homed); assert.equal(h.hp, hp, 'he went past him'); assert.ok(Math.abs(a.x - DOOR.at) < 1); assert.equal(a.move, 'homes');
});
test('whoever strikes him down is told so, and the way goes on', () => {
  const { w, r } = village(100, 10); goes(w, () => ({}), 40, () => !!r.home.a); r.home.a!.hp = 0; let is: boolean | null = null; for (let i = 0; i < 30 && is === null; i++) { w.beats = []; w.step(REST); for (const b of w.beats) if (b.k === 'homed') is = b.is; } assert.equal(is, false); assert.equal(r.home.part, 'over');
});
test('on the hill first it is quiet, then there is her shawl, then the grave, and only then a way on', () => {
  const w = new World('roofs', { seed: 3, wave: 4, gifts: [] }), h = w.hero, y = w.yard!, f = w.actors.find(q => q.who === 'fisher' && q.at === HIS.top)!; w.actors.splice(0, w.actors.length, h, f); f.wait = 9999; goes(w, () => { h.hp = 100; return {}; }, 60); assert.ok(!w.scene && !w.quiet, 'as long as one of them is left nothing begins'); f.hp = 0; w.set(f, 'dying'); goes(w, () => ({}), 200, () => !!w.quiet); assert.ok(w.quiet);
  goes(w, () => ({}), 2000, () => !w.scene); assert.ok(!y.edge); w.land!.stands(h, HIS.shawl, HIS.top); goes(w, i => ({ attack: i % 12 === 0 }), 200, () => y.bag.has('shawl')); assert.ok(y.bag.has('shawl')); assert.ok(!y.edge);
});
test('every load can be reached from where he waits for it', () => {
  for (const [i, x, y, to] of [[0, 35.3, 5, 8], [1, 167.4, 29, 27]] as const) { const { w, h, l } = village(x, y); let up = false; goes(w, () => { const s = l.slab('load' + i)!, near = s.x + s.w / 2 < LOADS[i].x - 9; up ||= near && h.y <= 0 && h.at === y * CELL; return { x: up ? 1 : 0, jump: up }; }, 700, () => h.y <= 0 && h.at! > y * CELL - 60 && !!l.slabs.find(s => s.id === 'load' + i && Math.abs(s.top - h.at!) < 6 && h.x > s.x - 9 && h.x < s.x + s.w + 9)); assert.ok(Math.abs(h.at! - to * CELL) < 20, `load ${i}: ${h.x / CELL}, ${h.at! / CELL}`); }
});
test('nothing in the village asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['roofs', 'eaves', 'level', 'scape', 'slash']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/(?:cue\(|k: 'cue', name: )'(\w+)'/g)) assert.ok(m[1] in takes, `${f}: ${m[1]}`);
});
test('nobody who lives there walks over an edge by himself', () => {
  const w = new World('roofs', { seed: 9, wave: 1, gifts: [] }), at = new Map(w.actors.map(a => [a.id, a.at])); for (let i = 0; i < 900; i++) { w.hero.hp = 100; w.step(REST); } for (const a of w.actors) if (a !== w.hero && a.hp > 0 && a.x > 800) assert.equal(a.at, at.get(a.id), `${a.who} from ${at.get(a.id)! / CELL} to ${a.at! / CELL}`);
});
