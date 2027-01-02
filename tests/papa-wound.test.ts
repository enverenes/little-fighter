import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { bleed, wounded, type Wound } from '../src/papa/wound';
import { Outcry } from '../src/papa/outcry';

/** A man as rough as he can be: `s` shirt, `k` skin, `t` trousers, `b` blade, `.` nothing. One letter is one dot of two by two pixels. */
const MAN = ['....kkkk........', '....kkkk........', '..ssssssss......', '.kssssssssk.....', '.kssssssssk.....', '.kssssssssk.....', '.kssssssssk....b', '.kssssssssk...bb', '..ttttttttk..bb.', '..tttttttt..bb..', '..tttttttt.bb...', '..ttt..ttt......', '..ttt..ttt......', '..ttt..ttt......'];
const COLOR: Record<string, number> = { s: 0xddd0c2, k: 0xcfa998, t: 0x3b302c, b: 0x75acbe }, W = MAN[0].length * 2 + 1, H = MAN.length * 2 + 1;
const drawn = (man = MAN) => { const p = new Uint8ClampedArray(W * H * 4); man.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y * 2 + 1 + j) * W + x * 2 + 1 + i) * 4; p[o] = COLOR[c] >> 16; p[o + 1] = COLOR[c] >> 8 & 255; p[o + 2] = COLOR[c] & 255; p[o + 3] = 255; } })); return p; };
const dot = (p: Uint8ClampedArray, x: number, y: number) => { const all = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const o = ((y * 2 + 1 + j) * W + x * 2 + 1 + i) * 4; return p[o + 3] ? p[o] << 16 | p[o + 1] << 8 | p[o + 2] : -1; }); assert.equal(new Set(all).size, 1, 'a dot is never cut in two'); return all[0]; };
const changed = (how: Wound, man = MAN) => { const p = drawn(man); bleed(p, W, H, 1, 1, how); return man.flatMap((row, y) => [...row].flatMap((c, x) => dot(p, x, y) !== (COLOR[c] ?? -1) ? [c] : [])); };

test('what they have done to him shows on his shirt, dot by dot, and the worse it is the further it runs', () => {
  const cut = changed(1), wound = changed(2); assert.ok(cut.length > 8 && wound.length > cut.length * 1.5, `${cut.length} ${wound.length}`); assert.ok(!cut.includes('t'), 'a cut stays on the shirt'); assert.ok(wound.includes('t'), 'it runs down his leg');
  for (const c of [...cut, ...wound]) assert.ok(c !== '.' && c !== 'b', 'never in the air, never on the blade');
  assert.deepEqual(changed(2, MAN.map(r => r.replace(/s/g, 't'))), [], 'in some drawings the cloak is over all of it');
  assert.deepEqual([100, 61, 59, 29, 27, 3].map(hp => wounded(hp, 100)), [0, 0, 1, 1, 2, 2]);
});
test('he cries out: no rain falls where his voice is, and it comes back from above', () => {
  const o = new Outcry(), bits: number[][] = [], bit = (...a: [number, number, number, number, number, string, number, number]) => { bits.push([a[0], a[1], a[2], a[3]]); }, rain = Array.from({ length: 100 }, (_, i) => [i * 6.4, i * 37 % 360]).flat();
  assert.ok(!o.dry(320, 200)); o.cry(320, 240, 286); for (let i = 0; i < 20; i++) o.tick(bit, rain, 230, 0); assert.ok(o.dry(320, 100) && o.dry(200, 200)); assert.ok(bits.length > 100); assert.ok(bits.flat().every(Number.isFinite));
  for (const [x, y, vx, vy] of bits) assert.ok((x - 320) * vx >= 0 && (y - 240) * vy >= -.001, 'every drop flies away from him'); for (let i = 0; i < 40; i++) o.tick(bit, rain, 230, 0); assert.ok(!o.dry(320, 40) && o.dry(320, 300)); for (let i = 0; i < 60; i++) o.tick(bit, rain, 230, 0); assert.ok(!o.dry(320, 300));
});
test('no colour is ever laid over the whole screen: what happens to somebody is seen on him', () => {
  for (const f of readdirSync('src/papa')) { const s = readFileSync('src/papa/' + f, 'utf8'); for (const m of s.matchAll(/fillRect\((?:0, 0, W, H|-1[02], -1[02], W \+ 2[04], H \+ 2[04])\)/g)) {
    const before = s.slice(Math.max(0, m.index - 260), m.index), at = before.slice(before.lastIndexOf('fillStyle')); if (/multiply'[^]*$/.test(before.slice(-90))) continue; // it only takes light away
    for (const [, hex] of at.matchAll(/#([0-9a-f]{6})\b/g)) assert.ok([0, 2, 4].every(i => parseInt(hex.slice(i, i + 2), 16) < 48), `${f}: #${hex}`); for (const [, r, g, b] of at.matchAll(/rgba\((\d+),(\d+),(\d+)/g)) assert.ok([r, g, b].every(v => +v < 48), `${f}: ${r},${g},${b}`);
  } }
});
