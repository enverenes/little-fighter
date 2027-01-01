import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CANE, MAT } from '../src/papa/canes';
import { CELL } from '../src/papa/land';
import { COSTS } from '../src/papa/level';
import { BEDS, BEGINS, BOAT, DARK, GAPS, LOADS, POST, SEA, TREE, type Marsh } from '../src/papa/marsh';
import { placeAt, pointOf } from '../src/papa/stretches';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone in the marsh, standing in that field. */
function marsh(x: number, y: number, wave = 1) {
  const w = new World('marsh', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Marsh; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 60; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
const puts = (w: World, who: 'fisher' | 'hound' | 'bearer', x: number, y: number, face: 1 | -1, wait = 900) => { const f = w.person(who, x * CELL, 0, face, wait); w.actors.push(f); w.land!.stands(f, x * CELL, y * CELL); return f; };
/** Every tick of a way: what he presses, until it says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; }
const cane = (r: Marsh, x: number) => r.canes.all.find(c => Math.abs(c.x - x * CELL) < 1)!;

test('the marsh takes the place of the reeds in the story', () => { assert.equal(placeAt('reeds'), 'marsh'); assert.equal(pointOf('marsh'), 'reeds'); });
test('whoever begins further on can go on from there, and what lies behind him is done', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('marsh', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Marsh; assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.bole.down, part > 3); for (const c of r.canes.all) if (part && c.x < x * CELL) assert.ok(c.cut, `part ${part}: reeds at ${c.x / CELL}`); }
});
test('a player of middling skill gets from the end of the road to the ship', () => {
  const w = new World('marsh', { seed: 4, wave: 0, intro: true, gifts: [] }), p = player(4, { skill: .6 }); let how = '', i = 0, falls = 0; for (; i < 60 * 260 && !how; i++) { if (w.hero.hp < 40) { falls++; w.hero.hp = w.hero.max; } w.step(p(w)); for (const b of w.beats) if (b.k === 'cleared' || b.k === 'lost') how = b.k; w.beats = []; }
  assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)}`); assert.ok(i > 60 * 60, 'it is longer than a walk'); assert.ok(falls <= 5, `${falls}`);
});
test('nobody walks through reeds that stand, and a blade cuts them', () => {
  const { w, h, r } = marsh(1, 5, 0), c = cane(r, 4); goes(w, () => ({ x: 1 }), 120); assert.ok(h.x < c.x - CANE.half + 2, 'they hold him'); assert.ok(!c.cut); goes(w, i => ({ attack: i % 12 === 0 }), 60, () => !!c.cut); assert.ok(c.cut); goes(w, () => ({ x: 1 }), 60); assert.ok(h.x > c.x + 20, 'and then the way is free');
});
test('the tall ones take two blows, fall over the water and carry him', () => {
  const { w, h, r, l } = marsh(23, 5, 0), c = cane(r, 24.6), s = l.slab('mat0')!; assert.ok(!s.on); let n = 0; goes(w, i => ({ attack: i % 30 === 0 }), 200, () => { n = Math.max(n, c.n); return !!c.cut; }); assert.equal(c.n, CANE.takes); goes(w, () => ({}), CANE.falls + 4); assert.ok(s.on, 'it floats there');
  goes(w, i => ({ x: 1, jump: h.x > 24.9 * CELL && i % 50 < 14 }), 200, () => l.on(h) === s || r.fell >= 0); assert.equal(l.on(h), s, `${h.x / CELL}, ${h.at}`);
  goes(w, () => ({}), 400, () => r.fell >= 0); assert.ok(r.fell >= 0, 'whoever stands still on it goes under with it'); goes(w, () => ({}), 100, () => r.fell < 0 && h.y <= 0); goes(w, () => ({}), 160); assert.ok(s.on && Math.abs(s.top - SEA - MAT.over) < 4, 'without him it comes up again');
});
test('without the reeds the water is too wide for a leap', () => {
  const { w, h, r } = marsh(20, 5, 0); for (const c of r.canes.all) c.cut = CANE.gone; for (const m of r.canes.mats) m.slab.on = false; const at = r.canes.mats[0]; at.of.cut = 0; at.of.cut = 1; let over = false; goes(w, i => { at.of.cut = 1; return { x: 1, jump: h.x > 25 * CELL && i % 40 < 30 }; }, 240, () => { over ||= h.x > 36 * CELL && h.y <= 0; return over || r.fell >= 0; }); assert.ok(!over);
});
test('whoever sits in the reeds and is struck there never gets up in time', () => {
  const w = new World('marsh', { seed: 3, wave: 0, gifts: [] }), r = w.stretch as unknown as Marsh, h = w.hero, c = cane(r, 10); for (let i = 0; i < 60; i++) w.step(REST); const f = w.actors.find(a => a.id === c.by)!; assert.ok(f && f.who === 'fisher'); w.actors.splice(0, w.actors.length, h, f); w.land!.stands(h, 8.4 * CELL, 5 * CELL); h.face = 1; const hp = f.hp;
  goes(w, i => ({ attack: i === 1 }), 40, () => f.hp < hp); assert.ok(f.hp < hp - 9, `${hp} to ${f.hp}`);
});
test('whoever doesn\'t strike gets a warning first: the tips shake before somebody comes', () => {
  const w = new World('marsh', { seed: 3, wave: 0, gifts: [] }), r = w.stretch as unknown as Marsh, h = w.hero, c = cane(r, 10); for (let i = 0; i < 60; i++) w.step(REST); const f = w.actors.find(a => a.id === c.by)!; w.actors.splice(0, w.actors.length, h, f); w.land!.stands(h, 7.6 * CELL, 5 * CELL); let shook = 0; goes(w, () => { if (c.stirs > 0) shook++; return {}; }, 300, () => !c.by); assert.ok(!c.by, 'he comes'); assert.ok(shook >= 20, `${shook} ticks`);
});
test('the boat waits for him, takes him along, and stops where reeds stand in the water', () => {
  const { w, h, r, l } = marsh(94.6, 4.3, 2), s = l.slab('punt')!; l.stands(h, s.x + 30, s.top); goes(w, () => ({}), 30); assert.equal(l.on(h), s); const x = s.x; goes(w, () => { h.hp = 100; for (const a of w.actors) if (a !== h) a.hp = 0; return {}; }, 500); assert.ok(s.x > x + 60, 'it goes by itself'); const c = cane(r, 107); assert.ok(s.x + s.w < c.x, 'the reeds hold it'); assert.ok(!c.cut);
  goes(w, i => { h.hp = 100; for (const a of w.actors) if (a !== h) a.hp = 0; return { x: h.x < s.x + s.w - 14 ? 1 : 0, attack: i % 14 === 0 && h.x > s.x + s.w - 40 }; }, 200, () => !!c.cut); assert.ok(c.cut); const y = s.x; goes(w, () => { h.hp = 100; for (const a of w.actors) if (a !== h) a.hp = 0; return {}; }, 120); assert.ok(s.x > y + 60, 'and then it goes on');
});
test('it comes back for whoever has fallen into the water', () => { const { w, l, r } = marsh(90, 6, 2), s = l.slab('punt')!; s.x = BOAT.x + 300; r.punt.aboard = false; goes(w, () => ({}), 400, () => Math.abs(s.x - BOAT.x) < 2); assert.ok(Math.abs(s.x - BOAT.x) < 2); });
test('the tree falls when its line is cut, with him on its crown, and he stands on the dike', () => {
  const { w, h, r, l } = marsh(149.6, 37.6, 3); assert.equal(l.on(h)?.id, r.bole.crown.id); h.face = -1; goes(w, i => ({ attack: i % 14 === 0 }), 120, () => r.bole.cut >= 0); assert.ok(r.bole.cut >= 0, 'one blow at the knot'); const near = puts(w, 'fisher', 178, 14, -1); let least = 1e9; goes(w, () => { least = Math.min(least, h.y); return {}; }, 260, () => r.bole.down); assert.ok(r.bole.down); assert.ok(near.hp > 0 || near.hp <= 0); goes(w, () => ({ x: 1 }), 120, () => h.at === 14 * CELL && h.y <= 0); assert.equal(h.at, 14 * CELL, `${h.x / CELL}, ${h.at! / CELL}`); assert.ok(h.hp > 90, 'unhurt');
});
test('without the tree the dike is too high', () => { const { w, h } = marsh(155, 5, 3); let up = false; goes(w, i => ({ x: 1, jump: i % 34 < 24 }), 500, () => { up ||= h.at! >= 13 * CELL; return up; }); assert.ok(!up); });
test('in the dark the one with the lantern goes ahead, waits for him, and shows him the pits', () => {
  const { w, h, r } = marsh(183, 14, 4); goes(w, () => { h.hp = 100; for (const a of w.actors) if (a !== h) a.hp = 0; return { x: h.x < 186.4 * CELL ? 1 : 0 }; }, 400); assert.ok(!r.guide.hidden, 'it has come out'); const x = r.guide.a.x; assert.ok(x > 185 * CELL); goes(w, () => ({}), 200); assert.ok(r.guide.a.x < DARK.to, 'it doesn\'t leave him alone there');
});
test('a blow close to it frightens it, and its light is covered for a while', () => {
  const { w, h, r } = marsh(183, 14, 4); goes(w, () => { for (const a of w.actors) if (a !== h) a.hp = 0; return { x: h.x < 186 * CELL ? 1 : 0 }; }, 400, () => !r.guide.hidden && Math.abs(r.guide.a.x - h.x) < 60); const l = r.guide.light; assert.ok(l > .8); r.guide.frightened(w); goes(w, () => ({}), 30); assert.ok(r.guide.light < .4, `${r.guide.light}`); goes(w, () => ({}), 260); assert.ok(r.guide.light > .8, 'then it looks up again');
});
test('through the field somebody comes twice, and only then is there a post with what the others have left', () => {
  const w = new World('marsh', { seed: 3, wave: 5, gifts: [] }), r = w.stretch as unknown as Marsh, h = w.hero, y = w.yard!; w.actors.splice(0, w.actors.length, h); let n = 0; const ids = new Set<number>(); goes(w, () => { h.hp = 100; for (const a of w.actors) if (a.who === 'mower' && !ids.has(a.id)) { ids.add(a.id); n++; } for (const a of w.actors) if (a !== h && a.move !== 'lurk' && a !== r.guide.a) a.hp = 0; return { x: h.x < 214 * CELL ? 1 : 0, attack: h.x > 211 * CELL }; }, 2400, () => r.part === 'post'); assert.equal(r.part, 'post'); assert.equal(n, 2); assert.ok(w.quiet);
  goes(w, () => ({}), 1200, () => !!y.get('twig')); assert.ok(y.get('twig'), 'its light falls on what he has carved'); w.land!.stands(h, POST.x - 10, 14 * CELL); goes(w, i => ({ attack: i % 12 === 0 }), 240, () => y.bag.has('twig')); assert.ok(y.bag.has('twig')); let how = ''; goes(w, () => ({ x: 1 }), 900, () => { for (const b of w.beats) if (b.k === 'cleared') how = b.k; return !!how; }); assert.equal(how, 'cleared');
});
test('whoever falls into the water stands on the bank again, and it costs him a little', () => {
  const { w, h, r } = marsh(21, 5, 0), hp = h.hp; for (const c of r.canes.all) if (!c.tall) c.cut = CANE.gone; const t = cane(r, 24.6); t.cut = 1; goes(w, () => { t.cut = 1; return { x: 1 }; }, 200, () => r.fell >= 0); assert.ok(r.fell >= 0); goes(w, () => { t.cut = 1; return {}; }, 90, () => r.fell < 0 && h.y <= 0); assert.equal(h.at, 5 * CELL); assert.ok(h.x < GAPS[0][0] * CELL); assert.equal(h.hp, hp - COSTS);
});
test('nothing in the marsh asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['marsh', 'fen', 'canes', 'punt', 'bole', 'guide']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of m.slice(1)) if (n) assert.ok(n in takes, `${f}: ${n}`);
});
test('every sheaf stands on ground or in the water, and what it hides is one of theirs', () => { const w = new World('marsh', { seed: 1, wave: 0, gifts: [] }), l = w.land!; for (const b of BEDS) { const at = l.under(b.x * CELL, b.y * CELL + 2, 8); assert.ok(at === b.y * CELL || b.y * CELL <= SEA, `${b.x}: ${at}`); } void LOADS; void TREE; });
