import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/papa/world';
import { COVERS, LIGHT } from '../src/papa/night';
import { falls, shaded } from '../src/papa/search';

test('the light lies where the rules see somebody, and nowhere else', () => {
  for (let u = -60; u < 240; u += 4) for (let v = -80; v <= 80; v += 4) if (falls(u, v)) assert.ok(u >= -LIGHT.back && u <= LIGHT.long && Math.abs(v) <= LIGHT.wide, `${u} ${v}`);
  for (let u = 20; u < LIGHT.long - 24; u += 6) for (const v of [-16, 0, 16]) assert.ok(falls(u, v) > 0, `${u} ${v}`);
});
test('it is brightest under the lantern and dies away', () => { assert.equal(falls(30, 0), 3); assert.equal(falls(90, 0), 2); assert.equal(falls(150, 0), 1); });
test('whoever crouches in front of something is in its shadow while the lantern goes by behind it', () => { for (const q of COVERS) for (let x = -90; x <= 90; x += 10) for (const h of [-20, 0, 20]) assert.ok(shaded(q.x + x, 8, q.x + h, q.z + 13, COVERS), `${q.shape} ${x} ${h}`); });
test('beside it there is no shadow, and none between the lantern and the thing', () => { const q = COVERS[0]; assert.ok(!shaded(q.x, 8, q.x + 190, q.z + 13, [q])); assert.ok(!shaded(q.x, 8, q.x, 18, [q])); });
