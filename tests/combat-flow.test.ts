import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';

const make = (id = 'ronin') => { const f = new Fighter('flow', CHARACTERS.find(c => c.id === id)!, 500, 400, 1); f.mp = 100; return f; };
const step = (f: Fighter, n: number) => { for (let i = 0; i < n; i++) f.update(EMPTY_INTENT); };
const skill = { ...EMPTY_INTENT, command: { dir: 'right' as const, trigger: 'attack' as const } };

test('a startup skill tap survives hitstop and cancels on the first legal normal frame', () => {
  const f = make(); f.update({ ...EMPTY_INTENT, attack: true });
  f.freeze = 8; f.update(skill); step(f, 7);
  assert.equal(f.state, 'punch1'); assert.equal(f.t, 0);
  step(f, f.attacking!.startup);
  assert.equal(f.state, 'dashatk'); assert.equal(f.t, 0);
  step(f, 100); assert.equal(f.state, 'idle', 'one tap cannot repeat the skill');
});

test('a grounded skill buffers an early attack and keeps all active frames before flowing into it', () => {
  const f = make(); f.update(skill); const a = f.attacking!;
  f.update({ ...EMPTY_INTENT, attack: true });
  step(f, a.startup + a.active - 1);
  assert.equal(f.state, 'dashatk', 'contact frames are preserved');
  step(f, 2);
  assert.equal(f.state, 'punch1'); assert.equal(f.t, 0, 'no idle tick between moves');
  step(f, 100); assert.equal(f.state, 'idle');
});

test('latest buffered skill replaces an earlier follow-up and starts without full recovery', () => {
  const f = make(); f.update(skill); const a = f.attacking!;
  f.update({ ...EMPTY_INTENT, attack: true });
  f.update({ ...EMPTY_INTENT, projectile: true });
  step(f, a.startup + a.active);
  assert.equal(f.state, 'blink'); assert.equal(f.t, 0);
  step(f, 100); assert.equal(f.state, 'idle');
});

test('damage discards an early queued skill', () => {
  const f = make(); f.update(skill); f.update({ ...EMPTY_INTENT, projectile: true });
  f.takeHit({ damage: 8, fromX: 480, knockdown: false });
  step(f, 100); assert.equal(f.state, 'idle'); assert.equal(f.moveCmd, null);
});

test('a projectile repeat buffered during startup is consumed exactly once', () => {
  const f = make('sora'); f.update({ ...EMPTY_INTENT, projectile: true });
  f.update({ ...EMPTY_INTENT, projectile: true });
  let shots = 0;
  for (let i = 0; i < 100; i++) { f.update(EMPTY_INTENT); if (f.wantsBlast) shots++; }
  assert.equal(shots, 2); assert.equal(f.state, 'idle');
});

test('touch skills remain queueable during startup and recovery, but respect energy and carrying', () => {
  const f = make(); f.update(skill);
  assert.equal(f.canStartMove('D>J'), false);
  assert.equal(f.canQueueMove('D>J'), true);
  f.mp = 0; assert.equal(f.canQueueMove('D>J'), false);
  f.mp = 100; f.weapon = 'stone'; assert.equal(f.canQueueMove('D>J'), false);
});
