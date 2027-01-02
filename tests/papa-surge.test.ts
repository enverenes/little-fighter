import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import type { Belfry } from '../src/papa/belfry';
import { COSTS, DARK } from '../src/papa/level';
import { CELL } from '../src/papa/land';
import { GRASP, SURGE } from '../src/papa/surge';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone on that floor of the tower, half way up, and the sea has shown itself. */
function above(x = 135, y = 54, hard = 0) {
  const w = new World('belfry', { seed: 3, wave: 3, gifts: ['bell', 'chain', 'ember', 'storm'], hard }), l = w.land!, h = w.hero, r = w.stretch as unknown as Belfry; w.actors.splice(0, w.actors.length, h); for (let i = 0; i < 60; i++) w.step(REST);
  l.stands(h, x * CELL, y * CELL); l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); r.surge.was(h.at!); w.beats = []; return { w, l, h, r, s: r.surge };
}
/** It has him. */
function caught(hard = 0) { const t = above(135, 54, hard); (t.s as unknown as { next: number }).next = 1; t.s.level = t.h.at! - 70; let warned = 0; for (let i = 0; i < 400 && !t.h.taken; i++) { t.w.step(REST); if (t.s.hand.s === 'gathers' || t.s.hand.s === 'shoots') warned++; } assert.ok(t.h.taken, `it has him: ${t.s.hand.s}`); return { ...t, warned }; }

test('it only begins half way up, and first it is heard', () => {
  const t = above(); t.s.t = -1; t.s.seen = false; t.l.stands(t.h, 125 * CELL, 30 * CELL); for (let i = 0; i < 90; i++) t.w.step(REST); assert.equal(t.s.t, -1, 'nothing further down'); t.l.stands(t.h, 135 * CELL, 54 * CELL); t.w.step(REST); assert.equal(t.s.t, 0);
  for (let i = 0; i < SURGE.roars - 2; i++) t.w.step(REST); assert.equal(t.s.at(t.h.x, 60), 60, 'and still no water');
});
test('close under him it is slower than he climbs, and it never leaves him alone', () => {
  for (const hard of [0, 1, 2]) { const t = above(135, 54, hard); t.s.level = t.h.at! - 110; for (let i = 0; i < 130; i++) t.w.step(REST); const from = t.s.level; let fast = 0; for (let i = 0; i < 40; i++) { t.w.step(REST); fast = Math.max(fast, t.s.speed); } assert.ok(t.s.level > from, 'it comes'); assert.ok(fast < 1.1, `${fast}`); }
});
test('its fingers show long before it shuts, longer for whoever is new to it', () => { for (const hard of [0, 1, 2]) { const { warned } = caught(hard); assert.ok(warned >= GRASP.gathers[hard] && warned >= 52, `${hard}: ${warned}`); } });
test('it takes him down through the planks, under the water, and he stands where he last stood', () => {
  const { w, h, s, r } = caught(), hp = h.hp; let i = 0; for (; i < 200 && r.fell < 0; i++) { w.step(REST); assert.ok(h.taken, `it holds him, tick ${i}`); } assert.ok(i >= 60 && i < 130, `${i} ticks to tear at it`); for (let k = 0; k < DARK.in + DARK.out + 30; k++) w.step(REST);
  assert.equal(h.taken, undefined); assert.ok(!/^(clutched|dying)$/.test(h.move), h.move); assert.ok(h.hp <= hp - COSTS + 2 && h.hp > 0, `${h.hp}`); assert.ok(s.level < h.at! - 60, 'and the sea has fallen back'); assert.equal(h.y, 0);
});
test('his blade gets him out of it, blow by blow, and he goes up as it opens', () => {
  for (const hard of [0, 1, 2]) { const { w, h, s, r } = caught(hard); let blows = 0, high = 0; for (let i = 0; i < 90 && h.taken; i++) { const a = i > 24 && i % 9 === 0; if (a) blows++; w.step(press({ attack: a })); } assert.equal(h.taken, undefined, 'it lets go'); assert.equal(r.fell, -1); assert.ok(Math.abs(blows - GRASP.tugs[hard]) <= 1, `${blows}`); assert.equal(s.hand.s, 'struck'); assert.equal(h.move, 'rise');
    const from = h.at! + h.y; for (let i = 0; i < 40; i++) { w.step(REST); high = Math.max(high, h.at! + h.y); } assert.ok(high > from + 40, `${high - from}`); assert.ok(!/^clutched$/.test(h.move)); const sea = s.level; for (let i = 0; i < 40; i++) w.step(REST); assert.ok(s.level <= sea + 1, 'and the sea with it'); }
});
test('a full bar gets him out of it as well', () => { const { w, h } = caught(); w.rage = 100; w.step(press({ rage: true })); w.step(REST); assert.equal(h.taken, undefined); assert.ok(w.great, 'a great blow'); });
test('his blade drives it away before it shuts', () => {
  const t = above(), h = t.h; (t.s as unknown as { next: number }).next = 1; t.s.level = h.at! - 70; for (let i = 0; i < 300 && t.s.hand.s !== 'gathers'; i++) t.w.step(REST); for (let i = 0; i < 200 && t.s.hand.s !== 'struck' && !h.taken; i++) t.w.step(press({ attack: i % 16 === 0 })); assert.equal(t.s.hand.s, 'struck'); assert.equal(h.taken, undefined);
});
test('whoever goes on doesn’t meet it: it shuts where he was', () => {
  const t = above(), h = t.h; (t.s as unknown as { next: number }).next = 1; t.s.level = h.at! - 70; for (let i = 0; i < 300 && t.s.hand.s !== 'shoots'; i++) t.w.step(REST); h.x = h.lx = t.s.hand.x + GRASP.near + 14; for (let i = 0; i < 30; i++) t.w.step(REST); assert.equal(h.taken, undefined); assert.match(t.s.hand.s, /^(shut|sinks)$/);
});
