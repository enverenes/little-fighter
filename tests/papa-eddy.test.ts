import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { LAMP, LEVER, type Belfry } from '../src/papa/belfry';
import { GIFTS } from '../src/papa/save';
import { MOVES } from '../src/papa/moves';
import type { Trove } from '../src/papa/trove';
import { readFileSync } from 'node:fs';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He stands on the roof before the crane. Somebody is there, far off, or nothing he does counts. */
function roof(gifts: readonly string[] = ['eddy'], x = 156 * CELL, at = 29 * CELL) { const w = new World('roofs', { seed: 4, wave: 3, gifts, back: true }), h = w.hero; w.actors.splice(0, w.actors.length, h); w.land!.stands(h, x, w.land!.under(x, at, 8)); w.set(h, 'idle'); for (let i = 0; i < 20; i++) w.step(REST); return { w, h }; }
/** A leap, and the key once more at each of these ticks: how high he gets, and how often he leapt. */
function leaps(w: World, at: readonly number[], more: Partial<Pad> = {}) { const h = w.hero, from = h.at!; let top = 0, n = 0; const said: string[] = [], moves: string[] = []; for (let i = 0; i < 150; i++) { w.beats = []; w.step(press({ ...more, jump: i < 8 || at.some(t => i >= t && i < t + 8) })); for (const b of w.beats) if (b.k === 'lent') said.push(b.what); top = Math.max(top, h.at! + h.y - from); if (h.move !== moves.at(-1)) moves.push(h.move); if (i > 4 && h.y <= 0) { n = i; break; } } return { top, n, said, moves }; }

test('with it he leaps once more out of the air, and nobody without it', () => {
  const once = leaps(roof([]).w, [16]), twice = leaps(roof().w, [16]); assert.ok(once.top > 60 && once.top < 100, String(once.top)); assert.ok(twice.top > once.top + 45, `${once.top} ${twice.top}`); assert.deepEqual(twice.said, ['hoop']); assert.ok(twice.moves.includes('eddy')); assert.ok(twice.moves.includes('drop'), twice.moves.join());
});
test('only once, until he has stood somewhere', () => {
  const { w } = roof(), a = leaps(w, [16, 34, 52]); assert.deepEqual(a.said, ['hoop']); for (let i = 0; i < 20; i++) w.step(REST); assert.deepEqual(leaps(w, [20]).said, ['hoop']);
});
test('just before the ground the key is for the next leap from there, and with the blade held up it is for the chain', () => {
  const { w, h } = roof(); const t = leaps(roof([]).w, []).n; let low = 0; for (let i = 0; i < t + 12; i++) { w.beats = []; w.step(press({ jump: i < 8 || i >= t - 2 && i < t + 7 })); if (w.beats.some(b => b.k === 'lent')) low++; } assert.equal(low, 0); assert.ok(h.y > 0 && h.vy > 0, `${h.y} ${h.vy}`);
  const c = roof(['eddy', 'chain']); const said = leaps(c.w, [18], { guard: false }).said; assert.equal(said.length, 1); const g = roof(['eddy', 'chain']); for (let i = 0; i < 18; i++) g.w.step(press({ jump: i < 8 })); g.w.step(press({ guard: true, jump: true })); assert.notEqual(g.h.move, 'eddy');
});
test('out of it he strikes, turns and takes hold of an edge as out of any leap', () => {
  const { w, h } = roof(); for (let i = 0; i < 16; i++) w.step(press({ jump: i < 8 })); w.step(press({ jump: true })); assert.equal(h.move, 'eddy'); w.step(press({ jump: true, x: -1 })); assert.equal(h.face, -1); for (let i = 0; i < 6; i++) w.step(press({ jump: true })); w.step(press({ attack: true })); assert.match(h.move, /^(air|dive)/);
});
test('the anchor over the harbour: with the second leap it is his, without it or the chain it is not', () => {
  const gets = (gifts: readonly string[]) => { let n = 0; for (let x = 158; x <= 168; x++) for (const at of [14, 18, 22]) { const { w, h } = roof(gifts, x * CELL), t = (w.stretch as unknown as { trove: Trove }).trove, i = t.all.findIndex(q => q.what === 'anchor'), q = t.all[i]; if (w.land!.blocked(h.x, h.at! + 1, 8, 50)) continue; for (let k = 0; k < 150; k++) { const to = q.x * CELL - h.x; w.step(press({ jump: k < 10 || k >= at && k < at + 12, x: Math.abs(to) > 8 ? Math.sign(to) : 0 })); if (h.y <= 0 && h.at! >= q.y * CELL - 1) { n++; break; } } } return n; };
  assert.equal(gets([]), 0); assert.ok(gets(['eddy']) > 8, String(gets(['eddy'])));
});
test('who leaps past the lamp in the nave gets the chain all the same, and no further without it', () => {
  const w = new World('belfry', { seed: 4, wave: 1, gifts: ['eddy'], back: true }), h = w.hero, l = w.land!, s = w.stretch as unknown as Belfry, gate = l.slab('gate')!; w.actors.splice(0, w.actors.length, h); const shut = gate.top; l.stands(h, LEVER.x - 26, LEVER.y); w.set(h, 'idle'); h.face = 1;
  for (let i = 0; i < 90 && s.lever < 0; i++) w.step(press({ attack: i % 20 === 2 })); assert.ok(s.lever >= 0, 'the lever'); for (let i = 0; i < 1100; i++) w.step(REST); assert.ok(s.lain > 0, 'the lamp is down'); assert.ok(gate.on && gate.top > shut && gate.top < shut + 30, String(gate.top)); assert.ok(!w.gifts.has('chain'));
  l.stands(h, LAMP.x + 42, l.under(LAMP.x + 42, 6 * CELL, 8)); w.set(h, 'idle'); for (let i = 0; i < 200 && !w.gifts.has('chain'); i++) w.step(press({ attack: i % 20 === 5 })); assert.ok(w.gifts.has('chain')); for (let i = 0; i < 300; i++) w.step(REST); assert.ok(!gate.on);
});
test('it has its drawings, its water and its sound', () => {
  const names = readFileSync('public/papa/sound/list.json', 'utf8'), frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')).hero; assert.ok(names.includes('"eddy"')); assert.ok(readFileSync('public/papa/art/hoop.webp').length > 800); for (const s of MOVES.hero.eddy.steps) assert.ok(frames[s.pic], s.pic); assert.ok((GIFTS as readonly string[]).includes('eddy'));
});
