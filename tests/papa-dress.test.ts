// The light of a place on whoever stands in it (dress.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { dress, mood, type How, type Lit, type Mood } from '../src/papa/dress';

const NIGHT: Mood = mood('#3e586d', '#18212c', '#0f3340', .06, .82, .34), ALL: How = { all: 1, rim: true }, W = 80, H = 120, GREY = [120, 118, 116], CLAY = [170, 110, 80];
/** A man of dots, two pixels each: a body with an arm on both sides. */
const man = (c: readonly number[], ox = 0, oy = 0) => { const p = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x + ox >> 1, v = y + oy >> 1; if (u < 10 || u > 29 || v < 6 || v > 57) continue; const i = (y * W + x) * 4; p.set([...c, 255], i); } return p; };
const at = (p: Uint8ClampedArray, x: number, y: number) => [...p.subarray((y * W + x) * 4, (y * W + x) * 4 + 3)], sum = (c: readonly number[]) => c[0] + c[1] + c[2];
const lit = (side: -1 | 1, color = '#ffae5a'): Lit[] => [{ color, side, a: 1 }];

test('he is bright where the lamp is, dark on the other side, and dark where he ends: nobody has a bright line around him', () => {
  for (const side of [-1, 1] as const) { const p = man(GREY); dress(p, W, H, 0, 0, H - 4, NIGHT, lit(side), ALL); const y = 50, near = side > 0 ? 56 : 23, far = side > 0 ? 23 : 56, rim = side > 0 ? 58 : 20;
    assert.ok(sum(at(p, near, y)) > sum(at(p, 40, y)) * 1.15, `side ${side}: the lamp`); assert.ok(sum(at(p, far, y)) < sum(at(p, 40, y)) * .85, `side ${side}: the shadow`); assert.ok(sum(at(p, rim, y)) < sum(at(p, near, y)) * .6, `side ${side}: where he ends`); }
});
test('the colours are those of the place: the moon takes the clay out of him, but no lamp changes blood and fire', () => {
  const p = man(CLAY); dress(p, W, H, 0, 0, H - 4, NIGHT, [], ALL); const [r, , b] = at(p, 40, 50); assert.ok(r / b < CLAY[0] / CLAY[2] * .75, `${r} ${b}`);
  const fire = man([255, 150, 30]); dress(fire, W, H, 0, 0, H - 4, NIGHT, lit(1), ALL); assert.deepEqual(at(fire, 40, 50), [255, 150, 30]);
  const blood = man([130, 14, 20]); dress(blood, W, H, 0, 0, H - 4, NIGHT, [], ALL); const [a, , c] = at(blood, 40, 50); assert.ok(a > c * 3, `${a} ${c}`);
});
test('it is darker down at the ground, and whatever shines in his hand shines down to its point', () => {
  const p = man(GREY), q = man(GREY); dress(p, W, H, 0, 0, H - 4, NIGHT, [], ALL); dress(q, W, H, 0, 0, H - 4, NIGHT, [], { all: 1, rim: false, steel: true }); assert.ok(sum(at(p, 40, 106)) < sum(at(p, 40, 60)) * .85); assert.ok(sum(at(q, 40, 106)) > sum(at(p, 40, 106)));
});
test('a dot stays one dot, wherever the first one begins, and nothing appears where nothing was', () => {
  for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = man(GREY, ox, oy), was = p.slice(); dress(p, W, H, ox, oy, H - 4, NIGHT, lit(1), ALL); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; assert.equal(p[i + 3], was[i + 3]); if (x > 0 && x + ox >> 1 === x - 1 + ox >> 1) for (let j = 0; j < 3; j++) assert.equal(p[i + j], p[i - 4 + j], `${ox} ${oy}: ${x} ${y}`); } }
});
