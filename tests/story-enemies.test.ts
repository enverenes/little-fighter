import test from 'node:test';
import assert from 'node:assert/strict';
import { Brain } from '../src/ai';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { STORY_ENEMIES, STORY_BEATS, storyEnemyDef, type EnemyKind } from '../src/story-enemies';
import { CAMPAIGN, encounterQueue } from '../src/campaign';
import { WAVES } from '../src/brawl';

test('story waves introduce melee, ranged pressure, then brutes before mixing the family', () => {
  assert.equal(STORY_BEATS.length, WAVES.length);
  assert.ok(WAVES[0].every(s => s.enemy === 'raider'));
  assert.ok(WAVES[1].some(s => s.enemy === 'slinger'));
  assert.ok(WAVES[2].some(s => s.enemy === 'bruiser'));
  for (const kind of Object.keys(STORY_ENEMIES) as EnemyKind[]) {
    assert.ok(CAMPAIGN.flatMap((c,i) => c.encounters.flatMap((_,j) => encounterQueue(i,j))).some(s => s.enemy === kind));
    const def = storyEnemyDef(kind);
    assert.equal(def.name, STORY_ENEMIES[kind].name);
    assert.ok(def.maxHp > 0);
  }
  assert.ok(storyEnemyDef('bruiser').maxHp > storyEnemyDef('raider').maxHp);
  assert.ok(storyEnemyDef('bruiser').walkSpeed < storyEnemyDef('raider').walkSpeed);
});

test('story mobs never use hero ultimates; melee mobs cannot gain specials from beer', () => {
  for (const kind of ['raider', 'bruiser'] as const) {
    const self = new Fighter('Mob', storyEnemyDef(kind), 500, 410, 1);
    const target = new Fighter('Hero', CHARACTERS[0], 550, 410, -1);
    const brain = new Brain(7, 'crazy', STORY_ENEMIES[kind]);
    self.ultimateCharge = 100; self.mp = 100;
    for (let t = 0; t < 400; t++) {
      const intent = brain.think(self, target);
      assert.ok(!intent.ultimate && !intent.command);
      self.update(intent);
    }
  }
});

test('slingers retreat, hold a firing lane, throw stones and fight when cornered', () => {
  const self = new Fighter('Slinger', storyEnemyDef('slinger'), 500, 410, 1);
  const target = new Fighter('Hero', CHARACTERS[0], 600, 440, -1);
  const brain = new Brain(77, 'normal', STORY_ENEMIES.slinger);
  self.mp = 100;
  let it = brain.think(self, target);
  assert.equal(it.moveX, -1); assert.equal(it.moveZ, 1);
  target.x = 700; target.z = 410;
  let shots = 0;
  for (let t = 0; t < 400; t++) {
    it = brain.think(self, target);
    assert.equal(it.moveX, 0, 'holds range instead of walking into melee');
    if (it.command) { shots++; assert.deepEqual(it.command, { dir: 'right', trigger: 'attack' }); }
    assert.ok(!it.ultimate);
  }
  assert.ok(shots > 0);
  self.x = 32; target.x = 72;
  assert.notEqual(brain.think(self, target).moveX, -1, 'does not retreat through a wall');
});

test('endless encounters continue after wave five with bounded queues and recurring bosses', async () => {
  const { endlessWave, waveHealthScale } = await import('../src/brawl');
  for (let n = 1; n <= 2000; n++) {
    const wave = endlessWave(n);
    assert.ok(wave.length > 0 && wave.length <= 24);
    assert.ok(wave.every(s => s.role === 'boss' || s.role === 'champion' || !!s.enemy));
    if (n % 5 === 0) assert.ok(wave.some(s => s.role === 'boss'));
    assert.ok(waveHealthScale(n) >= 1 && waveHealthScale(n) <= 2.5);
  }
  const fresh = endlessWave(1); fresh.shift(); fresh[0].enemy = 'bruiser';
  assert.equal(endlessWave(1).length, 3);
  assert.ok(endlessWave(1).every(s => s.enemy === 'raider'));
});

test('story visual identities do not replace the simulation kit IDs', () => {
  for (const kind of Object.keys(STORY_ENEMIES) as EnemyKind[]) {
    const def = storyEnemyDef(kind);
    assert.equal(def.spriteId, `enemy-${kind}`);
    assert.equal(def.id, STORY_ENEMIES[kind].base);
    assert.equal(def.weaponClass, 'unarmed');
  }
});
