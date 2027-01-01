import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { PARTS } from '../src/papa/bonds';
import { BEGINS, HANGS, PASSES, STANDS, type Pit } from '../src/papa/pit';
import { placeAt, pointOf } from '../src/papa/stretches';
import { CELL } from '../src/papa/land';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), begin = (wave = 0) => { const w = new World('pit', { seed: 3, wave, intro: !wave, gifts: [] }); return { w, h: w.hero, r: w.stretch as unknown as Pit }; };
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };

test('the story begins in the chain', () => { assert.equal(placeAt('chain'), 'pit'); assert.equal(pointOf('pit'), 'chain'); assert.equal(pointOf('pit', 2), 'chain'); });
test('he hangs still and nothing but pulling does anything', () => {
  const { w, h, r } = begin(); goes(w, i => ({ x: i % 40 < 20 ? 1 : -1, z: 1, rage: i % 9 === 0, swap: i % 7 === 0 }), 400); assert.equal(h.move, 'shackled'); assert.equal(h.x, HANGS.x); assert.equal(h.at, HANGS.at); assert.equal(r.pulled, 0); assert.ok(r.broke < 0); assert.ok(!r.swims); assert.equal(h.hp, h.max);
});
test('whoever lets go is drawn back, whoever holds on breaks it, and under him is only water', () => {
  const { w, h, r } = begin(); goes(w, () => ({ attack: true }), 60); const k = r.pulled; assert.ok(k > .4 && k < 1); assert.equal(h.move, 'tears'); assert.ok(h.step > 2 && h.step < PARTS.breaks); goes(w, () => ({}), 30); assert.ok(r.pulled < k); goes(w, () => ({}), 200); assert.equal(h.move, 'shackled');
  const n = goes(w, () => ({ attack: true }), 300, () => r.broke >= 0); assert.ok(n > 80 && n < 200, String(n)); goes(w, () => ({}), 200, () => r.swims); assert.ok(r.swims); assert.ok(h.at! + h.y < STANDS.open);
});
test('he has nothing to strike with, neither on his feet nor in the water', () => {
  const { w, h, r } = begin(2); goes(w, i => ({ attack: i % 20 === 5, guard: i % 20 === 12, rage: i % 31 === 0 }), 400); assert.ok(/^(idle|wake|land)$/.test(h.move), h.move); assert.ok(r.unarmed);
  const a = begin(1); goes(a.w, () => ({ x: 1 }), 300, () => a.r.swims); const seen = new Set<string>(); goes(a.w, i => { seen.add(a.h.move); return { attack: i % 20 === 5, z: 1 }; }, 200); assert.ok(!seen.has('scythe')); goes(a.w, i => { seen.add(a.h.move); return { guard: i % 40 === 5, z: 1 }; }, 80); assert.ok(seen.has('kicks'));
});
test('whoever begins further on stands there, and his chain is broken', () => { for (const wave of [1, 2]) { const { w, h, r } = begin(wave), [x, y] = BEGINS[wave]; assert.equal(h.at, y * CELL); assert.equal(h.x, x * CELL); assert.ok(!w.land!.blocked(h.x, h.at!)); assert.ok(r.broke > 0); } });
test('it goes past once and takes nothing from him', () => {
  const { w, h, r } = begin(1); const l = w.land!; h.x = h.lx = 60 * CELL; h.at = l.under(h.x, 18 * CELL); h.y = 18 * CELL - h.at; goes(w, () => ({}), 3, () => !!r.beast); assert.ok(r.beast); const hp = h.hp, n = goes(w, () => { r.swim.air = 100; return {}; }, 2000, () => !r.beast); assert.ok(n < (PASSES.to - PASSES.from) / PASSES.v + 5); assert.equal(h.hp, hp); goes(w, () => { r.swim.air = 100; return {}; }, 60); assert.ok(!r.beast);
});
for (const seed of [3, 4, 5]) test(`a player of middling skill finds his way out to the sea (${seed})`, () => {
  const w = new World('pit', { seed, intro: true, gifts: [] }), p = player(seed, { skill: .85 }); let how = '', i = 0; for (; i < 60 * 240 && !how; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') how = b.k; w.beats = []; } assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)},${((w.hero.at! + w.hero.y) / CELL).toFixed(1)} ${w.hero.move} air ${(w.stretch as unknown as Pit).swim.air | 0}`); console.log(seed, (i / 60).toFixed(0), 's');
});
