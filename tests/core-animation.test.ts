import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coreFallFrame, coreGround, isKeyedPixel } from '../src/core-animation';

test('authored knockdown holds its airborne pose until the physics bounce', () => {
  assert.equal(coreFallFrame(0, 0), 0);
  assert.equal(coreFallFrame(5, 0), 1);
  assert.equal(coreFallFrame(120, 0), 1);
  assert.equal(coreFallFrame(120, 1), 2);
});
test('airborne cell registration preserves lift while grounded poses stay on the floor', () => {
  assert.equal(coreGround(15, 190, 236), 236);
  assert.equal(coreGround(16, 184, 236), 236);
  assert.equal(coreGround(18, 208, 236), 208);
  assert.equal(coreGround(0, 238, 236), 238);
});
test('keying removes transparent halos and magenta without erasing the Ronin scarf or dark outlines', () => {
  assert.equal(isKeyedPixel(255, 0, 255, 255), true);
  assert.equal(isKeyedPixel(90, 80, 90, 127), true);
  assert.equal(isKeyedPixel(138, 11, 65, 255), false);
  assert.equal(isKeyedPixel(8, 8, 13, 255), false);
  assert.equal(isKeyedPixel(218, 218, 218, 255), false);
});
