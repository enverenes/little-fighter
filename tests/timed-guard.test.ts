import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, DEFEND_TICKS } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { Brain } from '../src/ai';
import { Match } from '../server/match';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const idle: Intent = { ...EMPTY_INTENT };
const tap: Intent = { ...EMPTY_INTENT, defend: true, guard: true };
const held: Intent = { ...EMPTY_INTENT, defend: true };

test('a GUARD tap raises a short block that drops on its own, even while the button is held', () => {
  const f = new Fighter('F', def('ronin'), 500, 400, 1);
  f.update(tap); assert.equal(f.state, 'defend');
  let ticks = 1;
  while (f.state === 'defend' && ticks < 200) { f.update(held); ticks++; }
  assert.equal(f.state, 'idle');
  assert.ok(Math.abs(ticks - DEFEND_TICKS) <= 1, `guard lasted ${ticks} ticks`);
  // Holding does not raise it again; a fresh tap does
  for (let i = 0; i < 10; i++) f.update(held);
  assert.equal(f.state, 'idle');
  f.update(idle); f.update(tap);
  assert.equal(f.state, 'defend');
});

test('each blocked hit restarts the window, so one tap can stop a whole combo', () => {
  const f = new Fighter('F', def('bastion'), 500, 400, 1);
  f.update(tap);
  for (let hit = 0; hit < 3; hit++) {
    for (let i = 0; i < DEFEND_TICKS - 4; i++) f.update(idle);
    assert.equal(f.state, 'defend', `still up before hit ${hit + 1}`);
    assert.equal(f.takeHit({ damage: 6, fromX: f.x + 30, knockdown: false, guard: 8 }), 'blocked');
    f.freeze = 0;
  }
  for (let i = 0; i < DEFEND_TICKS + 2; i++) f.update(idle);
  assert.equal(f.state, 'idle', 'with no more hits it drops');
});

test('a tap during hitstop is kept until the fighter can act', () => {
  const f = new Fighter('F', def('kade'), 500, 400, 1);
  f.freeze = 4;
  f.update(tap);
  for (let i = 0; i < 4; i++) f.update(idle);
  assert.equal(f.state, 'defend');
});

test('late in the guard, attack and jump step straight out of it', () => {
  const f = new Fighter('F', def('sora'), 500, 400, 1);
  f.update(tap);
  f.update({ ...idle, attack: true });
  assert.equal(f.state, 'defend', 'not right away');
  for (let i = 0; i < 10; i++) f.update(idle);
  f.update({ ...idle, attack: true });
  assert.equal(f.state, 'punch1');
});

test('run + GUARD tap rolls; the bot taps its guard on a wind-up', () => {
  const f = new Fighter('F', def('kaito'), 500, 400, 1);
  f.update({ ...idle, moveX: 1, runX: 1 });
  assert.equal(f.state, 'run');
  f.update({ ...idle, moveX: 1, defend: true, guard: true });
  assert.equal(f.state, 'roll');
  const bot = new Fighter('Bot', def('kaito'), 560, 400, -1), you = new Fighter('You', def('ronin'), 500, 400, 1);
  you.state = 'punch1'; you.t = 3;
  const taps = Array.from({ length: 40 }, (_, seed) => new Brain(seed + 1, 'crazy').think(bot, you)).filter((i) => i.guard).length;
  assert.ok(taps > 30, `${taps} taps`);
});

test('online: a guard tap that arrives between server ticks is not lost', () => {
  const m = new Match('1v1', [{ id: '0', fighter: 'ronin', team: 0 }, { id: '1', fighter: 'kade', team: 1 }]);
  m.intro = 0;
  m.input(0, { ...EMPTY_INTENT, defend: true, guard: true });
  m.input(0, { ...EMPTY_INTENT });           // released before the server ticked
  m.tick();
  assert.equal(m.fighters[0].state, 'defend');
});
