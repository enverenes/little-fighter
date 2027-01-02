import assert from 'node:assert/strict';
import test from 'node:test';
import { World } from '../src/papa/world';
import { BOARD, boards, rises, SEAMS, stands, under, WORKS } from '../src/papa/deck';
import { CASK, ROLL, type Cask, type Heel } from '../src/papa/heel';
import { LONG } from '../src/papa/ink';

const all = boards(), REST = { x: 0, z: 0, jump: false, attack: false, guard: false, rage: false, swap: false };

test('her deck is whole: in every row the boards lie end to end once round', () => {
  for (let row = 0; row < SEAMS.length - 1; row++) { const l = all.filter(b => b.row === row).sort((a, b) => a.x - b.x); assert.equal(l.reduce((n, b) => n + b.wide, 0), LONG); l.forEach((b, i) => { assert.equal((b.x + b.wide) % LONG, l[(i + 1) % l.length].x % LONG); assert.ok(b.wide > BOARD * .3 && b.wide < BOARD * 1.8, `${b.wide}`); }); }
});
test('no board ends where the one beside it ends', () => {
  for (let row = 1; row < SEAMS.length - 1; row++) { const ends = all.filter(b => b.row === row - 1).map(b => b.x), near = all.filter(b => b.row === row).filter(b => ends.some(x => Math.min(Math.abs(x - b.x), LONG - Math.abs(x - b.x)) < 4)).length; assert.ok(near <= 1, `row ${row}: ${near}`); }
});
test('the wood works from where the barrel stands to where it will go, and each time farther and higher', () => {
  const first = (off: number, from: number) => { for (let t = from; t < from + 60; t++) if (rises(off, t) > 0) return t; return Infinity; };
  assert.ok(first(20, 0) < first(200, 0)); assert.equal(rises(400, 15), 0, 'the first time it gets not so far'); assert.ok(first(400, WORKS.again) < WORKS.again * 2 + 14, 'the second time it does');
  const top = (n: number) => Math.max(...Array.from({ length: WORKS.again }, (_, t) => rises(10, n * WORKS.again + t))); assert.ok(top(0) < top(1) && top(1) < top(2));
  assert.equal(Math.max(...Array.from({ length: 200 }, (_, t) => rises(630, t))) > 0, true, 'in the end everywhere');
});
test('only the boards it will roll over move, and only until it rolls', () => {
  const q = { id: 1, x: 10, z: 30, dir: 1, v: 0, tied: 20, way: 0, sent: false, soft: false, met: [], gone: false } as Cask, h = { t: ROLL.warn - 20, casks: [q] } as unknown as Heel; let moved = 0;
  for (const b of all) for (let t = WORKS.from; t < ROLL.warn; t++) { const up = stands(b, b.x, q, { ...h, t } as Heel, 0); if (!under(b, q.z)) assert.equal(up, 0); else if (up > 0) moved++; }
  assert.ok(moved > 60); const rows = new Set(all.filter(b => under(b, q.z)).map(b => b.row)); assert.ok(rows.size >= 2 && rows.size <= 4, `${[...rows]}`);
  const rolls = { ...q, tied: 0, x: 300 } as Cask; for (const b of all.filter(o => under(o, 30))) assert.equal(stands(b, b.x, rolls, h, 0), 300 > b.x - 6 && 300 < b.x + b.wide + 6 ? -1 : 0, 'then it gives way under it');
});
test('whoever stands clear of the working boards isn\'t met by the barrel', () => {
  for (let z = 0; z <= 74; z++) { const q = { z: 37 } as Cask; if (Math.abs(z - q.z) <= CASK.deep) assert.ok(all.some(b => under(b, q.z) && 36 + z >= b.y - 6 && 36 + z <= b.y + b.high + 6), `${z}`); }
});
test('one hears it: the boards clap three times before it comes', () => {
  const w = new World('wreck', { seed: 5, wave: 0 }); w.scene = null; const h = w.heel!; h.begins(w, 1, true); const at: number[] = []; for (let i = 0; i < ROLL.warn; i++) { w.beats = []; w.step(REST as never); if (w.beats.some(b => b.k === 'cue' && b.name === 'plank')) at.push(h.t); } assert.equal(at.length, 4); assert.ok(at[1] - at[0] === WORKS.again);
});
