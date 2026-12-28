import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/papa/world';
import { ACROSS, DOWN, FOOT, open, stones } from '../src/papa/slabs';
import { PITS } from '../src/papa/vein';

const joint = (x: number, y: number) => x % 37 === 0 || (y + (x / 37 | 0) * 5) % 11 === 0 || y === 118 || y === 119, s = stones(joint), of = (q: number) => `${q % ACROSS * 2 + s.x[q]},${(q / ACROSS | 0) * 2 + s.y[q]}`;
test('a stone answers as a whole: every dot of it knows the same middle and is late by the same time', () => {
  const late = new Map<string, number>(); for (let q = 0; q < ACROSS * DOWN; q++) { const k = of(q); if (late.has(k)) assert.equal(late.get(k), s.late[q]); else late.set(k, s.late[q]); } assert.ok(late.size > 1200, `${late.size} stones`); assert.ok(new Set(late.values()).size > 60, `${new Set(late.values()).size} different`);
});
test('no stone is so large that one sees it wait for its middle', () => { let wide = 0, high = 0; for (let q = 0; q < s.x.length; q++) { wide = Math.max(wide, Math.abs(s.x[q])); high = Math.max(high, Math.abs(s.y[q])); } assert.ok(wide <= 34, `${wide}`); assert.ok(high <= 30, `${high}`); });
test('the wall and the ground never belong to the same stone', () => { for (let x = 0; x < ACROSS; x++) assert.notEqual(of((FOOT - 1) * ACROSS + x), of(FOOT * ACROSS + x)); });
test('the front of a sound is torn: it doesn\'t reach two neighbours at once', () => { const at = (q: number) => (q % ACROSS * 2 + s.x[q]) / 13 + s.late[q], row = Array.from({ length: 40 }, (_, y) => at((y + 40) * ACROSS + 200)); assert.ok(Math.max(...row) - Math.min(...row) > 1.5); });
test('a hole is open where the rules let somebody fall, and closed where they let him stand', () => {
  for (const p of PITS) { const { w, h, at } = open(p), x0 = p.x - p.half - 30, z0 = p.z0 - 16; let wrong = 0, all = 0; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const dx = Math.abs(x0 + x + .5 - p.x) - p.half, Z = z0 + z + .5, dz = Math.max(p.z0 - Z, Z - p.z1), inside = dx < -9 && dz < -6, outside = dx > 9 || dz > 6; if (inside || outside) { all++; if (at[z * w + x] !== (inside ? 1 : 0)) wrong++; } } assert.ok(wrong / all < .01, `${p.x}: ${wrong} of ${all}`); }
});
