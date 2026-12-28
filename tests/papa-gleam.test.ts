import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/papa/world';
import { crest, GLEAMS, gleams, PEAK } from '../src/papa/gleam';
import type { Skin } from '../src/papa/skins';
import { AHEAD } from '../src/papa/warn';

test('it begins as a point, grows, is largest while there is still time, and has gone out when the blow lands', () => {
  assert.equal(gleams(AHEAD), 0); assert.equal(gleams(PEAK), 3); assert.equal(gleams(0), 6); assert.ok(PEAK >= 8 && PEAK <= 16);
  for (let t = AHEAD; t > 0; t--) assert.ok(gleams(t - 1) > gleams(t), `${t}`); assert.equal(gleams(AHEAD + 9), 0); assert.equal(new Set(Object.values(GLEAMS)).size, 3, 'what helps is told by its colour');
});
test('it sits on the highest thing whoever strikes is holding up, not on a hair of theirs', () => {
  const rows = ['..#.......', '..#.......', '......###.', '......###.', '.#########', '.#########'], s: Skin = { w: 10, h: 6, ax: 5, ay: 6, px: new Uint32Array(rows.join('').split('').map(q => q === '#' ? 0xff202020 : 0)) };
  assert.deepEqual(crest(s), [7, 4]); assert.equal(crest({ ...s, px: new Uint32Array(60) }), null);
});
