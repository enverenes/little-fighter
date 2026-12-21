import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TouchInput } from '../src/touch-input';
import { PadFighter, PAD, padDirection, pickNeighbour, type PadSnapshot } from '../src/gamepad';

const pad = (pressed: number[] = [], axes: number[] = [0, 0]): PadSnapshot => {
  const buttons = Array(17).fill(false); for (const b of pressed) buttons[b] = true;
  return { buttons, axes };
};
const rect = (x: number, y: number, w = 100, h = 40) => ({ x, y, width: w, height: h }) as DOMRect;

test('stick walks when tilted and runs when pushed to the edge; d-pad walks', () => {
  assert.deepEqual(padDirection(pad([], [0.05, 0]), false), { x: 0, z: 0, running: false, dpad: false });
  assert.equal(padDirection(pad([], [0.5, 0]), false).running, false);
  assert.equal(padDirection(pad([], [1, 0]), false).running, true);
  assert.deepEqual(padDirection(pad([PAD.LEFT, PAD.UP]), false), { x: -1, z: -1, running: false, dpad: true });
});

test('buttons map to attack, jump, guard, blast and ultimate as single presses', () => {
  const t = new TouchInput(), f = new PadFighter(t);
  f.frame(pad([PAD.X, PAD.A]), 1, 0);
  let i = t.consume(); assert.equal(i.attack, true); assert.equal(i.jump, true);
  f.frame(pad([PAD.X, PAD.A]), 1, 0);
  i = t.consume(); assert.equal(i.jump, false); assert.equal(i.attackHeld, true);
  f.frame(pad([PAD.B, PAD.Y, PAD.RB]), 1, 0);
  i = t.consume(); assert.equal(i.defend, true); assert.equal(i.guard, true); assert.equal(i.projectile, true); assert.equal(i.ultimate, true);
  f.frame(pad(), 1, 0);
  i = t.consume(); assert.equal(i.defend, false); assert.equal(i.attackHeld, false);
});

test('shoulder buttons fire the three specials toward the stick or facing', () => {
  const t = new TouchInput(), f = new PadFighter(t);
  f.frame(pad([PAD.LB]), -1, 0); assert.deepEqual(t.consume().command, { trigger: 'attack', dir: 'left' });
  f.frame(pad([PAD.LT]), 1, 0); assert.deepEqual(t.consume().command, { trigger: 'attack', dir: 'up' });
  f.frame(pad([PAD.RT], [0.9, 0]), -1, 0); assert.deepEqual(t.consume().command, { trigger: 'jump', dir: 'right' });
});

test('double-tapping the d-pad within 250 ms runs until released, at any refresh rate', () => {
  for (const hz of [60, 144]) {
    const t = new TouchInput(), f = new PadFighter(t), step = 1000 / hz;
    let now = 0;
    const run = (ms: number, p: PadSnapshot) => { let last = 0; for (const end = now + ms; now < end; now += step) { f.frame(p, 1, now); last = t.consume().runX; } return last; };
    assert.equal(run(80, pad([PAD.RIGHT])), 0);
    run(80, pad());
    assert.equal(run(500, pad([PAD.RIGHT])), 1, `${hz} Hz`);
    assert.equal(run(400, pad()), 0);
    assert.equal(run(80, pad([PAD.RIGHT])), 0, 'a slow second tap only walks');
  }
});

test('a button already held when the fight starts does not act', () => {
  const t = new TouchInput(), f = new PadFighter(t);
  f.prime(pad([PAD.A])); f.frame(pad([PAD.A]), 1, 0);
  assert.equal(t.consume().jump, false);
});

test('menu focus moves to the nearest button in the pressed direction', () => {
  const rects = [rect(0, 0), rect(0, 60), rect(0, 120), rect(150, 60)];
  assert.equal(pickNeighbour(rects[0], 0, 1, rects), 1);
  assert.equal(pickNeighbour(rects[1], 0, 1, rects), 2);
  assert.equal(pickNeighbour(rects[1], 1, 0, rects), 3);
  assert.equal(pickNeighbour(rects[3], -1, 0, rects), 1);
  assert.equal(pickNeighbour(rects[0], 0, -1, rects), -1);
});
