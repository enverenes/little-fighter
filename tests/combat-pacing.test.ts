import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, JUGGLE_MAX } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { Brain, LEVELS } from '../src/ai';
import { storyEnemyDef } from '../src/story-enemies';
import { Match } from '../server/match';
import type { Difficulty } from '../src/preferences';

const def = (id: string) => CHARACTERS.find(c => c.id === id)!;
const fighter = (id = 'ronin', x = 500, facing: 1 | -1 = 1) => new Fighter(id, def(id), x, 400, facing);

test('players and story enemies regain vulnerability 64 ticks after settling on the floor', () => {
  const defs = [...CHARACTERS, ...(['raider', 'bruiser', 'warden', 'glasswitch', 'regent', 'sevrin'] as const).map(storyEnemyDef)];
  for (const d of defs) {
    const f = new Fighter(d.name, d, 500, 400, 1);
    f.takeHit({ damage: 6, fromX: 450, knockdown: true, launchVy: 6 });
    for (let i = 0; i < 150 && f.state !== 'lying'; i++) f.update(EMPTY_INTENT);
    assert.equal(f.state, 'lying');
    const hp = f.hp;
    const phases: Record<string, number> = {};
    let ticks = 0;
    while (!f.hittable && ticks < 150) {
      phases[f.state] = (phases[f.state] ?? 0) + 1;
      const beforeHit = f.hp;
      assert.equal(f.takeHit({ damage: 6, fromX: 450, knockdown: false }), 'none', `${d.name} stays safe during recovery`);
      assert.equal(f.hp, beforeHit, 'protected hits do no damage');
      f.update(EMPTY_INTENT); ticks++;
    }
    assert.equal(ticks, 64, d.name);
    assert.deepEqual(phases, { lying: 36, getup: 16, idle: 12 });
    assert.ok(f.hp >= hp, 'recovery may heal but cannot lose health to protected hits');
    const recoveredHp = f.hp;
    assert.equal(f.takeHit({ damage: 6, fromX: 450, knockdown: false }), 'hurt');
    assert.ok(f.hp < recoveredHp);
  }
});

test('attacking drops standing protection immediately, while moving retains the short grace period', () => {
  for (const attack of [false, true]) {
    const f = fighter(); f.state = 'getup'; f.t = 15;
    f.update(EMPTY_INTENT);
    assert.equal(f.state, 'idle'); assert.ok(f.invulnerable);
    f.update({ ...EMPTY_INTENT, attack, moveX: attack ? 0 : 1 });
    assert.equal(f.state, attack ? 'punch1' : 'walk');
    assert.equal(f.invulnerable, !attack);
    assert.equal(f.takeHit({ damage: 6, fromX: 450, knockdown: false }), attack ? 'hurt' : 'none');
  }
});

test('shorter knockdown recovery does not make defeated fighters stand up', () => {
  const f = fighter(); f.hp = 0; f.state = 'lying';
  for (let i = 0; i < 180; i++) f.update(EMPTY_INTENT);
  assert.equal(f.state, 'lying'); assert.equal(f.hittable, false);
});

test('protected bodies cannot consume a melee contact or mask a nearby vulnerable opponent', () => {
  const a = fighter(), protectedFoe = fighter('kaito', 550, -1), other = fighter('sora', 555, -1);
  a.state = 'punch1'; a.t = a.attacking!.startup;
  for (const state of ['lying', 'getup', 'flip', 'roll'] as const) {
    protectedFoe.state = state; protectedFoe.t = 0;
    assert.equal(a.canStrike(protectedFoe), false, state);
    assert.equal(a.canStrike(other), true, 'the attack can still reach another rival');
  }
  protectedFoe.state = 'idle'; protectedFoe.invuln = 1;
  assert.equal(a.canStrike(protectedFoe), false);
  protectedFoe.update(EMPTY_INTENT);
  assert.equal(a.canStrike(protectedFoe), true, 'the same active swing can connect as protection expires');
  protectedFoe.state = 'defend';
  assert.equal(a.canStrike(protectedFoe), true, 'a guard is a valid contact, not invulnerability');
  protectedFoe.hp = 0; assert.equal(a.canStrike(protectedFoe), false);
  protectedFoe.hp = 100; protectedFoe.state = 'fall'; protectedFoe.y = 20; protectedFoe.juggle = JUGGLE_MAX;
  assert.equal(a.canStrike(protectedFoe), false, 'a body that exhausted its juggle limit is protected too');
});

test('online melee remains available until wake-up protection expires inside its active window', () => {
  const m = new Match('1v1', [{ id: '0', fighter: 'ronin', team: 0 }, { id: '1', fighter: 'kaito', team: 1 }]);
  m.intro = 0;
  const [a, b] = m.fighters; a.x = 500; b.x = 550; a.z = b.z = 400;
  a.state = 'punch1'; a.t = a.attacking!.startup - 1;
  b.invuln = 2;
  m.tick();
  assert.equal(b.hp, b.maxHp); assert.equal(a.hitRegistered, false); assert.equal(a.hitVictims.size, 0);
  m.tick();
  assert.ok(b.hp < b.maxHp); assert.equal(a.hitRegistered, true); assert.ok(a.hitVictims.has(b));
});

function guardRate(level: Difficulty, startup: number): number {
  let guards = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const bot = fighter('kaito', 560, -1), target = fighter();
    target.def = { ...target.def, attackOverrides: { punch1: { startup } } };
    target.state = 'punch1';
    const brain = new Brain(seed, level);
    for (let t = 0; t < startup; t++) {
      target.t = t;
      const intent = brain.think(bot, target);
      if (intent.guard) { guards++; break; }
      bot.update(intent);
    }
  }
  return guards / 1000;
}

test('reaction-block probability follows difficulty instead of multiplying with wind-up length', () => {
  for (const level of ['easy', 'normal', 'hard', 'crazy'] as const) {
    const rate = guardRate(level, 20);
    assert.ok(Math.abs(rate - LEVELS[level].block) < .04, `${level}: ${rate}`);
  }
  assert.equal(guardRate('easy', 6), 0, 'a quick jab ends before Easy can react');
  const quick = guardRate('normal', 6), slow = guardRate('normal', 20);
  assert.ok(Math.abs(quick - slow) < .02, `${quick} vs ${slow}`);
});

test('failed guard decisions survive repeated hitstop observations and switching targets', () => {
  let checked = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const bot = fighter('kaito', 560, -1), target = fighter(), other = fighter();
    const brain = new Brain(seed, 'normal');
    target.state = 'punch1'; target.t = 3;
    if (brain.think(bot, target).guard) continue;
    checked++;
    for (let i = 0; i < 8; i++) assert.ok(!brain.think(bot, target).guard, 'same frozen wind-up cannot re-roll');
    brain.think(bot, other);
    target.t = 4; assert.ok(!brain.think(bot, target).guard, 'returning to a target cannot re-roll');
    target.t = 5; assert.ok(!brain.think(bot, target).guard);
  }
  assert.ok(checked > 20, 'exercises multiple failed decisions');
});

test('a follow-up strike and a restarted attack each receive a fresh guard decision', () => {
  for (const followUp of ['punch1', 'punch2'] as const) {
    let newGuards = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const bot = fighter('kaito', 560, -1), target = fighter(), brain = new Brain(seed, 'normal');
      target.state = 'punch1'; target.t = 3;
      if (brain.think(bot, target).guard) continue;
      target.t = 5; assert.ok(!brain.think(bot, target).guard);
      target.state = followUp; target.t = 0;
      brain.think(bot, target);
      target.t = 3;
      if (brain.think(bot, target).guard) newGuards++;
    }
    assert.ok(newGuards > 10, `${followUp} is independently evaluated`);
  }
});
