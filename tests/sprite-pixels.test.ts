import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isolateConnectedPose, removeDetachedSpecks } from '../src/sprite-pixels';
import { cleanIsanaHarpoonFrame } from '../src/isana-harpoon-sprites';
import { KADE_ANIMATIONS } from '../src/kade-sprites';
import { kadeGroundReference } from '../src/kade-registration';

function pixels(width: number, height: number, points: number[][]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y] of points) data.set([218, 180, 130, 255], (y * width + x) * 4);
  return data;
}
const visible = (data: Uint8ClampedArray) => Array.from(data).filter((_, i) => i % 4 === 3 && data[i] === 255).length;

test('motion crop drops a neighboring trail but retains diagonal outlines and the connected attack smear', () => {
  const data = pixels(12, 8, [[4,1],[4,2],[4,3],[5,3],[6,4],[7,4],[8,4],[9,4],[4,4],[3,5],[4,5],[0,2],[0,3],[1,3]]);
  isolateConnectedPose(data, 12, 8);
  assert.equal(visible(data), 11);
  assert.equal(data[(4 * 12 + 9) * 4 + 3], 255);
  assert.equal(data[(3 * 12 + 1) * 4 + 3], 0);
});
test('measured speck cleanup preserves detached effects and connected single-pixel details', () => {
  const data = pixels(10, 8, [[1,1],[2,2],[2,3],[3,3],[4,3],[8,1],[8,2],[9,2],[7,6]]);
  removeDetachedSpecks(data, 10, 8, 1);
  assert.equal(visible(data), 8);
  assert.equal(data[(6 * 10 + 7) * 4 + 3], 0);
  assert.equal(data[(1 * 10 + 1) * 4 + 3], 255);
  assert.equal(data[(1 * 10 + 8) * 4 + 3], 255);
});
test('empty and single-component frames survive cleanup without error', () => {
  const data = pixels(3, 3, [[1,1]]);
  removeDetachedSpecks(data, 3, 3, 1);
  isolateConnectedPose(data, 3, 3);
  assert.equal(visible(data), 1);
  isolateConnectedPose(new Uint8ClampedArray(36), 3, 3);
});
test('air poses, stride bounce and utility poses share their authored row floor', () => {
  for (const index of [32,33,34,35,36,37,38,39]) assert.equal(kadeGroundReference(index), 32);
  for (let index=8; index<16; index++) assert.equal(kadeGroundReference(index), 8);
  for (let index=40; index<48; index++) assert.equal(kadeGroundReference(index), 40);
  for (const [index, reference] of [[16,16],[19,16],[20,23],[23,23],[24,24],[27,24],[28,31],[31,31]]) {
    assert.equal(kadeGroundReference(index), reference);
  }
});

test('Kade starts a jump in his crouch and returns through the authored landing pose', () => {
  assert.deepEqual(KADE_ANIMATIONS.jumpsquat.frames, [6]);
  assert.deepEqual(KADE_ANIMATIONS.jump.frames, [6,33,34,35,36]);
  assert.deepEqual(KADE_ANIMATIONS.land.frames, [36,6,0]);
});

test('Isana cleans neighboring spear tips only in the measured contaminated cells', () => {
  for (const frame of [3,5,9,11]) {
    const data=pixels(10,8,[[4,2],[4,3],[5,3],[4,4],[5,4],[0,2],[0,3]]);
    cleanIsanaHarpoonFrame(data,10,8,frame);
    assert.equal(visible(data),5);
  }
  const braid=pixels(10,8,[[4,2],[4,3],[5,3],[4,4],[5,4],[0,2],[0,3]]);
  cleanIsanaHarpoonFrame(braid,10,8,13);
  assert.equal(visible(braid),7);
});
